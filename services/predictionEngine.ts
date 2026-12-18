import { MarketAnalysis, LotteryResult, PredictionResult, NumberScore, SignalFactor } from '../types';

export interface RecentOutcomeFeedback {
    prediction: string;
    actual: string;
    resultStatus: string;
}

// === UTILITY FUNCTIONS ===

export const getSize = (num: string | number): 'BIG' | 'SMALL' => {
    const n = parseInt(num.toString(), 10);
    if (isNaN(n)) return 'SMALL';
    return n <= 4 ? 'SMALL' : 'BIG';
};

export const getColor = (num: string | number): 'RED' | 'GREEN' | 'VIOLET' => {
    const n = parseInt(num.toString(), 10);
    if (n === 0 || n === 5) return 'VIOLET';
    return n % 2 === 0 ? 'RED' : 'GREEN';
};

const getParityColor = (num: string | number): 'RED' | 'GREEN' => {
    const n = parseInt(num.toString(), 10);
    if (isNaN(n)) return 'RED';
    return n % 2 === 0 ? 'RED' : 'GREEN';
};

// === 1. MULTI-SCALE N-GRAM PATTERN MATCHER (WORKS ON 10 TO 200+ DRAWS) ===
const calculateDeepSequenceMatch = <T extends string>(
    history: LotteryResult[],
    mapper: (num: string) => T,
    optA: T,
    optB: T
): {
    probA: number;
    probB: number;
    patternStrength: number;
    dominantSequence: string;
} => {
    if (!history || history.length < 6) {
        return { probA: 50, probB: 50, patternStrength: 0, dominantSequence: 'NONE' };
    }

    const scanDepth = Math.min(history.length, 200);
    const seq = history.slice(0, scanDepth).map((h) => mapper(h.number));

    let countA = 0;
    let countB = 0;
    let matches = 0;

    for (let i = 1; i <= scanDepth - 2; i++) {
        const nextVal = seq[i - 1];
        const recencyWeight = 1 / (1 + i * 0.035);

        let matchLen = 0;
        for (const n of [5, 4, 3, 2]) {
            if (i + n > scanDepth) continue;
            let equal = true;
            for (let k = 0; k < n; k++) {
                if (seq[k] !== seq[i + k]) {
                    equal = false;
                    break;
                }
            }
            if (equal) {
                matchLen = n;
                break;
            }
        }

        if (matchLen >= 2) {
            const lenWeight = matchLen === 5 ? 5.0 : matchLen === 4 ? 3.2 : matchLen === 3 ? 1.8 : 0.7;
            const totalW = lenWeight * recencyWeight;
            if (nextVal === optA) countA += totalW;
            else countB += totalW;
            if (matchLen >= 3) matches += 1;
        }
    }

    const totalWeight = countA + countB;
    const active3 = seq.slice(0, 3).join('-');
    if (totalWeight <= 0) {
        return { probA: 50, probB: 50, patternStrength: 0, dominantSequence: active3 };
    }

    return {
        probA: (countA / totalWeight) * 100,
        probB: (countB / totalWeight) * 100,
        patternStrength: matches,
        dominantSequence: active3
    };
};

// === 2. LIVE 6-STRATEGY BAYESIAN-SMOOTHED TOURNAMENT ===
type StrategyKey = 'MOMENTUM' | 'ZIGZAG' | 'PAIR_2_2' | 'CYCLE_3_1' | 'STREAK_BREAK' | 'MIRROR_3_3';

const STRATEGY_LABELS: Record<StrategyKey, string> = {
    MOMENTUM: 'TREND FLOW',
    ZIGZAG: 'ZIGZAG 1-1',
    PAIR_2_2: 'DOUBLE PAIR 2-2',
    CYCLE_3_1: '3-1 CYCLE',
    STREAK_BREAK: 'STREAK BREAK',
    MIRROR_3_3: '3-3 BLOCK'
};

