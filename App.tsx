import React, { useState, useEffect, useRef, useCallback } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import Analytics from './components/Analytics';
import BrowserView from './components/BrowserView';
import History from './components/History';
import ToastContainer from './components/ToastContainer';
import WinPopup from './components/WinPopup';
import OfflineIndicator from './components/OfflineIndicator';
import Login from './components/Login';
import { Tab } from './constants';
import {
    HistoryItem,
    GameStats,
    MarketAnalysis,
    APIResponse,
    PredictionResult,
    LotteryResult,
    MarketToast,
    WinAlert
} from './types';
import {
    getSize,
    getColor,
    analyzeMarket,
    calculateNextPrediction,
    computeNumberMatrix,
    RecentOutcomeFeedback
} from './services/predictionEngine';

const DEFAULT_MATRIX = computeNumberMatrix([]);
const HISTORY_STORAGE_KEY = 'vortex_history_v3';
const DRAW_ARCHIVE_KEY = 'vortex_draw_archive_v1';
const AUTH_SESSION_KEY = 'vortex_auth_v1';
const MAX_DRAW_ARCHIVE = 200;

function mergeDrawLists(incoming: LotteryResult[], existing: LotteryResult[]): LotteryResult[] {
    const map = new Map<string, LotteryResult>();
    for (const d of existing) {
        if (d?.issueNumber) map.set(d.issueNumber, d);
    }
    for (const d of incoming) {
        if (d?.issueNumber) map.set(d.issueNumber, d);
    }
    return Array.from(map.values())
        .sort((a, b) => (b.issueNumber > a.issueNumber ? 1 : b.issueNumber < a.issueNumber ? -1 : 0))
        .slice(0, MAX_DRAW_ARCHIVE);
}

