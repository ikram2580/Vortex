import React, { useMemo, useState } from 'react';
import { GameStats, HistoryItem, LotteryResult } from '../types';
import {
    Activity,
    CheckCircle2,
    Clock,
    Crosshair,
    Flame,
    ShieldCheck,
    Sparkles,
    Trash2,
    TrendingUp,
    XCircle
} from 'lucide-react';
import { getColor, getSize } from '../services/predictionEngine';

interface HistoryProps {
    history: HistoryItem[];
    recentDraws: LotteryResult[];
    stats: GameStats;
    onResetSession: () => void;
}

type HistoryFilter = 'ALL' | 'WINS' | 'LOSSES' | 'NUM HITS' | 'COVER' | 'SKIPPED';
type HistoryView = 'EXECUTION' | 'MARKET';

const getOrbClass = (num: number | string): string => {
    const color = getColor(num);
    if (color === 'VIOLET') return 'hg-orb-violet text-purple-100 border-purple-400/50';
    if (color === 'RED') return 'hg-orb-red text-rose-100 border-rose-400/50';
    return 'hg-orb-green text-teal-100 border-teal-400/50';
};

const getSignalTextClass = (prediction: string, isRecovery?: boolean): string => {
    if (prediction === 'BIG') return 'text-amber-300 text-glow-gold';
    if (prediction === 'SMALL') return isRecovery ? 'text-amber-300 text-glow-gold' : 'text-sky-300';
    if (prediction === 'RED') return 'text-rose-300 text-glow-coral';
    if (prediction === 'GREEN') return 'text-teal-300 text-glow-teal';
    return 'text-slate-400';
};