const runStrategyTournament = <T extends string>(
    history: LotteryResult[],
    mapper: (num: string) => T,
    optA: T,
    optB: T
): {
    bestName: StrategyKey | 'CALIBRATING';
    bestSignal: T;
    bestAccuracy: number; // 0-1 dual-horizon Bayesian-smoothed
    recentAccuracy: number; // 0-1 recent 8-round accuracy
    top2Agree: boolean;
    consensusProbA: number; // 0-100
    patternLabel: string;
} => {
    const fallbackSig = history.length > 0 ? mapper(history[0].number) : optA;
    if (!history || history.length < 8) {
        return {
            bestName: 'CALIBRATING',
            bestSignal: fallbackSig,
            bestAccuracy: 0.5,
            recentAccuracy: 0.5,
            top2Agree: false,
            consensusProbA: 50,
            patternLabel: 'SYNCING'
        };
    }

    const seq = history.slice(0, Math.min(history.length, 40)).map((h) => mapper(h.number));
    const flip = (v: T): T => (v === optA ? optB : optA);

    const predictAt = (startIdx: number): Record<StrategyKey, T> => {
        const v0 = seq[startIdx];
        const v1 = seq[startIdx + 1] ?? v0;
        const v2 = seq[startIdx + 2] ?? v1;
        const v3 = seq[startIdx + 3] ?? v2;
        const v4 = seq[startIdx + 4] ?? v3;

        // 1. Momentum / Dragon Continuation
        let momentumPred: T;
        if (v0 === v1) {
            momentumPred = v0;
        } else {
            const recent3A = [v0, v1, v2].filter((x) => x === optA).length;
            momentumPred = recent3A >= 2 ? optA : optB;
        }

        // 2. 1-1 ZigZag Alternator
        const zigzagPred = flip(v0);

        // 3. 2-2 Double Pair Echo (AABBAA)
        let pairPred: T;
        if (v0 !== v1 && v1 === v2) pairPred = v0;
        else if (v0 === v1 && v1 !== v2) pairPred = flip(v0);
        else if (v0 === v1 && v1 === v2 && v2 !== v3) pairPred = flip(v0);
        else pairPred = v1;

        // 4. 3-1 Asymmetric Cycle (AAABAAAB) — strict motif matching without noisy fallback
        let cyclePred: T;
        if (v0 === v1 && v1 === v2 && v2 !== v3) cyclePred = flip(v0);
        else if (v0 !== v1 && v1 === v2 && v2 === v3) cyclePred = flip(v0);
        else if (v0 === v1 && v1 !== v2 && v2 === v3 && v3 === v4) cyclePred = v0;
        else cyclePred = momentumPred;

        // 5. Streak Break Mean Reversion (fade extended runs >= 3 only, never fade short 2-runs)
        const streakBreakPred = v0 === v1 && v1 === v2 ? flip(v0) : momentumPred;

        // 6. 3-3 Triple Block Mirror (AAABBBAAA)
        let mirror3Pred: T;
        if (v0 === v1 && v1 === v2 && v2 !== v3) mirror3Pred = flip(v0);
        else if (v0 === v1 && v1 !== v2 && v2 === v3 && v3 === v4) mirror3Pred = v0;
        else if (v0 !== v1 && v1 === v2 && v2 === v3) mirror3Pred = v0;
        else mirror3Pred = pairPred;

        return {
            MOMENTUM: momentumPred,
            ZIGZAG: zigzagPred,
            PAIR_2_2: pairPred,
            CYCLE_3_1: cyclePred,
            STREAK_BREAK: streakBreakPred,
            MIRROR_3_3: mirror3Pred
        };
    };

    const testRounds = Math.min(20, seq.length - 4);
    const recentHorizon = Math.min(8, testRounds);
    const weights: Record<
        StrategyKey,
        { weightedWins: number; totalWeight: number; recentWins: number; recentWeight: number }
    > = {
        MOMENTUM: { weightedWins: 0, totalWeight: 0, recentWins: 0, recentWeight: 0 },
        ZIGZAG: { weightedWins: 0, totalWeight: 0, recentWins: 0, recentWeight: 0 },
        PAIR_2_2: { weightedWins: 0, totalWeight: 0, recentWins: 0, recentWeight: 0 },
        CYCLE_3_1: { weightedWins: 0, totalWeight: 0, recentWins: 0, recentWeight: 0 },
        STREAK_BREAK: { weightedWins: 0, totalWeight: 0, recentWins: 0, recentWeight: 0 },
        MIRROR_3_3: { weightedWins: 0, totalWeight: 0, recentWins: 0, recentWeight: 0 }
    };

    for (let i = 1; i <= testRounds; i++) {
        const actual = seq[i - 1];
        const preds = predictAt(i);
        const roundWeight = i <= 4 ? 1.45 : i <= 9 ? 1.2 : 0.95;

        (Object.keys(weights) as StrategyKey[]).forEach((key) => {
            weights[key].totalWeight += roundWeight;
            if (i <= recentHorizon) weights[key].recentWeight += roundWeight;
            if (preds[key] === actual) {
                weights[key].weightedWins += roundWeight;
                if (i <= recentHorizon) weights[key].recentWins += roundWeight;
            }
        });
    }

    const currentPreds = predictAt(0);
    // Dual-horizon Bayesian smoothing (+3.0 prior wins / +6.0 prior trials) eliminates random-noise spikes
    const ranked = (Object.keys(weights) as StrategyKey[])
        .map((name) => {
            const w = weights[name];
            const overallAcc = (w.weightedWins + 3.0) / (w.totalWeight + 6.0);
            const recentAcc = (w.recentWins + 1.5) / (w.recentWeight + 3.0);
            const dualAcc = Math.min(overallAcc, overallAcc * 0.55 + recentAcc * 0.45);
            return {
                name,
                acc: dualAcc,
                recentAcc,
                signal: currentPreds[name]
            };
        })
        .sort((a, b) => b.acc - a.acc);

    let weightA = 0;
    let weightB = 0;
    ranked.forEach((strat, idx) => {
        const mult = idx === 0 ? 1.9 : idx === 1 ? 1.35 : idx === 2 ? 0.9 : 0.35;
        const edge = Math.max(0.05, strat.acc - 0.38);
        const w = edge * mult;
        if (strat.signal === optA) weightA += w;
        else weightB += w;
    });

    const totalW = Math.max(0.01, weightA + weightB);
    const bestKey = ranked[0].name;
    const isDragon = seq[0] === seq[1] && seq[1] === seq[2] && seq[2] === seq[3] && bestKey === 'MOMENTUM';
    const patternLabel = isDragon ? 'DRAGON STREAK' : STRATEGY_LABELS[bestKey];

    return {
        bestName: bestKey,
        bestSignal: ranked[0].signal,
        bestAccuracy: ranked[0].acc,
        recentAccuracy: ranked[0].recentAcc,
        top2Agree: ranked[0].signal === ranked[1].signal,
        consensusProbA: (weightA / totalW) * 100,
        patternLabel
    };
};

