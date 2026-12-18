export interface NumberScore {
    num: number;
    score: number; // 0-99 probability score
    gap: number;   // rounds since last seen
    freq: number;  // appearances in recent window
    color: 'RED' | 'GREEN' | 'VIOLET';
    status: 'HOT' | 'DUE' | 'COLD' | 'NEUTRAL';
    mirror: number;
    reason: string;
    isTop?: boolean;
}

export interface SignalFactor {
    label: string;
    value: string;
    bias: 'BIG' | 'SMALL' | 'RED' | 'GREEN' | 'NEUTRAL';
    strength: number; // 0-100
}

export interface MarketToast {
    id: string;
    title: string;
    message: string;
    severity: 'STRONG_UP' | 'STRONG_DOWN' | 'VOLATILE' | 'INFO';
    timestamp: number;
}

export interface WinAlert {
    id: string;
    period: string;
    signal: string;
    actualNumber: string;
    actualSize: string;
    isNumberHit: boolean;
    winStreak: number;
    timestamp: number;
}

export interface HistoryItem {
    period: string;
    prediction: string; // 'BIG' | 'SMALL' | 'RED' | 'GREEN' | 'SKIP'
    predictionColor: 'RED' | 'GREEN' | 'VIOLET' | 'NONE';
    predictionNumber: number;
    signalNumbers?: [number, number];
    bestSmallNumber: number;
    bestBigNumber: number;
    confidence: number;
    actual: string; // 'BIG' | 'SMALL' | '-'
    number: string; // '0'-'9' | '-'
    resultStatus: 'WIN' | 'LOSS' | 'LUCKY_WIN' | 'SKIP_DONE' | 'PENDING';
    numberHit?: boolean;
    timestamp: number;
    isRecovery: boolean;
    strategy?: string;
    tier?: 'S-TIER' | 'A-TIER' | 'B-TIER' | 'HOLD';
    recoveryStep?: number;
}

export interface GameStats {
    wins: number;          // Total signal wins (WIN + LUCKY_WIN)
    losses: number;        // Total signal losses
    numberHits: number;    // Exact 2-number sniper hits
    total: number;         // Completed signal rounds (wins + losses)
    accuracy: string;      // Signal win rate %
    numberHitRate: string; // Dual-number hit rate %
}

export interface MarketAnalysis {
    trend: 'UPTREND' | 'DOWNTREND' | 'SIDEWAYS';
    trendStrength: string; // 'INITIALIZING' | 'MODERATE' | 'ACTIVE' | 'STRONG_TREND'
    temperature: 'HOT' | 'COLD' | 'NORMAL';
    recommendation: string;
    isUnstable: boolean;
    bigCount: number;
    smallCount: number;
    reasoningLogs: string[];
}

export interface LotteryResult {
    issueNumber: string;
    number: string;
    colour: string;
    premium: string;
}

export interface PredictionResult {
    type: 'BIG' | 'SMALL' | 'RED' | 'GREEN' | 'SKIP';
    color: 'RED' | 'GREEN' | 'VIOLET' | 'NONE';
    luckyNumber: number;
    signalNumbers: [number, number];
    bestSmallNumber: number;
    bestBigNumber: number;
    confidence: number;
    logs: string[];
    strategy: string;
    tier: 'S-TIER' | 'A-TIER' | 'B-TIER' | 'HOLD';
    colorSignal: 'RED' | 'GREEN' | 'VIOLET';
    colorConfidence: number;
    redConfidence: number;
    greenConfidence: number;
    smallConfidence: number;
    bigConfidence: number;
    topNumbers: NumberScore[];
    allNumberScores: NumberScore[];
    analysisBreakdown: SignalFactor[];
    dualNumberNote: string;
    riskLevel: 'LOW' | 'MODERATE' | 'HIGH';
    actionAdvice: string;
    aiPowered?: boolean;
    aiReasoning?: string;
}

export interface APIResponse {
    code: number;
    msg: string;
    data: {
        list: LotteryResult[];
        totalPage: number;
    };
}