const App: React.FC = () => {
    const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
        try {
            return sessionStorage.getItem(AUTH_SESSION_KEY) === 'true';
        } catch {
            return false;
        }
    });

    const [activeTab, setActiveTab] = useState<Tab>(Tab.DASHBOARD);

    const [historyData, setHistoryData] = useState<HistoryItem[]>(() => {
        try {
            const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    return parsed
                        .filter(
                            (item): item is HistoryItem =>
                                Boolean(item) &&
                                typeof item.period === 'string' &&
                                typeof item.prediction === 'string' &&
                                typeof item.resultStatus === 'string'
                        )
                        .slice(0, 50);
                }
            }
        } catch {
            // Ignore malformed localStorage
        }
        return [];
    });

    const [recentDraws, setRecentDraws] = useState<LotteryResult[]>(() => {
        try {
            const raw = localStorage.getItem(DRAW_ARCHIVE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    return parsed
                        .filter(
                            (d): d is LotteryResult =>
                                Boolean(d) &&
                                typeof d.issueNumber === 'string' &&
                                d.number !== undefined &&
                                d.number !== null
                        )
                        .slice(0, MAX_DRAW_ARCHIVE);
                }
            }
        } catch {
            // Ignore malformed localStorage
        }
        return [];
    });

    const [marketAnalysis, setMarketAnalysis] = useState<MarketAnalysis>({
        trend: 'SIDEWAYS',
        trendStrength: 'Initializing...',
        temperature: 'NORMAL',
        recommendation: 'WAIT',
        isUnstable: false,
        bigCount: 0,
        smallCount: 0,
        reasoningLogs: []
    });
    const [currentPeriod, setCurrentPeriod] = useState<string>('Loading...');

    const [nextPrediction, setNextPrediction] = useState<PredictionResult>({
        type: 'SKIP',
        color: 'NONE',
        luckyNumber: 3,
        signalNumbers: [3, 8],
        bestSmallNumber: 3,
        bestBigNumber: 8,
        confidence: 0,
        logs: [],
        strategy: 'CALIBRATING',
        tier: 'HOLD',
        colorSignal: 'GREEN',
        colorConfidence: 50,
        redConfidence: 50,
        greenConfidence: 50,
        smallConfidence: 50,
        bigConfidence: 50,
        topNumbers: DEFAULT_MATRIX.slice(0, 3),
        allNumberScores: DEFAULT_MATRIX,
        analysisBreakdown: [],
        dualNumberNote: 'Calibrating...',
        riskLevel: 'LOW',
        actionAdvice: 'Waiting for live market sync.'
    });

    const [isRecoveryMode, setIsRecoveryMode] = useState<boolean>(false);
    const [recoveryStep, setRecoveryStep] = useState<number>(0);
    const [winStreak, setWinStreak] = useState<number>(0);
    const [toasts, setToasts] = useState<MarketToast[]>([]);
    const [winAlert, setWinAlert] = useState<WinAlert | null>(null);

    const [aiStatus, setAiStatus] = useState<'IDLE' | 'LOADING' | 'READY' | 'ERROR'>('IDLE');
    const [aiError, setAiError] = useState<string | null>(null);

    const lastCheckedPeriodRef = useRef<string | null>(null);
    const activePeriodRef = useRef<string>('');
    const prevMarketRef = useRef<{ trend: string; trendStrength: string; temperature: string } | null>(null);
    const intervalRef = useRef<number | null>(null);
    const winPopupTimerRef = useRef<number | null>(null);
    const isFetchingRef = useRef<boolean>(false);

    // Stable refs to prevent re-creating fetch intervals on state updates
    const historyDataRef = useRef<HistoryItem[]>(historyData);
    const drawArchiveRef = useRef<LotteryResult[]>(recentDraws);
    const winStreakRef = useRef<number>(winStreak);

    useEffect(() => {
        historyDataRef.current = historyData;
    }, [historyData]);

    useEffect(() => {
        drawArchiveRef.current = recentDraws;
    }, [recentDraws]);

    useEffect(() => {
        winStreakRef.current = winStreak;
    }, [winStreak]);

    const handleLogin = useCallback(() => {
        try {
            sessionStorage.setItem(AUTH_SESSION_KEY, 'true');
        } catch {
            // Ignore storage errors
        }
        setIsAuthenticated(true);
    }, []);

    const handleLock = useCallback(() => {
        try {
            sessionStorage.removeItem(AUTH_SESSION_KEY);
        } catch {
            // Ignore storage errors
        }
        setIsAuthenticated(false);
    }, []);

    const dismissToast = useCallback((id: string) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    const pushToast = useCallback(
        (toast: Omit<MarketToast, 'id' | 'timestamp'>) => {
            const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            const entry: MarketToast = { ...toast, id, timestamp: Date.now() };
            setToasts(prev => [entry, ...prev].slice(0, 3));
            window.setTimeout(() => {
                setToasts(prev => prev.filter(t => t.id !== id));
            }, 6000);
        },
        []
    );

    const triggerWinPopup = useCallback((alert: Omit<WinAlert, 'id' | 'timestamp'>) => {
        if (winPopupTimerRef.current) {
            window.clearTimeout(winPopupTimerRef.current);
        }
        setWinAlert({
            ...alert,
            id: `${Date.now()}`,
            timestamp: Date.now()
        });
        winPopupTimerRef.current = window.setTimeout(() => {
            setWinAlert(null);
        }, 5500);
    }, []);

    useEffect(() => {
        return () => {
            if (winPopupTimerRef.current) {
                window.clearTimeout(winPopupTimerRef.current);
            }
        };
    }, []);

    // Persist history
    useEffect(() => {
        try {
            localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(historyData.slice(0, 50)));
        } catch {
            // Ignore storage errors
        }
    }, [historyData]);

    // Pure Signal Stats (Signal Win, Signal Loss, Number Hit)
    const stats: GameStats = React.useMemo(() => {
        const completedGames = historyData.filter(h => h.resultStatus !== 'PENDING' && h.resultStatus !== 'SKIP_DONE');
        const wins = completedGames.filter(h => h.resultStatus === 'WIN' || h.resultStatus === 'LUCKY_WIN').length;
        const losses = completedGames.filter(h => h.resultStatus === 'LOSS').length;
        const numberHits = completedGames.filter(h => h.resultStatus === 'LUCKY_WIN' || h.numberHit === true).length;
        const total = wins + losses;

        return {
            wins,
            losses,
            numberHits,
            total,
            accuracy: total > 0 ? Math.round((wins / total) * 100) + '%' : '0%',
            numberHitRate: total > 0 ? Math.round((numberHits / total) * 100) + '%' : '0%'
        };
    }, [historyData]);

    const handleResetSession = () => {
        setHistoryData([]);
        historyDataRef.current = [];
        setIsRecoveryMode(false);
        setRecoveryStep(0);
        setWinStreak(0);
        winStreakRef.current = 0;
        lastCheckedPeriodRef.current = null;
        try {
            localStorage.removeItem(HISTORY_STORAGE_KEY);
        } catch {
            // Ignore storage errors
        }
    };

    // Call Server-Side Gemini AI Signal & Pattern Fusion Endpoint (gracefully skips on static hosts)
    const requestAiRefinement = useCallback(
        async (
            targetPeriod: string,
            draws: LotteryResult[],
            quantPred: PredictionResult,
            recoveryActive: boolean,
            consecutiveLosses: number,
            streak: number,
            recentOutcomes: RecentOutcomeFeedback[],
            isManual: boolean = false
        ) => {
            if (draws.length < 6) return;
            if (isManual) {
                setAiStatus('LOADING');
                setAiError(null);
            }

            try {
                const res = await fetch('/api/ai/predict', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    signal: AbortSignal.timeout(12000),
                    body: JSON.stringify({
                        draws: draws.slice(0, 60).map(d => ({ issueNumber: d.issueNumber, number: d.number })),
                        quantSignal: quantPred.type,
                        quantConfidence: quantPred.confidence,
                        quantNumbers: quantPred.signalNumbers,
                        isRecovery: recoveryActive,
                        consecutiveLosses,
                        winStreak: streak,
                        recentOutcomes,
                        topMatrix: quantPred.allNumberScores.map(m => ({
                            num: m.num,
                            score: m.score,
                            gap: m.gap,
                            freq: m.freq,
                            color: m.color
                        }))
                    })
                });

                const contentType = res.headers.get('content-type') || '';
                const rawText = await res.text();
                let payload: Record<string, unknown> = {};
                if (contentType.includes('application/json') || rawText.trim().startsWith('{')) {
                    try {
                        payload = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
                    } catch {
                        payload = {};
                    }
                }

                // Static hosting (GitHub Pages / vite preview) returns 404/405/HTML; 503 means no server API key set
                if (!res.ok || Object.keys(payload).length === 0) {
                    const isStaticOrUnconfigured = res.status === 404 || res.status === 405 || res.status === 503 || !contentType.includes('application/json');
                    if (isStaticOrUnconfigured && !isManual) {
                        if (activePeriodRef.current === targetPeriod) {
                            setAiStatus('IDLE');
                            setAiError(null);
                        }
                        return;
                    }
                    const errMsg = typeof payload.error === 'string'
                        ? payload.error
                        : isStaticOrUnconfigured
                        ? 'Triple-Confluence Quant Engine active (no backend AI key needed)'
                        : `AI standby (${res.status})`;
                    throw new Error(errMsg);
                }

                if (activePeriodRef.current !== targetPeriod) return;

                const aiSignal = payload.signal as 'BIG' | 'SMALL' | 'RED' | 'GREEN' | 'SKIP';
                const aiNums = Array.isArray(payload.targetNumbers)
                    ? (payload.targetNumbers as [number, number])
                    : quantPred.signalNumbers;
                const aiConf = Number(payload.confidence) || quantPred.confidence;
                const aiReasoning = String(payload.reasoning || '');

                // Hard loss shield: never let AI force a trade on Quant SKIP unless extreme certainty at 0 losses,
                // and do not flip a winning Quant direction without >= 76% AI confluence
                let finalSignal: 'BIG' | 'SMALL' | 'RED' | 'GREEN' | 'SKIP' = aiSignal;
                if (quantPred.type === 'SKIP' && (consecutiveLosses >= 1 || aiConf < 82)) {
                    finalSignal = 'SKIP';
                } else if (quantPred.type !== 'SKIP' && aiSignal !== 'SKIP' && aiSignal !== quantPred.type && aiConf < 76) {
                    finalSignal = quantPred.type;
                }

                const aiTier: 'S-TIER' | 'A-TIER' | 'B-TIER' | 'HOLD' =
                    finalSignal === 'SKIP' ? 'HOLD' : aiConf >= 72 ? 'S-TIER' : aiConf >= 63 ? 'A-TIER' : 'B-TIER';

                const aiLogLine = `[AI PATTERN] ${finalSignal} (${aiConf}%) · [${aiNums[0]}, ${aiNums[1]}] — ${aiReasoning}`;

                setNextPrediction(prev => ({
                    ...prev,
                    type: finalSignal,
                    luckyNumber: aiNums[0],
                    signalNumbers: aiNums,
                    confidence: aiConf,
                    tier: aiTier,
                    strategy:
                        finalSignal === 'SKIP'
                            ? 'ANTI-CASCADE SHIELD'
                            : recoveryActive
                            ? '1-STEP AI FUSION'
                            : 'AI PATTERN FUSION',
                    aiPowered: true,
                    aiReasoning,
                    logs: [...prev.logs, aiLogLine]
                }));

                setMarketAnalysis(prev => ({
                    ...prev,
                    reasoningLogs: [...prev.reasoningLogs, aiLogLine]
                }));

                setHistoryData(prev => {
                    const updated = prev.map(item =>
                        item.period === targetPeriod && item.resultStatus === 'PENDING'
                            ? {
                                  ...item,
                                  prediction: finalSignal,
                                  predictionNumber: aiNums[0],
                                  signalNumbers: aiNums,
                                  confidence: aiConf,
                                  tier: aiTier,
                                  strategy: finalSignal === 'SKIP' ? 'ANTI-CASCADE SHIELD' : 'AI PATTERN FUSION'
                              }
                            : item
                    );
                    historyDataRef.current = updated;
                    return updated;
                });

                setAiStatus('READY');
            } catch (err) {
                if (activePeriodRef.current !== targetPeriod) return;
                const message = err instanceof Error ? err.message : 'Quant pattern engine active';
                setAiStatus('ERROR');
                setAiError(message);
            }
        },
        []
    );

    const handleManualAiRefresh = useCallback(() => {
        if (recentDraws.length >= 6 && currentPeriod !== 'Loading...') {
            const recentOutcomes: RecentOutcomeFeedback[] = historyData
                .filter(h => h.resultStatus === 'WIN' || h.resultStatus === 'LUCKY_WIN' || h.resultStatus === 'LOSS')
                .slice(0, 6)
                .map(h => ({ prediction: h.prediction, actual: h.actual, resultStatus: h.resultStatus }));
            requestAiRefinement(
                currentPeriod,
                recentDraws,
                nextPrediction,
                isRecoveryMode,
                recoveryStep,
                winStreak,
                recentOutcomes,
                true
            );
        }
    }, [recentDraws, currentPeriod, nextPrediction, isRecoveryMode, recoveryStep, winStreak, historyData, requestAiRefinement]);

    // Try Express proxy first; if unavailable (GitHub Pages / vite preview / static ZIP), automatically query direct WinGo feed
    const fetchData = useCallback(async () => {
        if (isFetchingRef.current) return;
        isFetchingRef.current = true;

        try {
            let data: APIResponse | null = null;

            // 1. Same-origin Express proxy (/api/wingo/history)
            try {
                const proxyRes = await fetch(`/api/wingo/history?t=${Date.now()}`, {
                    signal: AbortSignal.timeout(6000)
                });
                if (proxyRes.ok) {
                    const text = await proxyRes.text();
                    if (text && text.trim().startsWith('{')) {
                        const parsed = JSON.parse(text) as APIResponse;
                        if (parsed?.data?.list?.length > 0) {
                            data = parsed;
                        }
                    }
                }
            } catch {
                // Fall back to direct feed below
            }

            // 2. Direct WinGo CORS feed fallback for GitHub Pages / static hosting / standalone ZIP builds
            if (!data) {
                const directRes = await fetch(
                    `https://draw.ar-lottery01.com/WinGo/WinGo_1M/GetHistoryIssuePage.json?ts=${Date.now()}`,
                    { signal: AbortSignal.timeout(8000) }
                );
                if (directRes.ok) {
                    const text = await directRes.text();
                    if (text && text.trim().startsWith('{')) {
                        data = JSON.parse(text) as APIResponse;
                    }
                }
            }

            if (data?.data?.list && data.data.list.length > 0) {
                const mergedDraws = mergeDrawLists(data.data.list, drawArchiveRef.current);
                const latestIssue = mergedDraws[0].issueNumber;

                if (lastCheckedPeriodRef.current !== latestIssue) {
                    drawArchiveRef.current = mergedDraws;
                    setRecentDraws(mergedDraws.slice(0, 50));
                    try {
                        localStorage.setItem(DRAW_ARCHIVE_KEY, JSON.stringify(mergedDraws));
                    } catch {
                        // Ignore quota errors
                    }

                    const drawLookup = new Map<string, LotteryResult>();
                    mergedDraws.forEach(item => drawLookup.set(item.issueNumber, item));

                    const currentHistory = historyDataRef.current;
                    const currentStreakVal = winStreakRef.current;

                    let latestSettledWin: Omit<WinAlert, 'id' | 'timestamp'> | null = null;
                    const updatedHistoryBase = currentHistory.map(item => {
                        if (item.resultStatus !== 'PENDING') return item;
                        const matchedDraw = drawLookup.get(item.period);
                        if (!matchedDraw) return item;

                        const actualSize = getSize(matchedDraw.number);
                        const actualColor = getColor(matchedDraw.number);
                        const actualNum = matchedDraw.number;
                        const parsedActualNum = parseInt(actualNum, 10);
                        const matchedDualNumber = Array.isArray(item.signalNumbers)
                            ? item.signalNumbers.includes(parsedActualNum)
                            : parsedActualNum === item.predictionNumber;

                        let status: 'WIN' | 'LOSS' | 'LUCKY_WIN' | 'SKIP_DONE' = 'LOSS';
                        if (item.prediction === 'SKIP') {
                            status = 'SKIP_DONE';
                        } else {
                            let isWin = false;
                            if (item.prediction === 'BIG' && actualSize === 'BIG') isWin = true;
                            else if (item.prediction === 'SMALL' && actualSize === 'SMALL') isWin = true;
                            else if (item.prediction === 'RED' && (actualColor === 'RED' || parsedActualNum % 2 === 0)) isWin = true;
                            else if (item.prediction === 'GREEN' && (actualColor === 'GREEN' || parsedActualNum % 2 === 1)) isWin = true;

                            status = isWin ? 'WIN' : 'LOSS';
                            if (matchedDualNumber) {
                                status = 'LUCKY_WIN';
                            }
                        }

                        if (item.period === latestIssue && (status === 'WIN' || status === 'LUCKY_WIN')) {
                            latestSettledWin = {
                                period: item.period,
                                signal: item.prediction,
                                actualNumber: actualNum,
                                actualSize,
                                isNumberHit: status === 'LUCKY_WIN',
                                winStreak: currentStreakVal + 1
                            };
                        }

                        return {
                            ...item,
                            actual: actualSize,
                            number: actualNum,
                            resultStatus: status,
                            numberHit: matchedDualNumber
                        };
                    });

                    const settledGames = updatedHistoryBase.filter(
                        h => h.resultStatus === 'WIN' || h.resultStatus === 'LUCKY_WIN' || h.resultStatus === 'LOSS'
                    );

                    let currentLossStreak = 0;
                    for (const g of settledGames) {
                        if (g.resultStatus === 'LOSS') currentLossStreak++;
                        else break;
                    }

                    let nextWinStreak = 0;
                    for (const g of settledGames) {
                        if (g.resultStatus === 'WIN' || g.resultStatus === 'LUCKY_WIN') nextWinStreak++;
                        else break;
                    }

                    const newRecoveryState = currentLossStreak > 0;
                    setIsRecoveryMode(newRecoveryState);
                    setRecoveryStep(currentLossStreak);
                    setWinStreak(nextWinStreak);
                    winStreakRef.current = nextWinStreak;

                    if (latestSettledWin) {
                        triggerWinPopup({
                            ...(latestSettledWin as Omit<WinAlert, 'id' | 'timestamp'>),
                            winStreak: nextWinStreak
                        });
                    }

                    const analysis = analyzeMarket(mergedDraws);
                    const prevMarket = prevMarketRef.current;

                    if (prevMarket) {
                        if (prevMarket.trend !== analysis.trend) {
                            const isStrong = analysis.trendStrength === 'STRONG_TREND';
                            const severity =
                                analysis.trend === 'UPTREND'
                                    ? 'STRONG_UP'
                                    : analysis.trend === 'DOWNTREND'
                                    ? 'STRONG_DOWN'
                                    : 'INFO';
                            pushToast({
                                title: isStrong ? `Strong ${analysis.trend} Detected` : 'Market Trend Shift',
                                message: `Regime shifted from ${prevMarket.trend} to ${analysis.trend} (${analysis.bigCount}B / ${analysis.smallCount}S).`,
                                severity
                            });
                        } else if (
                            prevMarket.trendStrength !== 'STRONG_TREND' &&
                            analysis.trendStrength === 'STRONG_TREND'
                        ) {
                            pushToast({
                                title: 'Strong Trend Confirmation',
                                message: `${analysis.trend} escalated to STRONG_TREND (${analysis.bigCount}B / ${analysis.smallCount}S).`,
                                severity: analysis.trend === 'UPTREND' ? 'STRONG_UP' : 'STRONG_DOWN'
                            });
                        } else if (prevMarket.temperature !== 'HOT' && analysis.temperature === 'HOT') {
                            pushToast({
                                title: 'High Volatility Alert',
                                message: 'Market temperature turned HOT with rapid switches. Guard active.',
                                severity: 'VOLATILE'
                            });
                        }
                    }

                    prevMarketRef.current = {
                        trend: analysis.trend,
                        trendStrength: analysis.trendStrength,
                        temperature: analysis.temperature
                    };

                    const recentOutcomes: RecentOutcomeFeedback[] = settledGames.slice(0, 6).map(h => ({
                        prediction: h.prediction,
                        actual: h.actual,
                        resultStatus: h.resultStatus
                    }));

                    const prediction = calculateNextPrediction(
                        analysis,
                        newRecoveryState,
                        mergedDraws,
                        currentLossStreak,
                        recentOutcomes
                    );

                    setMarketAnalysis({
                        ...analysis,
                        reasoningLogs: prediction.logs
                    });
                    setNextPrediction(prediction);

                    const nextPeriodNum = /^\d+$/.test(latestIssue)
                        ? (BigInt(latestIssue) + 1n).toString()
                        : `${latestIssue}-NEXT`;
                    activePeriodRef.current = nextPeriodNum;
                    setCurrentPeriod(nextPeriodNum);

                    const alreadyExists = updatedHistoryBase.some(h => h.period === nextPeriodNum);
                    let nextHistoryState: HistoryItem[];
                    if (!alreadyExists) {
                        const newItem: HistoryItem = {
                            period: nextPeriodNum,
                            prediction: prediction.type,
                            predictionColor: prediction.color,
                            predictionNumber: prediction.luckyNumber,
                            signalNumbers: prediction.signalNumbers,
                            bestSmallNumber: prediction.bestSmallNumber,
                            bestBigNumber: prediction.bestBigNumber,
                            confidence: prediction.confidence,
                            actual: '-',
                            number: '-',
                            resultStatus: 'PENDING',
                            timestamp: Date.now(),
                            isRecovery: newRecoveryState,
                            strategy: prediction.strategy,
                            tier: prediction.tier,
                            recoveryStep: currentLossStreak
                        };
                        nextHistoryState = [newItem, ...updatedHistoryBase].slice(0, 50);
                    } else {
                        nextHistoryState = updatedHistoryBase;
                    }

                    historyDataRef.current = nextHistoryState;
                    setHistoryData(nextHistoryState);
                    lastCheckedPeriodRef.current = latestIssue;

                    requestAiRefinement(
                        nextPeriodNum,
                        mergedDraws.slice(0, 60),
                        prediction,
                        newRecoveryState,
                        currentLossStreak,
                        nextWinStreak,
                        recentOutcomes
                    );
                }
            }
        } catch {
            // Transient network error ignored cleanly until next 2s tick
        } finally {
            isFetchingRef.current = false;
        }
    }, [pushToast, triggerWinPopup, requestAiRefinement]);

    useEffect(() => {
        if (!isAuthenticated) return;
        fetchData();
        intervalRef.current = window.setInterval(fetchData, 2000);
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [fetchData, isAuthenticated]);

    if (!isAuthenticated) {
        return <Login onLogin={handleLogin} />;
    }

    return (
        <Layout
            activeTab={activeTab}
            onTabChange={setActiveTab}
            accuracy={stats.accuracy}
            numberHits={stats.numberHits}
            onLock={handleLock}
        >
            <WinPopup alert={winAlert} onDismiss={() => setWinAlert(null)} />
            <ToastContainer toasts={toasts} onDismiss={dismissToast} />
            <OfflineIndicator />

            <div className={activeTab === Tab.DASHBOARD ? 'block' : 'hidden'}>
                <Dashboard
                    nextPeriod={currentPeriod}
                    prediction={nextPrediction}
                    stats={stats}
                    marketStatus={marketAnalysis.recommendation}
                    analysis={marketAnalysis}
                    isRecovery={isRecoveryMode}
                    recoveryStep={recoveryStep}
                    winStreak={winStreak}
                    recentDraws={recentDraws}
                    aiStatus={aiStatus}
                    aiError={aiError}
                    onRefreshAi={handleManualAiRefresh}
                />
            </div>

            <div className={activeTab === Tab.ANALYTICS ? 'block' : 'hidden'}>
                <Analytics
                    analysis={marketAnalysis}
                    history={historyData}
                    recentDraws={recentDraws}
                    prediction={nextPrediction}
                    stats={stats}
                />
            </div>

            <div className={activeTab === Tab.BROWSER ? 'block' : 'hidden'}>
                <BrowserView
                    nextPeriod={currentPeriod}
                    prediction={nextPrediction}
                    isRecovery={isRecoveryMode}
                />
            </div>

            <div className={activeTab === Tab.HISTORY ? 'block' : 'hidden'}>
                <History
                    history={historyData}
                    recentDraws={recentDraws}
                    stats={stats}
                    onResetSession={handleResetSession}
                />
            </div>
        </Layout>
    );
};

export default App;