// === 3. PRECISION 0-9 PROBABILISTIC NUMBER MATRIX (2nd-Order Markov + Gap Cycle + Harmonics) ===
export const computeNumberMatrix = (history: LotteryResult[]): NumberScore[] => {
    const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

    if (!history || history.length === 0) {
        return digits.map(num => ({
            num,
            score: num === 3 || num === 8 ? 76 : num === 1 || num === 6 ? 68 : 50,
            gap: 0,
            freq: 0,
            color: getColor(num),
            status: 'NEUTRAL',
            mirror: (num + 5) % 10,
            reason: 'STANDBY',
            isTop: num === 3 || num === 8 || num === 6
        }));
    }

    const window = history.slice(0, 150);
    const lastNum = parseInt(window[0].number, 10);
    const prevNum = window[1] ? parseInt(window[1].number, 10) : lastNum;
    const prev2Num = window[2] ? parseInt(window[2].number, 10) : prevNum;
    const mirrorTarget = isNaN(lastNum) ? -1 : (lastNum + 5) % 10;

    const gaps: Record<number, number> = {};
    const positions: Record<number, number[]> = {};
    const freq: Record<number, number> = {};
    const localFreq: Record<number, number> = {};
    const markov1: Record<number, number> = {};
    const markov2: Record<number, number> = {};
    const skip1Markov: Record<number, number> = {};

    digits.forEach(d => {
        gaps[d] = window.length;
        positions[d] = [];
        freq[d] = 0;
        localFreq[d] = 0;
        markov1[d] = 0;
        markov2[d] = 0;
        skip1Markov[d] = 0;
    });

    window.forEach((item, idx) => {
        const n = parseInt(item.number, 10);
        if (!isNaN(n) && n >= 0 && n <= 9) {
            freq[n] += 1;
            positions[n].push(idx);
            if (idx < 20) localFreq[n] += 1;
            if (gaps[n] === window.length) {
                gaps[n] = idx;
            }

            if (idx > 0 && idx < window.length - 1) {
                const older = parseInt(window[idx].number, 10);
                const nextAfterOlder = parseInt(window[idx - 1].number, 10);
                if (older === lastNum && !isNaN(nextAfterOlder)) {
                    markov1[nextAfterOlder] += 1;
                }
            }

            if (idx > 0 && idx < window.length - 2) {
                const pairOlder = parseInt(window[idx + 1].number, 10);
                const pairNewer = parseInt(window[idx].number, 10);
                const pairNext = parseInt(window[idx - 1].number, 10);
                if (pairOlder === prevNum && pairNewer === lastNum && !isNaN(pairNext)) {
                    markov2[pairNext] += 1;
                }
            }

            if (idx > 1 && idx < window.length - 2) {
                const echoBase = parseInt(window[idx].number, 10);
                const echoTarget = parseInt(window[idx - 2].number, 10);
                if (echoBase === prev2Num && !isNaN(echoTarget)) {
                    skip1Markov[echoTarget] += 1;
                }
            }
        }
    });

    const maxM1 = Math.max(1, ...Object.values(markov1));
    const maxM2 = Math.max(1, ...Object.values(markov2));
    const maxSkip1 = Math.max(1, ...Object.values(skip1Markov));
    const avgFreq = window.length / 10;
    const avgLocal = Math.min(20, window.length) / 10;

    const rawScores: NumberScore[] = digits.map(num => {
        let raw = 32;
        let reason = 'BALANCED';

        const gap = gaps[num];

        let avgCycle = 10;
        const pos = positions[num];
        if (pos.length >= 2) {
            const spans: number[] = [];
            for (let k = 0; k < pos.length - 1; k++) {
                spans.push(pos[k + 1] - pos[k]);
            }
            avgCycle = spans.reduce((a, b) => a + b, 0) / spans.length;
        }

        const cycleRatio = gap / Math.max(4, avgCycle);
        let gapBoost = 0;
        if (cycleRatio >= 1.15 && cycleRatio <= 2.4) gapBoost = 24;
        else if (cycleRatio > 2.4) gapBoost = 20;
        else if (gap >= 7 && gap <= 14) gapBoost = 15;
        else if (gap >= 4) gapBoost = 8;
        else if (gap === 0) gapBoost = -14;

        const m1Boost = markov1[num] > 0 ? Math.round((markov1[num] / maxM1) * 16) : 0;
        const m2Boost = markov2[num] > 0 ? Math.round((markov2[num] / maxM2) * 19) : 0;
        const echoBoost = skip1Markov[num] > 0 ? Math.round((skip1Markov[num] / maxSkip1) * 9) : 0;

        raw += gapBoost + m1Boost + m2Boost + echoBoost;

        if (localFreq[num] >= avgLocal * 1.4) raw += 9;
        if (freq[num] > avgFreq) raw += 4;
        else if (freq[num] < avgFreq * 0.7 && gap >= 9) raw += 8;

        const isMirror = num === mirrorTarget;
        const isNeighbor = !isNaN(lastNum) && Math.abs(num - lastNum) === 1;
        const isSymmetric = !isNaN(lastNum) && num + lastNum === 9;

        if (isMirror) raw += 9;
        if (isNeighbor) raw += 7;
        if (isSymmetric) raw += 6;

        if (m2Boost >= 11) reason = 'PAIR MARKOV';
        else if (cycleRatio >= 1.25 || gap >= 12) reason = 'CYCLE DUE';
        else if (m1Boost >= 11) reason = 'MARKOV';
        else if (isMirror) reason = 'MIRROR';
        else if (isSymmetric) reason = 'HARMONIC';
        else if (localFreq[num] >= avgLocal * 1.35) reason = 'HOT FLOW';
        else if (isNeighbor) reason = 'NEIGHBOR';

        let status: 'HOT' | 'DUE' | 'COLD' | 'NEUTRAL' = 'NEUTRAL';
        if (gap >= 11 || cycleRatio >= 1.25) status = 'DUE';
        else if (localFreq[num] >= avgLocal * 1.3 || freq[num] >= avgFreq * 1.2) status = 'HOT';
        else if (freq[num] <= avgFreq * 0.6 && gap < 11) status = 'COLD';

        const clamped = Math.max(24, Math.min(97, Math.round(raw)));
        return {
            num,
            score: clamped,
            gap,
            freq: freq[num],
            color: getColor(num),
            status,
            mirror: (num + 5) % 10,
            reason,
            isTop: false
        };
    });

    const sortedIndices = [...rawScores]
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map(item => item.num);

    return rawScores.map(item => ({
        ...item,
        isTop: sortedIndices.includes(item.num)
    }));
};

