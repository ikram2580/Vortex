import React, { useState, useEffect } from 'react';
import { GameStats, MarketAnalysis, PredictionResult, LotteryResult } from '../types';
import {
    ShieldAlert,
    ShieldCheck,
    Target,
    Copy,
    Check,
    Clock,
    Crosshair,
    Zap,
    Maximize2,
    Minimize2,
    Award,
    Sparkles,
    XCircle,
    RefreshCw,
    Flame
} from 'lucide-react';
import { getColor, getSize } from '../services/predictionEngine';

interface DashboardProps {
    nextPeriod: string;
    prediction: PredictionResult;
    stats: GameStats;
    marketStatus: string;
    analysis: MarketAnalysis;
    isRecovery: boolean;
    recoveryStep: number;
    winStreak: number;
    recentDraws: LotteryResult[];
    aiStatus: 'IDLE' | 'LOADING' | 'READY' | 'ERROR';
    aiError: string | null;
    onRefreshAi: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({
    nextPeriod,
    prediction,
    stats,
    marketStatus,
    analysis,
    isRecovery,
    recoveryStep,
    winStreak,
    recentDraws,
    aiStatus,
    aiError,
    onRefreshAi
}) => {
    const [copied, setCopied] = useState(false);
    const [timeLeft, setTimeLeft] = useState<number>(0);
    const [progress, setProgress] = useState<number>(100);
    const [focusDisplay, setFocusDisplay] = useState<boolean>(false);

    useEffect(() => {
        const updateClock = () => {
            const seconds = new Date().getSeconds();
            const remaining = 60 - seconds;
            setTimeLeft(remaining === 60 ? 0 : remaining);
            setProgress((remaining / 60) * 100);
        };
        updateClock();
        const timer = setInterval(updateClock, 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!focusDisplay) return;
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setFocusDisplay(false);
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [focusDisplay]);

    const isLocked = timeLeft <= 5;
    const radius = 18;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    let mainText = isLocked ? 'LOCKED' : prediction.type;
    let mainGradientClass = 'bg-gradient-to-r from-amber-200 via-yellow-300 to-orange-400 bg-clip-text text-transparent text-glow-gold';
    let signalBorderClass = 'border-teal-400/40 hg-panel-teal';
    let stageGlowClass = 'bg-teal-500/20';

    if (isLocked) {
        mainGradientClass = 'text-slate-300 animate-pulse';
        signalBorderClass = 'border-rose-400/50 hg-panel-coral';
        stageGlowClass = 'bg-rose-500/20';
    } else if (prediction.type === 'SKIP') {
        mainGradientClass = 'bg-gradient-to-r from-slate-100 via-slate-300 to-indigo-200 bg-clip-text text-transparent';
        signalBorderClass = 'border-amber-400/50 hg-panel-gold';
        stageGlowClass = 'bg-amber-500/15';
    } else if (prediction.type === 'BIG') {
        mainGradientClass = 'bg-gradient-to-r from-amber-100 via-yellow-300 to-orange-400 bg-clip-text text-transparent text-glow-gold';
        signalBorderClass = 'border-amber-400/50 hg-panel-gold';
        stageGlowClass = 'bg-amber-500/25';
    } else if (prediction.type === 'SMALL') {
        mainGradientClass = 'bg-gradient-to-r from-sky-100 via-cyan-300 to-teal-300 bg-clip-text text-transparent text-glow-teal';
        signalBorderClass = 'border-sky-400/50 hg-panel-teal';
        stageGlowClass = 'bg-sky-500/25';
    } else if (prediction.type === 'RED') {
        mainGradientClass = 'bg-gradient-to-r from-rose-200 via-pink-300 to-red-400 bg-clip-text text-transparent text-glow-coral';
        signalBorderClass = 'border-rose-400/55 hg-panel-coral';
        stageGlowClass = 'bg-rose-500/25';
    } else if (prediction.type === 'GREEN') {
        mainGradientClass = 'bg-gradient-to-r from-emerald-100 via-teal-300 to-cyan-300 bg-clip-text text-transparent text-glow-teal';
        signalBorderClass = 'border-teal-400/55 hg-panel-teal';
        stageGlowClass = 'bg-teal-500/25';
    }

    const [sigNum1, sigNum2] = prediction.signalNumbers;
    const sigNum1Info = prediction.allNumberScores.find(n => n.num === sigNum1);
    const sigNum2Info = prediction.allNumberScores.find(n => n.num === sigNum2);

    const periodShort3 = nextPeriod === 'Loading...' ? '---' : nextPeriod.slice(-3);
    const compactSignalCode = `${periodShort3}/${prediction.type}/${sigNum1}-${sigNum2}`;
    const decoratedCopyText = `⚡ ${compactSignalCode} 🎯`;

    const handleCopySignal = () => {
        if (isLocked) return;
        navigator.clipboard.writeText(decoratedCopyText).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    const formatTime = (seconds: number) => `00:${seconds < 10 ? '0' : ''}${seconds}`;
    const winRatioPct = stats.total > 0 ? Math.round((stats.wins / stats.total) * 100) : 0;

    return (
        <div className="space-y-4 animate-fadeIn">
            {/* Focus Display Modal */}
            {focusDisplay && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Live Signal Focus Display"
                    className="fixed inset-0 z-[70] bg-[#040712]/95 backdrop-blur-xl flex flex-col items-center justify-center p-5 text-center animate-fadeIn"
                >
                    <button
                        type="button"
                        onClick={() => setFocusDisplay(false)}
                        className="absolute top-[calc(1rem+env(safe-area-inset-top))] right-4 px-3.5 py-2 min-h-[44px] border border-indigo-400/35 bg-white/[0.05] rounded-xl text-xs font-bold uppercase text-slate-100 hover:border-teal-400 flex items-center gap-1.5"
                    >
                        <Minimize2 size={15} />
                        <span>Exit Display</span>
                    </button>

                    <div className="text-xs font-mono uppercase tracking-widest text-slate-300 tabular-nums mb-2">
                        #{periodShort3} · {formatTime(timeLeft)}
                    </div>

                    <div className={`font-display text-6xl sm:text-8xl font-extrabold tracking-widest my-3 ${mainGradientClass}`}>
                        {mainText}
                    </div>

                    <div className="font-mono text-base font-bold text-teal-200 tracking-wider mb-6 tabular-nums">
                        {decoratedCopyText}
                    </div>

                    <div className="grid grid-cols-2 gap-3.5 max-w-sm w-full">
                        {[sigNum1, sigNum2].map((num, idx) => (
                            <div
                                key={num}
                                className="hg-panel-teal border border-teal-400/50 rounded-2xl p-5 text-center animate-number-flip"
                            >
                                <div className="text-[10px] font-mono text-slate-300 uppercase">Target #{idx + 1}</div>
                                <div className="text-5xl font-black text-white font-mono tabular-nums mt-1">{num}</div>
                                <div className="text-xs font-mono text-teal-300 tabular-nums mt-1">
                                    {prediction.allNumberScores.find(n => n.num === num)?.score ?? '--'}%
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* 1-Step Cover Shield Banner */}
            {isRecovery && (
                <div className="hg-panel-gold border border-amber-400/55 px-4 py-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl animate-fadeIn">
                    <div className="flex items-center gap-2">
                        <ShieldAlert className="text-amber-300 w-4 h-4 shrink-0" />
                        <span className="text-amber-100 font-display font-bold tracking-wider uppercase text-xs">
                            1-Step Precision Cover Active
                        </span>
                    </div>
                    <span className="text-xs font-mono font-bold text-teal-300 tabular-nums whitespace-nowrap">
                        {prediction.type === 'SKIP' ? 'Holding Choppy Round' : `${prediction.confidence}% High-Confidence Lock`}
                    </span>
                </div>
            )}

            {/* Desktop 2-Column Split / Mobile Stack */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* LEFT COLUMN: Timer + Stream + High-Graphics Signal Stage */}
                <div className="lg:col-span-7 space-y-4 min-w-0">
                    {/* Period & Countdown Card */}
                    <section
                        aria-label="Current period and countdown"
                        className={`${isLocked ? 'hg-panel-coral border-rose-400/45' : 'hg-panel-teal border-indigo-400/30'} border p-3.5 sm:p-4 rounded-2xl relative overflow-hidden`}
                    >
                        <div className="flex justify-between items-center gap-3">
                            <div className="min-w-0">
                                <div className="text-[11px] font-mono text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                                    <Target size={13} className="text-teal-300 shrink-0" />
                                    <span>Period</span>
                                    <span aria-hidden="true">·</span>
                                    <span className={marketStatus === 'TRADE' ? 'text-teal-300 font-bold' : 'text-amber-300 font-bold'}>
                                        {marketStatus}
                                    </span>
                                </div>
                                <div className="font-display text-xl sm:text-2xl font-bold text-white tracking-wider tabular-nums mt-0.5 truncate">
                                    {nextPeriod === 'Loading...' ? 'SYNCING...' : `#${nextPeriod.slice(-4)}`}
                                </div>
                            </div>

                            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                                <div className="text-right">
                                    <div className="text-[11px] font-mono text-slate-300 uppercase tracking-wider flex items-center justify-end gap-1">
                                        <Clock size={12} className="text-sky-300" />
                                        <span>Timer</span>
                                    </div>
                                    <div
                                        className={`font-mono text-xl sm:text-2xl font-extrabold tracking-wider tabular-nums ${
                                            isLocked ? 'text-rose-300' : 'text-amber-300'
                                        }`}
                                    >
                                        {formatTime(timeLeft)}
                                    </div>
                                </div>

                                <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
                                    <svg className="w-11 h-11 -rotate-90 drop-shadow-[0_0_8px_rgba(45,212,191,0.35)]" viewBox="0 0 44 44" aria-hidden="true">
                                        <circle
                                            cx="22"
                                            cy="22"
                                            r={radius}
                                            fill="none"
                                            stroke="rgba(148,163,184,0.18)"
                                            strokeWidth="3.2"
                                        />
                                        <circle
                                            cx="22"
                                            cy="22"
                                            r={radius}
                                            fill="none"
                                            stroke={isLocked ? '#fb7185' : isRecovery ? '#fbbf24' : '#2dd4bf'}
                                            strokeWidth="3.2"
                                            strokeLinecap="round"
                                            strokeDasharray={circumference}
                                            strokeDashoffset={strokeDashoffset}
                                            style={{ transition: 'stroke-dashoffset 0.9s linear' }}
                                        />
                                    </svg>
                                    <span className="absolute text-[10px] font-mono font-bold tabular-nums text-white">
                                        {timeLeft}s
                                    </span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Live 10-Draw Stream: 5x2 on Mobile, 10x1 on Tablet/Desktop */}
                    {recentDraws.length > 0 && (
                        <section aria-label="Recent draw stream" className="hg-panel border border-indigo-400/25 rounded-2xl p-3.5">
                            <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 mb-2.5">
                                <span className="uppercase tracking-wider font-bold text-sky-300">
                                    Live Draw Stream
                                </span>
                                <span className="tabular-nums text-slate-400">Last {Math.min(10, recentDraws.length)} Outcomes</span>
                            </div>
                            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 sm:gap-1.5 font-mono">
                                {recentDraws.slice(0, 10).map((draw, idx) => {
                                    const color = getColor(draw.number);
                                    const size = getSize(draw.number);
                                    const nodeStyle =
                                        color === 'VIOLET'
                                            ? 'hg-orb-violet border-purple-400/75 text-purple-100'
                                            : color === 'RED'
                                            ? 'hg-orb-red border-rose-400/75 text-rose-100'
                                            : 'hg-orb-green border-teal-400/75 text-teal-100';

                                    return (
                                        <div
                                            key={draw.issueNumber}
                                            title={`#${draw.issueNumber.slice(-4)}: ${draw.number} (${size} · ${color})`}
                                            className={`flex flex-col items-center justify-center py-2 sm:py-1.5 rounded-xl border transition-transform duration-150 hover:-translate-y-0.5 ${nodeStyle} ${
                                                idx === 0 ? 'ring-2 ring-amber-300/85 animate-number-flip' : 'opacity-95'
                                            }`}
                                        >
                                            <span className="text-base sm:text-sm font-extrabold tabular-nums leading-none">{draw.number}</span>
                                            <span className="text-[10px] sm:text-[9px] text-slate-200/90 mt-1 sm:mt-0.5 leading-none font-bold">
                                                {size === 'BIG' ? 'B' : 'S'}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    {/* High-Graphics Primary Signal Engine + Dual Numbers */}
                    <section
                        aria-label="Primary prediction signal"
                        className={`border p-4 sm:p-5 rounded-2xl relative overflow-hidden ${signalBorderClass}`}
                    >
                        <div
                            aria-hidden="true"
                            className={`pointer-events-none absolute -top-14 -right-14 w-56 h-56 rounded-full blur-3xl animate-aurora ${stageGlowClass}`}
                        />
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute top-0 left-6 right-6 h-[1.5px] bg-gradient-to-r from-transparent via-white/35 to-transparent"
                        />

                        {/* Clean Responsive Header + Action Bar */}
                        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b border-white/10 pb-3">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-100 min-w-0">
                                <Zap size={15} className={`${isRecovery ? 'text-amber-300' : 'text-teal-300'} shrink-0`} />
                                <span className="font-display font-bold uppercase tracking-wider">Signal Engine</span>
                                <span aria-hidden="true" className="text-slate-500">·</span>
                                <span className="text-[11px] font-mono font-bold text-amber-300 whitespace-nowrap">{prediction.tier}</span>
                                {winStreak >= 2 && (
                                    <>
                                        <span aria-hidden="true" className="text-slate-500">·</span>
                                        <span className="text-[11px] font-mono font-bold text-teal-300 flex items-center gap-1 whitespace-nowrap">
                                            <Flame size={12} className="text-amber-300" />
                                            {winStreak}x Streak
                                        </span>
                                    </>
                                )}
                            </div>

                            <div className="grid grid-cols-3 sm:flex items-center gap-2 font-mono w-full sm:w-auto">
                                <button
                                    type="button"
                                    onClick={onRefreshAi}
                                    disabled={aiStatus === 'LOADING' || recentDraws.length < 6}
                                    title="Re-run Gemini AI Fusion"
                                    className="px-2.5 py-2 min-h-[40px] rounded-xl border border-purple-400/45 bg-purple-500/15 hover:bg-purple-500/25 text-purple-100 disabled:opacity-45 text-[11px] font-bold uppercase flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                                >
                                    <RefreshCw size={12} className={aiStatus === 'LOADING' ? 'animate-spin' : ''} />
                                    <span>AI Sync</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setFocusDisplay(true)}
                                    className="px-2.5 py-2 min-h-[40px] rounded-xl border border-sky-400/45 bg-sky-500/15 hover:bg-sky-500/25 text-sky-100 text-[11px] font-bold uppercase flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                                >
                                    <Maximize2 size={12} />
                                    <span>Focus</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleCopySignal}
                                    disabled={isLocked}
                                    className={`flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border transition-all duration-150 text-[11px] font-bold uppercase whitespace-nowrap shrink-0 ${
                                        copied
                                            ? 'bg-teal-400/30 border-teal-300 text-teal-100 shadow-glow-teal'
                                            : isLocked
                                            ? 'bg-white/5 border-slate-700 text-slate-500 cursor-not-allowed'
                                            : 'bg-teal-400/20 border-teal-400/50 text-teal-100 hover:bg-teal-400/30'
                                    }`}
                                >
                                    {copied ? <Check size={13} /> : <Copy size={13} />}
                                    <span>{copied ? 'Copied' : 'Copy'}</span>
                                </button>
                            </div>
                        </div>

                        {/* Hero Signal Stage */}
                        <div className="relative z-10 py-6 px-3.5 sm:px-5 bg-[#050916]/85 rounded-2xl border border-white/10 shadow-inner flex flex-col items-center justify-center text-center mb-3.5 overflow-hidden">
                            {/* Volumetric Core Glow */}
                            <div
                                aria-hidden="true"
                                className={`pointer-events-none absolute w-48 h-28 rounded-full blur-3xl opacity-60 ${stageGlowClass}`}
                            />

                            {!isLocked && (
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-y-0 w-28 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-beam"
                                />
                            )}

                            {isLocked && (
                                <div className="absolute inset-0 bg-[#040712]/90 flex flex-col items-center justify-center z-20 backdrop-blur-md rounded-2xl p-4">
                                    <span className="font-display text-base sm:text-lg text-rose-300 font-bold tracking-widest animate-pulse">
                                        LOCKED · SETTLING ROUND
                                    </span>
                                    <span className="text-xs font-mono text-slate-300 mt-1.5 tabular-nums">
                                        Next signal unlocks in {timeLeft}s
                                    </span>
                                </div>
                            )}

                            {/* Dominant Single Signal */}
                            <div
                                key={`${nextPeriod}-${prediction.type}`}
                                className={`relative font-display text-5xl sm:text-7xl font-extrabold tracking-[0.08em] sm:tracking-[0.14em] animate-signal-reveal ${mainGradientClass}`}
                            >
                                {mainText}
                            </div>

                            {/* Compact Signal Preview (754/BIG/6-9) */}
                            {!isLocked && (
                                <button
                                    type="button"
                                    onClick={handleCopySignal}
                                    title="Tap to copy compact signal"
                                    className="relative mt-3 px-4 py-2 min-h-[40px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 font-mono text-sm font-bold tracking-wider text-white tabular-nums transition-colors"
                                >
                                    {decoratedCopyText}
                                </button>
                            )}

                            {!isLocked && (
                                <div className="relative mt-2.5 flex flex-wrap items-center justify-center gap-2 text-xs font-mono text-slate-200 tabular-nums">
                                    <span>
                                        Confidence <strong className="text-white">{prediction.confidence}%</strong>
                                    </span>
                                    <span aria-hidden="true" className="text-slate-500">·</span>
                                    <span className={prediction.aiPowered ? 'text-purple-300 font-bold' : 'text-teal-300 font-bold'}>
                                        {aiStatus === 'LOADING'
                                            ? 'AI Analyzing...'
                                            : prediction.aiPowered
                                            ? 'Gemini AI Fusion'
                                            : 'Triple-Confluence Engine'}
                                    </span>
                                </div>
                            )}

                            {/* 3D Metallic Dual Hit Numbers */}
                            <div className="relative w-full mt-5 pt-4 border-t border-white/10">
                                <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                                    {[
                                        { num: sigNum1, info: sigNum1Info, label: 'Target #1' },
                                        { num: sigNum2, info: sigNum2Info, label: 'Target #2' }
                                    ].map((slot) => {
                                        const cardStyle =
                                            slot.info?.color === 'VIOLET'
                                                ? 'hg-panel-violet border-purple-400/60'
                                                : slot.info?.color === 'RED'
                                                ? 'hg-panel-coral border-rose-400/60'
                                                : 'hg-panel-teal border-teal-400/60';

                                        const orbStyle =
                                            slot.info?.color === 'VIOLET'
                                                ? 'hg-orb-violet border-purple-300/60 text-purple-50'
                                                : slot.info?.color === 'RED'
                                                ? 'hg-orb-red border-rose-300/60 text-rose-50'
                                                : 'hg-orb-green border-teal-300/60 text-teal-50';

                                        return (
                                            <div
                                                key={`${nextPeriod}-dual-${slot.num}-${slot.label}`}
                                                className={`rounded-2xl border px-3 sm:px-4 py-3 flex items-center justify-between gap-2 animate-number-flip font-mono ${cardStyle}`}
                                            >
                                                <div className="text-left min-w-0">
                                                    <div className="text-[10px] text-slate-300 uppercase tracking-wider">{slot.label}</div>
                                                    <div className="text-xs font-bold text-white tabular-nums mt-1">
                                                        {slot.info?.score ?? 75}% Hit
                                                    </div>
                                                </div>
                                                <div
                                                    className={`w-12 h-12 sm:w-13 sm:h-13 rounded-2xl border flex items-center justify-center text-2xl sm:text-3xl font-black tabular-nums leading-none shrink-0 ${
                                                        isLocked ? 'blur-sm text-slate-500 border-white/10' : orbStyle
                                                    }`}
                                                >
                                                    {slot.num}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Single-Axis Probability Meter */}
                            <div className="relative w-full mt-4 font-mono">
                                {prediction.type === 'RED' || prediction.type === 'GREEN' ? (
                                    <>
                                        <div className="flex justify-between text-[11px] font-bold text-slate-300 mb-1.5 tabular-nums">
                                            <span className="text-rose-300">RED {prediction.redConfidence}%</span>
                                            <span className="text-teal-300">GREEN {prediction.greenConfidence}%</span>
                                        </div>
                                        <div className="h-2.5 w-full bg-slate-950 rounded-full overflow-hidden flex border border-white/15">
                                            <div
                                                className="h-full bg-gradient-to-r from-rose-500 via-pink-400 to-rose-300 transition-all duration-500"
                                                style={{ width: `${prediction.redConfidence}%` }}
                                            />
                                            <div
                                                className="h-full bg-gradient-to-r from-teal-400 via-emerald-300 to-cyan-300 transition-all duration-500"
                                                style={{ width: `${prediction.greenConfidence}%` }}
                                            />
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div className="flex justify-between text-[11px] font-bold text-slate-300 mb-1.5 tabular-nums">
                                            <span className="text-sky-300">SMALL {prediction.smallConfidence}%</span>
                                            <span className="text-amber-300">BIG {prediction.bigConfidence}%</span>
                                        </div>
                                        <div className="h-2.5 w-full bg-slate-950 rounded-full overflow-hidden flex border border-white/15">
                                            <div
                                                className="h-full bg-gradient-to-r from-sky-500 via-cyan-400 to-teal-300 transition-all duration-500"
                                                style={{ width: `${prediction.smallConfidence}%` }}
                                            />
                                            <div
                                                className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 transition-all duration-500"
                                                style={{ width: `${prediction.bigConfidence}%` }}
                                            />
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Clean Minimal Footer Status */}
                        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px] font-mono text-slate-300">
                            <span className="leading-relaxed">
                                {aiStatus === 'ERROR' && aiError
                                    ? `AI Notice: ${aiError}`
                                    : prediction.aiReasoning
                                    ? prediction.aiReasoning
                                    : `Trend: ${analysis.trend} · ${analysis.temperature}`}
                            </span>
                            <span className="text-teal-300 font-bold shrink-0">{prediction.strategy}</span>
                        </div>
                    </section>

                    {/* Session Summary Strip: 2x2 on Mobile, 4x1 on Tablet/Desktop */}
                    <section aria-label="Session statistics" className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono">
                        <div className="hg-panel-teal border border-teal-400/40 p-3 text-center rounded-xl">
                            <div className="text-[10px] text-slate-300 uppercase font-bold">Signal Win</div>
                            <div className="text-lg font-extrabold text-teal-300 tabular-nums mt-0.5">{stats.wins}</div>
                        </div>
                        <div className="hg-panel-coral border border-rose-400/40 p-3 text-center rounded-xl">
                            <div className="text-[10px] text-slate-300 uppercase font-bold">Signal Loss</div>
                            <div className="text-lg font-extrabold text-rose-300 tabular-nums mt-0.5">{stats.losses}</div>
                        </div>
                        <div className="hg-panel-violet border border-purple-400/40 p-3 text-center rounded-xl">
                            <div className="text-[10px] text-slate-300 uppercase font-bold">Number Hit</div>
                            <div className="text-lg font-extrabold text-purple-300 tabular-nums mt-0.5">{stats.numberHits}</div>
                        </div>
                        <div className="hg-panel-gold border border-amber-400/40 p-3 text-center rounded-xl">
                            <div className="text-[10px] text-slate-300 uppercase font-bold">Win Rate</div>
                            <div className="text-lg font-extrabold text-amber-300 tabular-nums mt-0.5">{stats.accuracy}</div>
                        </div>
                    </section>
                </div>

                {/* RIGHT COLUMN: Pure Signal Scorecard + Professional Number System */}
                <div className="lg:col-span-5 space-y-4 min-w-0">
                    {/* 3-Metric Pure Signal & 1-Step Cover Scorecard */}
                    <section
                        aria-label="Signal win, signal loss, and number hit tracker"
                        className="hg-panel-teal border border-teal-400/40 rounded-2xl p-4"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 border-b border-white/10 pb-2.5">
                            <div className="flex items-center gap-2">
                                <Award size={15} className="text-teal-300 shrink-0" />
                                <h2 className="font-display text-xs font-bold uppercase tracking-wider text-white">
                                    Signal &amp; Number Scorecard
                                </h2>
                            </div>
                            <span className="text-[10px] font-mono font-bold text-amber-300 uppercase tabular-nums">
                                {stats.total} Tracked
                            </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 sm:gap-2.5 mb-3.5 font-mono">
                            <div className="bg-teal-500/15 border border-teal-400/45 rounded-xl p-2.5 sm:p-3 text-center transition-transform duration-150 hover:-translate-y-0.5">
                                <div className="flex items-center justify-center gap-1 text-[9px] sm:text-[10px] text-teal-200 uppercase font-bold whitespace-nowrap">
                                    <ShieldCheck size={12} className="shrink-0" />
                                    <span>Wins</span>
                                </div>
                                <div className="text-xl sm:text-2xl font-extrabold text-white tabular-nums mt-1">
                                    {stats.wins}
                                </div>
                                <div className="text-[10px] text-teal-300 tabular-nums mt-0.5">
                                    {stats.accuracy}
                                </div>
                            </div>

                            <div className="bg-rose-500/15 border border-rose-400/45 rounded-xl p-2.5 sm:p-3 text-center transition-transform duration-150 hover:-translate-y-0.5">
                                <div className="flex items-center justify-center gap-1 text-[9px] sm:text-[10px] text-rose-200 uppercase font-bold whitespace-nowrap">
                                    <XCircle size={12} className="shrink-0" />
                                    <span>Losses</span>
                                </div>
                                <div className="text-xl sm:text-2xl font-extrabold text-white tabular-nums mt-1">
                                    {stats.losses}
                                </div>
                                <div className="text-[10px] text-slate-300 tabular-nums mt-0.5">
                                    {recoveryStep > 0 ? `Shield:${recoveryStep}` : '0 Streak'}
                                </div>
                            </div>

                            <div className="bg-purple-500/15 border border-purple-400/45 rounded-xl p-2.5 sm:p-3 text-center transition-transform duration-150 hover:-translate-y-0.5">
                                <div className="flex items-center justify-center gap-1 text-[9px] sm:text-[10px] text-purple-200 uppercase font-bold whitespace-nowrap">
                                    <Sparkles size={12} className="shrink-0" />
                                    <span>Num Hit</span>
                                </div>
                                <div className="text-xl sm:text-2xl font-extrabold text-white tabular-nums mt-1">
                                    {stats.numberHits}
                                </div>
                                <div className="text-[10px] text-purple-300 tabular-nums mt-0.5">
                                    {stats.numberHitRate}
                                </div>
                            </div>
                        </div>

                        <div className="bg-[#050916]/85 border border-white/10 rounded-xl p-3 font-mono">
                            <div className="flex items-center justify-between text-[11px] mb-1.5">
                                <span className="text-slate-300 uppercase">Signal Accuracy Ratio</span>
                                <span className="text-teal-300 font-bold tabular-nums">
                                    {stats.wins}W / {stats.losses}L ({stats.accuracy})
                                </span>
                            </div>
                            <div className="h-2.5 w-full bg-slate-950 rounded-full overflow-hidden flex border border-white/15">
                                <div
                                    className="h-full bg-gradient-to-r from-teal-400 via-cyan-300 to-sky-400 transition-all duration-500"
                                    style={{ width: `${stats.total > 0 ? winRatioPct : 50}%` }}
                                />
                                <div
                                    className="h-full bg-gradient-to-r from-rose-500 to-pink-500 transition-all duration-500"
                                    style={{ width: `${stats.total > 0 ? 100 - winRatioPct : 50}%` }}
                                />
                            </div>
                        </div>
                    </section>

                    {/* Professional Number Sniper System */}
                    <section
                        aria-label="Professional number sniper matrix"
                        className="hg-panel-violet border border-indigo-400/35 rounded-2xl p-4"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 border-b border-white/10 pb-2.5">
                            <div className="flex items-center gap-2">
                                <Crosshair size={15} className="text-sky-300 shrink-0" />
                                <h2 className="font-display text-xs font-bold uppercase tracking-wider text-white">
                                    Pro Sniper Numbers (0–9)
                                </h2>
                            </div>
                            <span className="text-[10px] font-mono text-sky-300 font-bold tabular-nums">
                                Pool: {prediction.type}
                            </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 mb-3.5 font-mono">
                            {prediction.topNumbers.map((item, idx) => {
                                const ringClass =
                                    idx === 0
                                        ? 'hg-panel-teal border-teal-400/70'
                                        : idx === 1
                                        ? 'hg-panel-gold border-amber-400/65'
                                        : 'border-sky-400/60 bg-sky-500/15';
                                const digitColor =
                                    item.color === 'VIOLET'
                                        ? 'text-purple-200'
                                        : item.color === 'RED'
                                        ? 'text-rose-200'
                                        : 'text-teal-100';

                                return (
                                    <div
                                        key={`${nextPeriod}-top-${item.num}`}
                                        className={`rounded-xl border p-2.5 text-center animate-number-flip ${ringClass}`}
                                    >
                                        <div className="text-[9px] text-slate-300 uppercase font-bold">
                                            Top #{idx + 1}
                                        </div>
                                        <div className={`text-2xl sm:text-3xl font-extrabold tabular-nums my-0.5 ${isLocked ? 'blur-sm' : digitColor}`}>
                                            {item.num}
                                        </div>
                                        <div className="text-[10px] text-white font-bold tabular-nums">{item.score}%</div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="grid grid-cols-5 gap-1.5 sm:gap-2 font-mono">
                            {prediction.allNumberScores.map((item) => {
                                const isSignalMatch = item.num === sigNum1 || item.num === sigNum2;
                                const colorClass =
                                    item.color === 'VIOLET'
                                        ? 'text-purple-200'
                                        : item.color === 'RED'
                                        ? 'text-rose-300'
                                        : 'text-teal-200';

                                return (
                                    <div
                                        key={item.num}
                                        title={`Digit ${item.num} | ${item.color} | Gap ${item.gap} | Freq ${item.freq}`}
                                        className={`rounded-xl border px-1.5 py-2 sm:p-2 text-center transition-all duration-150 hover:-translate-y-0.5 ${
                                            isSignalMatch
                                                ? 'border-teal-300 bg-gradient-to-b from-teal-500/25 to-teal-950/60 shadow-glow-teal'
                                                : item.isTop
                                                ? 'border-amber-400/55 bg-gradient-to-b from-amber-500/15 to-amber-950/40'
                                                : 'border-white/15 bg-[#050916]/80'
                                        }`}
                                    >
                                        <div className={`text-lg sm:text-xl font-extrabold tabular-nums leading-tight ${colorClass}`}>
                                            {item.num}
                                        </div>
                                        <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden my-1">
                                            <div
                                                className={`h-full ${
                                                    isSignalMatch
                                                        ? 'bg-gradient-to-r from-teal-300 to-cyan-300'
                                                        : item.isTop
                                                        ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                                                        : 'bg-indigo-400/80'
                                                }`}
                                                style={{ width: `${item.score}%` }}
                                            />
                                        </div>
                                        <div className="text-[9px] font-bold text-slate-200 tabular-nums">{item.score}%</div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;