const History: React.FC<HistoryProps> = ({ history, recentDraws, stats, onResetSession }) => {
    const [view, setView] = useState<HistoryView>('EXECUTION');
    const [filter, setFilter] = useState<HistoryFilter>('ALL');

    const metrics = useMemo(() => {
        let skipped = 0;
        let wins = 0;
        let losses = 0;
        let hits = 0;
        let covers = 0;

        for (const h of history) {
            if (h.resultStatus === 'SKIP_DONE') skipped++;
            if (h.resultStatus === 'WIN' || h.resultStatus === 'LUCKY_WIN') wins++;
            if (h.resultStatus === 'LOSS') losses++;
            if (h.resultStatus === 'LUCKY_WIN' || h.numberHit) hits++;
            if (h.isRecovery) covers++;
        }

        // Compute current & best win streak chronologically (history is newest-first)
        const settledAsc = [...history]
            .filter(h => h.resultStatus === 'WIN' || h.resultStatus === 'LUCKY_WIN' || h.resultStatus === 'LOSS')
            .reverse();

        let currentStreak = 0;
        let bestStreak = 0;
        let running = 0;

        for (const item of settledAsc) {
            if (item.resultStatus === 'WIN' || item.resultStatus === 'LUCKY_WIN') {
                running++;
                if (running > bestStreak) bestStreak = running;
            } else {
                running = 0;
            }
        }
        currentStreak = running;

        const recentTimeline = history.slice(0, 20);

        return {
            skipped,
            wins,
            losses,
            hits,
            covers,
            currentStreak,
            bestStreak,
            recentTimeline
        };
    }, [history]);

    const marketTelemetry = useMemo(() => {
        let big = 0;
        let small = 0;
        let green = 0;
        let red = 0;
        let violet = 0;

        for (const d of recentDraws) {
            if (getSize(d.number) === 'BIG') big++;
            else small++;
            const c = getColor(d.number);
            if (c === 'VIOLET') violet++;
            else if (c === 'RED') red++;
            else green++;
        }

        return { big, small, green, red, violet };
    }, [recentDraws]);

    const filteredHistory = useMemo(() => {
        if (filter === 'WINS') {
            return history.filter(h => h.resultStatus === 'WIN' || h.resultStatus === 'LUCKY_WIN');
        }
        if (filter === 'LOSSES') {
            return history.filter(h => h.resultStatus === 'LOSS');
        }
        if (filter === 'NUM HITS') {
            return history.filter(h => h.resultStatus === 'LUCKY_WIN' || h.numberHit === true);
        }
        if (filter === 'COVER') {
            return history.filter(h => h.isRecovery);
        }
        if (filter === 'SKIPPED') {
            return history.filter(h => h.resultStatus === 'SKIP_DONE');
        }
        return history;
    }, [history, filter]);

    const filterOptions: { key: HistoryFilter; count: number }[] = [
        { key: 'ALL', count: history.length },
        { key: 'WINS', count: metrics.wins },
        { key: 'LOSSES', count: metrics.losses },
        { key: 'NUM HITS', count: metrics.hits },
        { key: 'COVER', count: metrics.covers },
        { key: 'SKIPPED', count: metrics.skipped }
    ];

    return (
        <div className="space-y-4 animate-fadeIn">
            {/* Header Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-indigo-400/20 pb-3">
                <div className="min-w-0">
                    <h2 className="font-display text-lg sm:text-xl font-bold text-white uppercase tracking-wider flex items-center gap-2">
                        <Activity size={18} className="text-teal-300 shrink-0" />
                        <span className="truncate">Signal Ledger &amp; Telemetry</span>
                    </h2>
                    <p className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                        {stats.total} Settled Trades · {stats.accuracy}% Accuracy · {metrics.skipped} Shielded Skips
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onResetSession}
                    className="px-3.5 py-2 min-h-[40px] text-[11px] font-mono font-bold uppercase border border-rose-400/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20 rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                    <Trash2 size={13} />
                    <span>Reset Log</span>
                </button>
            </div>

            {/* 4-KPI Telemetry Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="hg-panel-teal border border-teal-400/30 rounded-2xl p-3 sm:p-3.5">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-teal-200/80">
                        <span>Signal Wins</span>
                        <TrendingUp size={14} className="text-teal-300 shrink-0" />
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                        <span className="font-display text-2xl font-bold text-teal-300 text-glow-teal">
                            {stats.wins}
                        </span>
                        <span className="text-xs font-mono font-bold text-teal-200">
                            {stats.accuracy}%
                        </span>
                    </div>
                </div>

                <div className="hg-panel-coral border border-rose-400/30 rounded-2xl p-3 sm:p-3.5">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-rose-200/80">
                        <span>Losses / Shield</span>
                        <ShieldCheck size={14} className="text-rose-300 shrink-0" />
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                        <span className="font-display text-2xl font-bold text-rose-300 text-glow-coral">
                            {stats.losses}
                        </span>
                        <span className="text-xs font-mono text-slate-300">
                            {metrics.skipped} SKIP
                        </span>
                    </div>
                </div>

                <div className="hg-panel-violet border border-purple-400/30 rounded-2xl p-3 sm:p-3.5">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-purple-200/80">
                        <span>2-Num Sniper</span>
                        <Crosshair size={14} className="text-purple-300 shrink-0" />
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                        <span className="font-display text-2xl font-bold text-purple-300 text-glow-violet">
                            {stats.numberHits}
                        </span>
                        <span className="text-xs font-mono font-bold text-purple-200">
                            {stats.numberHitRate}%
                        </span>
                    </div>
                </div>

                <div className="hg-panel-gold border border-amber-400/30 rounded-2xl p-3 sm:p-3.5">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-amber-200/80">
                        <span>Win Streak</span>
                        <Flame size={14} className="text-amber-300 shrink-0" />
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                        <span className="font-display text-2xl font-bold text-amber-300 text-glow-gold">
                            {metrics.currentStreak}
                        </span>
                        <span className="text-xs font-mono text-amber-200/90">
                            Best {metrics.bestStreak}
                        </span>
                    </div>
                </div>
            </div>

            {/* Recent Form Pulse Matrix */}
            {metrics.recentTimeline.length > 0 && (
                <div className="hg-panel border border-indigo-400/25 rounded-2xl p-3 sm:p-3.5">
                    <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-300">
                            Recent Form Sequence (Last {metrics.recentTimeline.length})
                        </span>
                        <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400">
                            <span className="text-teal-300">Win</span>
                            <span className="text-purple-300">2-Num Hit</span>
                            <span className="text-rose-300">Loss</span>
                            <span className="text-slate-400">Skip</span>
                        </div>
                    </div>
                    <div className="grid grid-cols-10 sm:grid-cols-[repeat(20,minmax(0,1fr))] gap-1.5">
                        {metrics.recentTimeline.map((item) => {
                            const status = item.resultStatus;
                            const blockClass =
                                status === 'LUCKY_WIN'
                                    ? 'bg-purple-400/35 border-purple-300/70 text-purple-100 shadow-glow-violet'
                                    : status === 'WIN'
                                    ? 'bg-teal-400/30 border-teal-300/65 text-teal-100 shadow-glow-teal'
                                    : status === 'LOSS'
                                    ? 'bg-rose-500/30 border-rose-400/65 text-rose-100'
                                    : status === 'PENDING'
                                    ? 'bg-amber-400/25 border-amber-300/60 text-amber-200 animate-pulse'
                                    : 'bg-slate-700/40 border-slate-500/40 text-slate-400';

                            const symbol =
                                status === 'LUCKY_WIN'
                                    ? '★'
                                    : status === 'WIN'
                                    ? 'W'
                                    : status === 'LOSS'
                                    ? 'L'
                                    : status === 'PENDING'
                                    ? '•'
                                    : 'S';

                            return (
                                <div
                                    key={item.period}
                                    title={`#${item.period.slice(-4)} · ${item.prediction} -> ${status}`}
                                    className={`h-7 rounded-lg border flex items-center justify-center font-mono text-[11px] font-bold tabular-nums ${blockClass}`}
                                >
                                    {symbol}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* View Switcher + Filter Controls */}
            <div className="flex flex-col gap-2.5 font-mono">
                <div className="grid grid-cols-2 sm:flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setView('EXECUTION')}
                        className={`px-3.5 py-2.5 min-h-[42px] text-[11px] font-bold uppercase border rounded-xl transition-all whitespace-nowrap flex items-center justify-center gap-2 ${
                            view === 'EXECUTION'
                                ? 'border-purple-400/70 bg-purple-500/20 text-purple-100 shadow-glow-violet'
                                : 'border-white/10 bg-vortex-surface/90 text-slate-400 hover:text-white'
                        }`}
                    >
                        <span>Signal Ledger</span>
                        <span className="tabular-nums text-purple-200/80">({history.length})</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setView('MARKET')}
                        className={`px-3.5 py-2.5 min-h-[42px] text-[11px] font-bold uppercase border rounded-xl transition-all whitespace-nowrap flex items-center justify-center gap-2 ${
                            view === 'MARKET'
                                ? 'border-sky-400/70 bg-sky-500/20 text-sky-100 shadow-glow-sky'
                                : 'border-white/10 bg-vortex-surface/90 text-slate-400 hover:text-white'
                        }`}
                    >
                        <span>Market Draws</span>
                        <span className="tabular-nums text-sky-200/80">({recentDraws.length})</span>
                    </button>
                </div>

                {view === 'EXECUTION' && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                        {filterOptions.map(({ key, count }) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setFilter(key)}
                                className={`px-2.5 py-1.5 min-h-[36px] text-[10px] font-bold uppercase border rounded-xl transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                                    filter === key
                                        ? 'border-amber-400/80 bg-amber-400/20 text-amber-200 shadow-glow-gold'
                                        : 'border-white/10 bg-vortex-surface/80 text-slate-400 hover:text-white'
                                }`}
                            >
                                {key} · {count}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {view === 'EXECUTION' ? (
                <div className="hg-panel border border-indigo-400/30 rounded-2xl overflow-hidden divide-y divide-white/[0.06]">
                    {filteredHistory.length === 0 ? (
                        <div className="p-8 sm:p-10 text-center space-y-2">
                            <ShieldCheck size={28} className="mx-auto text-indigo-300/70" />
                            <div className="text-sm font-display font-bold text-slate-200">
                                {history.length === 0 ? 'Waiting for Live Signal Stream' : 'No Matching Signals'}
                            </div>
                            <div className="text-xs font-mono text-slate-400">
                                {history.length === 0
                                    ? 'Verified predictions and dual-number hits will appear here in real time.'
                                    : 'Try switching the filter above to inspect other rounds.'}
                            </div>
                        </div>
                    ) : (
                        filteredHistory.map((item, idx) => {
                            const dualNums: [number, number] =
                                Array.isArray(item.signalNumbers) && item.signalNumbers.length === 2
                                    ? item.signalNumbers
                                    : [item.predictionNumber, item.predictionNumber];

                            const isWin = item.resultStatus === 'WIN' || item.resultStatus === 'LUCKY_WIN';
                            const isLucky = item.resultStatus === 'LUCKY_WIN';
                            const isLoss = item.resultStatus === 'LOSS';
                            const isSkip = item.resultStatus === 'SKIP_DONE';
                            const isPending = item.resultStatus === 'PENDING';

                            const rowTint = isLucky
                                ? 'bg-purple-500/[0.06] hover:bg-purple-500/[0.11]'
                                : isWin
                                ? 'bg-teal-500/[0.04] hover:bg-teal-500/[0.09]'
                                : isLoss
                                ? 'bg-rose-500/[0.05] hover:bg-rose-500/[0.1]'
                                : 'hover:bg-white/[0.04]';

                            const confClamped = Math.min(99, Math.max(40, item.confidence || 50));
                            const barColor = isLucky
                                ? 'from-purple-400 to-fuchsia-400'
                                : isWin
                                ? 'from-teal-400 to-sky-400'
                                : isLoss
                                ? 'from-rose-400 to-orange-400'
                                : 'from-indigo-400 to-sky-400';

                            return (
                                <div
                                    key={item.period}
                                    className={`px-3 sm:px-4 py-3 sm:py-3.5 transition-colors flex items-center justify-between gap-2.5 sm:gap-4 ${rowTint}`}
                                >
                                    {/* Left: Period + Outcome Icon + Signal + Dual Orbs */}
                                    <div className="flex items-start sm:items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
                                        {/* Outcome Icon Tile */}
                                        <div
                                            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 ${
                                                isLucky
                                                    ? 'bg-purple-500/20 border-purple-400/50 text-purple-300'
                                                    : isWin
                                                    ? 'bg-teal-500/20 border-teal-400/50 text-teal-300'
                                                    : isLoss
                                                    ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                                                    : isPending
                                                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-300 animate-pulse'
                                                    : 'bg-slate-700/35 border-slate-500/40 text-slate-400'
                                            }`}
                                        >
                                            {isLucky ? (
                                                <Sparkles size={17} />
                                            ) : isWin ? (
                                                <CheckCircle2 size={17} />
                                            ) : isLoss ? (
                                                <XCircle size={17} />
                                            ) : isPending ? (
                                                <Clock size={17} />
                                            ) : (
                                                <ShieldCheck size={17} />
                                            )}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            {/* Top Line: Period + Signal + Dual Orbs */}
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="font-mono text-xs sm:text-sm font-bold text-white tabular-nums">
                                                    #{item.period.slice(-4)}
                                                </span>
                                                {idx === 0 && isPending && (
                                                    <span className="text-[10px] font-mono font-bold text-amber-300 uppercase">
                                                        · LIVE
                                                    </span>
                                                )}
                                                <span aria-hidden="true" className="text-slate-600">·</span>
                                                <span
                                                    className={`font-display text-sm sm:text-base font-bold tracking-wide ${getSignalTextClass(
                                                        item.prediction,
                                                        item.isRecovery
                                                    )}`}
                                                >
                                                    {item.prediction}
                                                </span>
                                                {item.isRecovery && !isSkip && (
                                                    <span className="text-[10px] font-mono font-bold text-amber-300 uppercase">
                                                        · COVER
                                                    </span>
                                                )}

                                                {!isSkip && (
                                                    <div className="flex items-center gap-1 ml-0.5">
                                                        <span
                                                            className={`w-6 h-6 rounded-full border flex items-center justify-center font-mono text-xs font-extrabold tabular-nums ${getOrbClass(
                                                                dualNums[0]
                                                            )}`}
                                                        >
                                                            {dualNums[0]}
                                                        </span>
                                                        <span
                                                            className={`w-6 h-6 rounded-full border flex items-center justify-center font-mono text-xs font-extrabold tabular-nums ${getOrbClass(
                                                                dualNums[1]
                                                            )}`}
                                                        >
                                                            {dualNums[1]}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Bottom Line: Time + Strategy + Confidence Meter */}
                                            <div className="mt-1.5 flex items-center gap-2.5 flex-wrap text-[10px] sm:text-[11px] font-mono text-slate-400">
                                                <span className="tabular-nums shrink-0">
                                                    {new Date(item.timestamp).toLocaleTimeString([], {
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}
                                                </span>
                                                {item.strategy && (
                                                    <>
                                                        <span aria-hidden="true" className="text-slate-600">·</span>
                                                        <span className="text-slate-300 truncate max-w-[170px] sm:max-w-[260px]">
                                                            {item.strategy}
                                                        </span>
                                                    </>
                                                )}
                                                {!isSkip && (
                                                    <div className="flex items-center gap-1.5 shrink-0">
                                                        <div className="w-14 h-1.5 rounded-full bg-white/10 overflow-hidden">
                                                            <div
                                                                className={`h-full rounded-full bg-gradient-to-r ${barColor}`}
                                                                style={{ width: `${confClamped}%` }}
                                                            />
                                                        </div>
                                                        <span className="text-slate-200 font-bold tabular-nums">
                                                            {item.confidence}%
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right: Outcome Status + Actual Drawn 3D Orb */}
                                    <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                                        <div className="text-right font-mono">
                                            <div
                                                className={`text-[11px] sm:text-xs font-extrabold uppercase tracking-wider ${
                                                    isLucky
                                                        ? 'text-purple-300 text-glow-violet'
                                                        : isWin
                                                        ? 'text-teal-300 text-glow-teal'
                                                        : isLoss
                                                        ? 'text-rose-300 text-glow-coral'
                                                        : isPending
                                                        ? 'text-amber-300'
                                                        : 'text-slate-400'
                                                }`}
                                            >
                                                {isLucky
                                                    ? '2-NUM HIT'
                                                    : isWin
                                                    ? 'WIN'
                                                    : isLoss
                                                    ? 'LOSS'
                                                    : isPending
                                                    ? 'WAIT'
                                                    : 'SHIELDED'}
                                            </div>
                                            <div className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 tabular-nums">
                                                {isPending ? 'Syncing' : item.actual}
                                            </div>
                                        </div>

                                        {item.number && item.number !== '-' ? (
                                            <div
                                                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full border flex items-center justify-center font-display text-base sm:text-lg font-extrabold tabular-nums ${getOrbClass(
                                                    item.number
                                                )}`}
                                            >
                                                {item.number}
                                            </div>
                                        ) : (
                                            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-amber-400/35 bg-amber-500/10 flex items-center justify-center font-mono text-xs font-bold text-amber-300">
                                                ?
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            ) : (
                <div className="space-y-3">
                    {/* Market Distribution Strip */}
                    {recentDraws.length > 0 && (
                        <div className="hg-panel border border-sky-400/25 rounded-2xl p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                            <div className="flex items-center gap-3">
                                <span className="text-amber-300 font-bold">BIG {marketTelemetry.big}</span>
                                <span className="text-slate-600">·</span>
                                <span className="text-sky-300 font-bold">SMALL {marketTelemetry.small}</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-teal-300 font-bold">GREEN {marketTelemetry.green}</span>
                                <span className="text-slate-600">·</span>
                                <span className="text-rose-300 font-bold">RED {marketTelemetry.red}</span>
                                <span className="text-slate-600">·</span>
                                <span className="text-purple-300 font-bold">VIOLET {marketTelemetry.violet}</span>
                            </div>
                        </div>
                    )}

                    {/* Market Draws Telemetry Grid */}
                    <div className="hg-panel border border-sky-400/30 rounded-2xl overflow-hidden divide-y divide-white/[0.06]">
                        {recentDraws.length === 0 ? (
                            <div className="p-8 text-center text-slate-400 text-xs font-mono">
                                Waiting for live draw stream...
                            </div>
                        ) : (
                            recentDraws.map((draw, idx) => {
                                const size = getSize(draw.number);
                                const color = getColor(draw.number);
                                const colorText =
                                    color === 'VIOLET'
                                        ? 'text-purple-300'
                                        : color === 'RED'
                                        ? 'text-rose-300'
                                        : 'text-teal-300';

                                return (
                                    <div
                                        key={draw.issueNumber}
                                        className={`px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-3 transition-colors ${
                                            idx === 0 ? 'bg-sky-500/[0.08]' : 'hover:bg-white/[0.04]'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div
                                                className={`w-9 h-9 rounded-full border flex items-center justify-center font-display text-base font-extrabold tabular-nums shrink-0 ${getOrbClass(
                                                    draw.number
                                                )}`}
                                            >
                                                {draw.number}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="font-mono text-xs sm:text-sm font-bold text-white tabular-nums flex items-center gap-1.5">
                                                    <span>#{draw.issueNumber.slice(-4)}</span>
                                                    {idx === 0 && (
                                                        <span className="text-[10px] text-sky-300 font-bold uppercase">
                                                            · LATEST
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                                                    Issue {draw.issueNumber}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="text-right font-mono text-xs sm:text-sm whitespace-nowrap shrink-0">
                                            <span
                                                className={
                                                    size === 'BIG'
                                                        ? 'text-amber-300 font-bold'
                                                        : 'text-sky-300 font-bold'
                                                }
                                            >
                                                {size}
                                            </span>
                                            <span className="text-slate-600 mx-1.5">·</span>
                                            <span className={`font-bold ${colorText}`}>{color}</span>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default History;