// Select 2 high-probability complementary numbers strictly matching the SINGLE chosen signal
export const selectDualSignalNumbers = (
    signalType: 'BIG' | 'SMALL' | 'RED' | 'GREEN' | 'SKIP',
    matrix: NumberScore[]
): [number, number] => {
    let pool: NumberScore[];

    if (signalType === 'BIG') {
        pool = matrix.filter(m => m.num >= 5);
    } else if (signalType === 'SMALL') {
        pool = matrix.filter(m => m.num <= 4);
    } else if (signalType === 'RED') {
        const pureRed = matrix.filter(m => m.num % 2 === 0 && m.num !== 0);
        const zero = matrix.find(m => m.num === 0);
        pool = zero && zero.score >= 82 ? [...pureRed, zero] : pureRed;
    } else if (signalType === 'GREEN') {
        const pureGreen = matrix.filter(m => m.num % 2 === 1 && m.num !== 5);
        const five = matrix.find(m => m.num === 5);
        pool = five && five.score >= 82 ? [...pureGreen, five] : pureGreen;
    } else {
        pool = [...matrix];
    }

    const sorted = [...pool].sort((a, b) => b.score - a.score);
    const first = sorted[0];

    if (!first) return [3, 8];

    const complementary = sorted.slice(1).find(candidate => {
        if (signalType === 'BIG' || signalType === 'SMALL') {
            return candidate.num % 2 !== first.num % 2;
        }
        return getSize(candidate.num) !== getSize(first.num);
    });

    const second =
        complementary && first.score - complementary.score <= 14
            ? complementary
            : sorted[1] ?? first;

    return [first.num, second.num];
};

export const getBestNumberInRange = (range: 'BIG' | 'SMALL', history: LotteryResult[]): number => {
    const matrix = computeNumberMatrix(history);
    const pool = matrix.filter(m => (range === 'BIG' ? m.num >= 5 : m.num <= 4));
    pool.sort((a, b) => b.score - a.score);
    return pool[0]?.num ?? (range === 'BIG' ? 8 : 3);
};

export const analyzeMarket = (history: LotteryResult[]): MarketAnalysis => {
    if (!history || history.length < 6) {
        return {
            trend: 'SIDEWAYS',
            trendStrength: 'INITIALIZING',
            temperature: 'NORMAL',
            recommendation: 'WAIT',
            isUnstable: false,
            bigCount: 0,
            smallCount: 0,
            reasoningLogs: []
        };
    }

    const slice = history.slice(0, 50);
    let bigCount = 0;
    let smallCount = 0;
    slice.forEach(h => (getSize(h.number) === 'BIG' ? bigCount++ : smallCount++));

    const ratio = bigCount / slice.length;
    const imbalance = Math.abs(bigCount - smallCount);

    let trend: 'UPTREND' | 'DOWNTREND' | 'SIDEWAYS' = 'SIDEWAYS';
    if (ratio >= 0.56) trend = 'UPTREND';
    else if (ratio <= 0.44) trend = 'DOWNTREND';

    let trendStrength = 'MODERATE';
    if (imbalance >= Math.max(4, Math.round(slice.length * 0.24)) || ratio >= 0.64 || ratio <= 0.36) {
        trendStrength = 'STRONG_TREND';
    } else if (imbalance >= Math.max(2, Math.round(slice.length * 0.12))) {
        trendStrength = 'ACTIVE';
    }

    let switches = 0;
    for (let i = 0; i < slice.length - 1; i++) {
        if (getSize(slice[i].number) !== getSize(slice[i + 1].number)) switches++;
    }

    const switchRatio = switches / Math.max(1, slice.length - 1);
    const temperature = switchRatio > 0.64 ? 'HOT' : switchRatio < 0.34 ? 'COLD' : 'NORMAL';

    return {
        trend,
        trendStrength,
        temperature,
        recommendation: temperature === 'HOT' ? 'CAUTION' : 'TRADE',
        isUnstable: temperature === 'HOT',
        bigCount,
        smallCount,
        reasoningLogs: []
    };
};

export const calculateNextPrediction = (
    analysis: MarketAnalysis,
    isRecovery: boolean,
    history: LotteryResult[],
    consecutiveLosses: number = 0,
    recentFeedback: RecentOutcomeFeedback[] = []
): PredictionResult => {
    const logs: string[] = [];
    const numberMatrix = computeNumberMatrix(history);

    const smallPool = numberMatrix.filter(n => n.num <= 4).sort((a, b) => b.score - a.score);
    const bigPool = numberMatrix.filter(n => n.num >= 5).sort((a, b) => b.score - a.score);

    const bestSmall = smallPool[0]?.num ?? 3;
    const bestBig = bigPool[0]?.num ?? 8;
    const topNumbers = [...numberMatrix].sort((a, b) => b.score - a.score).slice(0, 3);

    if (!history || history.length < 8) {
        return {
            type: 'SKIP',
            color: 'NONE',
            luckyNumber: bestBig,
            signalNumbers: [bestSmall, bestBig],
            bestSmallNumber: bestSmall,
            bestBigNumber: bestBig,
            confidence: 50,
            logs: ['[SYSTEM] পর্যাপ্ত ডেটা অপেক্ষমাণ...'],
            strategy: 'CALIBRATING',
            tier: 'HOLD',
            colorSignal: 'GREEN',
            colorConfidence: 50,
            redConfidence: 50,
            greenConfidence: 50,
            smallConfidence: 50,
            bigConfidence: 50,
            topNumbers,
            allNumberScores: numberMatrix,
            analysisBreakdown: [],
            dualNumberNote: 'Calibrating...',
            riskLevel: 'MODERATE',
            actionAdvice: 'Wait for initial draws to calibrate.'
        };
    }

    // === A. SIZE DIRECTION TOURNAMENT + N-GRAM DNA ===
    const sizeDNA = calculateDeepSequenceMatch(history, getSize, 'BIG', 'SMALL');
    const sizeTournament = runStrategyTournament(history, getSize, 'BIG', 'SMALL');

    const recent5Big = history.slice(0, 5).filter(h => getSize(h.number) === 'BIG').length;
    const shortFlowBigProb = (recent5Big / 5) * 100;

    const bigEnergy = ((bigPool[0]?.score ?? 50) + (bigPool[1]?.score ?? 50)) / 2;
    const smallEnergy = ((smallPool[0]?.score ?? 50) + (smallPool[1]?.score ?? 50)) / 2;
    const sizeMatrixProbA = 50 + (bigEnergy - smallEnergy) * 0.6;

    const macroNudge =
        analysis.trend === 'UPTREND' ? 2.5 : analysis.trend === 'DOWNTREND' ? -2.5 : 0;

    const rawBigConf =
        sizeTournament.consensusProbA * 0.56 +
        sizeDNA.probA * 0.24 +
        shortFlowBigProb * 0.12 +
        sizeMatrixProbA * 0.08 +
        macroNudge;

    const bigConfidence = Math.min(95, Math.max(5, Math.round(rawBigConf)));
    const smallConfidence = 100 - bigConfidence;
    const bestSizeDir: 'BIG' | 'SMALL' = bigConfidence >= smallConfidence ? 'BIG' : 'SMALL';
    const bestSizeConf = Math.max(bigConfidence, smallConfidence);

    // === B. COLOR DIRECTION TOURNAMENT + N-GRAM DNA ===
    const colorDNA = calculateDeepSequenceMatch(history, getParityColor, 'RED', 'GREEN');
    const colorTournament = runStrategyTournament(history, getParityColor, 'RED', 'GREEN');

    const recent5Red = history.slice(0, 5).filter(h => getParityColor(h.number) === 'RED').length;
    const shortFlowRedProb = (recent5Red / 5) * 100;

    const redPool = numberMatrix.filter(n => n.num % 2 === 0 && n.num !== 0).sort((a, b) => b.score - a.score);
    const greenPool = numberMatrix.filter(n => n.num % 2 === 1 && n.num !== 5).sort((a, b) => b.score - a.score);
    const redEnergy = ((redPool[0]?.score ?? 50) + (redPool[1]?.score ?? 50)) / 2;
    const greenEnergy = ((greenPool[0]?.score ?? 50) + (greenPool[1]?.score ?? 50)) / 2;
    const colorMatrixProbA = 50 + (redEnergy - greenEnergy) * 0.6;

    const rawRedConf =
        colorTournament.consensusProbA * 0.56 +
        colorDNA.probA * 0.24 +
        shortFlowRedProb * 0.12 +
        colorMatrixProbA * 0.08;

    const redConfidence = Math.min(95, Math.max(5, Math.round(rawRedConf)));
    const greenConfidence = 100 - redConfidence;
    const bestColorDir: 'RED' | 'GREEN' = redConfidence >= greenConfidence ? 'RED' : 'GREEN';
    const bestColorConf = Math.max(redConfidence, greenConfidence);

    // Account for Violet 0/5 split-payout risk when choosing RED/GREEN
    const violetGap = Math.min(
        numberMatrix.find(n => n.num === 0)?.gap ?? 0,
        numberMatrix.find(n => n.num === 5)?.gap ?? 0
    );
    const violetPenalty = violetGap >= 7 ? 5 : 2;

    const sizeTourBonus = Math.round((sizeTournament.bestAccuracy - 0.5) * 36);
    const colorTourBonus = Math.round((colorTournament.bestAccuracy - 0.5) * 36);

    const effectiveSizeScore = bestSizeConf + sizeTourBonus;
    const effectiveColorScore = bestColorConf + colorTourBonus - violetPenalty;

    // === C. PICK SINGLE STRONGEST AXIS (ONLY SWITCH AXES WHEN ALTERNATIVE AXIS IS PROVEN >= 60%) ===
    const sizeJustLost = recentFeedback[0]?.resultStatus === 'LOSS' && (recentFeedback[0]?.prediction === 'BIG' || recentFeedback[0]?.prediction === 'SMALL');
    const colorJustLost = recentFeedback[0]?.resultStatus === 'LOSS' && (recentFeedback[0]?.prediction === 'RED' || recentFeedback[0]?.prediction === 'GREEN');

    let useColorSignal = effectiveColorScore > effectiveSizeScore + 2;
    if (sizeJustLost && colorTournament.bestAccuracy >= 0.59 && bestColorConf >= 60 && colorTournament.top2Agree) {
        useColorSignal = true;
    } else if (colorJustLost && sizeTournament.bestAccuracy >= 0.59 && bestSizeConf >= 60 && sizeTournament.top2Agree) {
        useColorSignal = false;
    }

    let finalType: 'BIG' | 'SMALL' | 'RED' | 'GREEN' | 'SKIP' = useColorSignal ? bestColorDir : bestSizeDir;
    const activeTournament = useColorSignal ? colorTournament : sizeTournament;
    const activeDNA = useColorSignal ? colorDNA : sizeDNA;
    const ensembleConf = useColorSignal ? bestColorConf : bestSizeConf;
    const dnaSignalConf =
        finalType === 'BIG' || finalType === 'RED' ? activeDNA.probA : activeDNA.probB;
    const dnaAgrees = dnaSignalConf >= 52;

    // Calibrated confidence anchored in real out-of-sample tournament accuracy & N-gram DNA
    const tourScorePct = Math.min(95, Math.max(45, activeTournament.bestAccuracy * 100));
    const recentScorePct = Math.min(95, Math.max(45, activeTournament.recentAccuracy * 100));
    let confidence = Math.round(
        tourScorePct * 0.45 +
        ensembleConf * 0.35 +
        recentScorePct * 0.20
    );
    if (activeTournament.top2Agree && activeTournament.bestAccuracy >= 0.56) {
        confidence += 3;
    }
    if (dnaAgrees && activeDNA.patternStrength >= 1) {
        confidence += 2;
    }

    let strategy = activeTournament.patternLabel;

    // Local chop check
    const recent16 = history.slice(0, Math.min(16, history.length));
    let switches = 0;
    for (let i = 0; i < recent16.length - 1; i++) {
        const a = useColorSignal ? getParityColor(recent16[i].number) : getSize(recent16[i].number);
        const b = useColorSignal ? getParityColor(recent16[i + 1].number) : getSize(recent16[i + 1].number);
        if (a !== b) switches++;
    }
    const chopPct = Math.round((switches / Math.max(1, recent16.length - 1)) * 100);

    // Recent settled engine health (stop bleeding during cold/chop regimes)
    const settledFeedback = recentFeedback.filter(f => f.resultStatus === 'WIN' || f.resultStatus === 'LUCKY_WIN' || f.resultStatus === 'LOSS').slice(0, 4);
    const recent4Losses = settledFeedback.filter(f => f.resultStatus === 'LOSS').length;
    const coldEngineRegime = settledFeedback.length >= 4 && recent4Losses >= 3;

    // === D. STRICT ANTI-LOSS CONFLUENCE GATES (NO COIN-FLIP TRADES) ===
    const bestTourAcc = activeTournament.bestAccuracy;
    const recentTourAcc = activeTournament.recentAccuracy;
    const tournamentAgrees = activeTournament.bestSignal === finalType;
    const top2Agree = activeTournament.top2Agree;

    let riskLevel: 'LOW' | 'MODERATE' | 'HIGH' = 'LOW';
    let actionAdvice = `${finalType} · ${activeTournament.patternLabel} (${confidence}%)`;

    let shouldSkip = false;
    let skipReason = '';

    const isCoreStrategy =
        activeTournament.bestName === 'MOMENTUM' ||
        activeTournament.bestName === 'ZIGZAG' ||
        activeTournament.bestName === 'PAIR_2_2';

    if (consecutiveLosses >= 3) {
        // Ultra-Strict Circuit Breaker: only fire on unmistakable core regime lock
        if (
            !isCoreStrategy ||
            confidence < 69 ||
            bestTourAcc < 0.63 ||
            recentTourAcc < 0.64 ||
            !tournamentAgrees ||
            !top2Agree ||
            !dnaAgrees
        ) {
            shouldSkip = true;
            skipReason = 'টানা ৩+ লস সার্কিট ব্রেকার: শক্তিশালী ট্রেন্ড ছাড়া এন্ট্রি বন্ধ';
        }
    } else if (consecutiveLosses === 2 || coldEngineRegime) {
        // Hard Anti-Cascade Shield: demand proven dual-horizon pattern + top-2 alignment
        if (
            confidence < 66 ||
            bestTourAcc < 0.60 ||
            recentTourAcc < 0.60 ||
            !tournamentAgrees ||
            !top2Agree ||
            (!isCoreStrategy && bestTourAcc < 0.62)
        ) {
            shouldSkip = true;
            skipReason = 'টানা লস প্রোটেকশন শিল্ড: শুধু হাই-কনফ্লুয়েন্স প্যাটার্নে এন্ট্রি';
        }
    } else if (consecutiveLosses === 1) {
        // 1-Step Recovery Precision Filter: never force a coin-flip on step 1 cover
        if (
            confidence < 62 ||
            bestTourAcc < 0.57 ||
            recentTourAcc < 0.56 ||
            !tournamentAgrees ||
            (!isCoreStrategy && !top2Agree)
        ) {
            shouldSkip = true;
            skipReason = '১-স্টেপ কভার ফিল্টার: দুর্বল মার্কেট SKIP';
        }
    } else {
        // Base Standard Quality Gate: skip 50/50 coin-flip chop rounds
        if (
            confidence < 59 ||
            bestTourAcc < 0.55 ||
            recentTourAcc < 0.54 ||
            !tournamentAgrees ||
            (!isCoreStrategy && !top2Agree)
        ) {
            shouldSkip = true;
            skipReason = '৫০/৫০ অনিশ্চিত মার্কেট SKIP (লস প্রতিরোধ)';
        } else if (chopPct >= 73 && activeTournament.bestName !== 'ZIGZAG') {
            shouldSkip = true;
            skipReason = 'অতিরিক্ত চপি বোর্ড SKIP';
        }
    }

    if (shouldSkip) {
        finalType = 'SKIP';
        strategy = 'ANTI-LOSS SHIELD';
        riskLevel = 'HIGH';
        actionAdvice = skipReason;
        logs.push(`[SHIELD] 🛡️ ${skipReason}`);
    } else if (isRecovery) {
        riskLevel = 'MODERATE';
        strategy = `1-STEP ${activeTournament.patternLabel}`;
        actionAdvice = `1-Step Cover: ${finalType} (${confidence}%)`;
    }

    // === E. DUAL SIGNAL-ALIGNED NUMBERS ===
    const signalNumbers = selectDualSignalNumbers(finalType, numberMatrix);
    const luckyNum = signalNumbers[0];
    const num1Info = numberMatrix.find(n => n.num === signalNumbers[0]);
    const num2Info = numberMatrix.find(n => n.num === signalNumbers[1]);

    const dualNumberNote = `${signalNumbers[0]} & ${signalNumbers[1]} · ${finalType}`;
    confidence = Math.min(97, Math.max(50, Math.floor(confidence)));

    let tier: 'S-TIER' | 'A-TIER' | 'B-TIER' | 'HOLD' = 'B-TIER';
    if (finalType === 'SKIP') tier = 'HOLD';
    else if (confidence >= 72 && bestTourAcc >= 0.62 && top2Agree) tier = 'S-TIER';
    else if (confidence >= 63) tier = 'A-TIER';

    const analysisBreakdown: SignalFactor[] = [
        {
            label: 'Active Pattern Lock',
            value: `${activeTournament.patternLabel} · ${Math.round(bestTourAcc * 100)}%`,
            bias: useColorSignal ? bestColorDir : bestSizeDir,
            strength: Math.round(bestTourAcc * 100)
        },
        {
            label: useColorSignal ? 'Color N-Gram DNA' : 'Size N-Gram DNA',
            value: `${activeDNA.patternStrength} hits · ${Math.round(Math.max(activeDNA.probA, activeDNA.probB))}%`,
            bias: useColorSignal ? bestColorDir : bestSizeDir,
            strength: Math.round(Math.max(activeDNA.probA, activeDNA.probB))
        },
        {
            label: 'Stability & Switch',
            value: `${chopPct}% switch · ${riskLevel}`,
            bias: 'NEUTRAL',
            strength: Math.max(25, 100 - chopPct)
        },
        {
            label: 'Dual Number Peak',
            value: `#${signalNumbers[0]} (${num1Info?.score ?? 75}%) & #${signalNumbers[1]} (${num2Info?.score ?? 70}%)`,
            bias: finalType === 'SKIP' ? 'NEUTRAL' : finalType,
            strength: Math.round(((num1Info?.score ?? 75) + (num2Info?.score ?? 70)) / 2)
        }
    ];

    logs.push(
        `[TOURNAMENT] ${activeTournament.patternLabel} (${Math.round(bestTourAcc * 100)}%${top2Agree ? ' Top2+' : ''}) · Size(${bestSizeDir} ${bestSizeConf}%) vs Color(${bestColorDir} ${bestColorConf}%) -> ${finalType}`
    );
    logs.push(`[DUAL SNIPER] ${signalNumbers[0]} (${num1Info?.score}%) ও ${signalNumbers[1]} (${num2Info?.score}%)`);

    return {
        type: finalType,
        color: useColorSignal ? bestColorDir : bestSizeDir === 'BIG' ? 'GREEN' : 'RED',
        luckyNumber: luckyNum,
        signalNumbers,
        bestSmallNumber: bestSmall,
        bestBigNumber: bestBig,
        confidence,
        logs,
        strategy,
        tier,
        colorSignal: bestColorDir,
        colorConfidence: bestColorConf,
        redConfidence,
        greenConfidence,
        smallConfidence,
        bigConfidence,
        topNumbers,
        allNumberScores: numberMatrix,
        analysisBreakdown,
        dualNumberNote,
        riskLevel,
        actionAdvice
    };
};