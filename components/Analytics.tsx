import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GameStats, HistoryItem, LotteryResult, MarketAnalysis, PredictionResult } from '../types';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    LineChart,
    Line,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
    Legend,
    ReferenceLine,
    Cell
} from 'recharts';
import { Terminal, Cpu, TrendingUp, BarChart3, Flame, Snowflake, Activity } from 'lucide-react';
import { computeNumberMatrix } from '../services/predictionEngine';

interface AnalyticsProps {
    analysis: MarketAnalysis;
    history: HistoryItem[];
    recentDraws: LotteryResult[];
    prediction: PredictionResult;
    stats: GameStats;
}

interface PerformancePoint {
    index: number;
    period: string;
    fullPeriod: string;
    wins: number;
    losses: number;
    numberHits: number;
    winRate: number;
    outcomeLabel: string;
    prediction: string;
    actual: string;
    isHit: boolean;
    isWin: boolean;
}

const Analytics: React.FC<AnalyticsProps> = ({ analysis, history, recentDraws, prediction, stats }) => {
    const logsEndRef = useRef<HTMLDivElement>(null);
    const [chartMode, setChartMode] = useState<'distribution' | 'numberHits'>('distribution');
    const [heatmapOrder, setHeatmapOrder] = useState<'numeric' | 'ranked'>('numeric');

    const trendData = [
        { name: 'BIG', value: analysis.bigCount },
        { name: 'SMALL', value: analysis.smallCount }
    ];

    const heatmapData = useMemo(() => {
        let baseScores = prediction.allNumberScores;

        if (recentDraws.length === 0) {
            const settledFromHistory: LotteryResult[] = history
                .filter(h => h.number !== '-' && !isNaN(parseInt(h.number, 10)))
                .map(h => ({
                    issueNumber: h.period,
                    number: h.number,
                    colour: h.predictionColor,
                    premium: ''
                }));
            if (settledFromHistory.length > 0) {
                baseScores = computeNumberMatrix(settledFromHistory);
            }
        }

        const trackedHits: Record<number, number> = {};
        history.forEach(h => {
            const n = parseInt(h.number, 10);
            if (!isNaN(n) && (h.resultStatus === 'WIN' || h.resultStatus === 'LUCKY_WIN')) {
                trackedHits[n] = (trackedHits[n] || 0) + 1;
            }
        });

        const enriched = baseScores.map(item => {
            let heatTier: 'HOT' | 'WARM' | 'COOL' | 'COLD' = 'COOL';
            if (item.score >= 75) heatTier = 'HOT';
            else if (item.score >= 60) heatTier = 'WARM';
            else if (item.score >= 45) heatTier = 'COOL';
            else heatTier = 'COLD';

            return {
                ...item,
                heatTier,
                trackedHits: trackedHits[item.num] || 0
            };
        });

        const sortedByHeat = [...enriched].sort((a, b) => b.score - a.score);
        const hottest = sortedByHeat[0];
        const coldest = sortedByHeat[sortedByHeat.length - 1];

        return {
            items: heatmapOrder === 'ranked' ? sortedByHeat : enriched,
            hottest,
            coldest,
            hasLiveHistory: recentDraws.length > 0 || history.some(h => h.number !== '-')
        };
    }, [prediction.allNumberScores, recentDraws, history, heatmapOrder]);

    const digitChartData = useMemo(() => {
        return prediction.allNumberScores.map(item => ({
            digit: item.num.toString(),
            score: item.score,
            gap: item.gap,
            freq: item.freq,
            color: item.color,
            isTop: Boolean(item.isTop)
        }));
    }, [prediction.allNumberScores]);

    const performanceData = useMemo<PerformancePoint[]>(() => {
        const completed = history
            .filter(
                (item) =>
                    item.resultStatus === 'WIN' ||
                    item.resultStatus === 'LUCKY_WIN' ||
                    item.resultStatus === 'LOSS'
            )
            .slice(0, 50)
            .reverse();

        let cumulativeWins = 0;
        let cumulativeLosses = 0;
        let cumulativeHits = 0;

        return completed.map((item, idx) => {
            const isWin = item.resultStatus === 'WIN' || item.resultStatus === 'LUCKY_WIN';
            const isHit = item.resultStatus === 'LUCKY_WIN' || Boolean(item.numberHit);

            if (isWin) cumulativeWins += 1;
            else cumulativeLosses += 1;
            if (isHit) cumulativeHits += 1;

            const totalSoFar = cumulativeWins + cumulativeLosses;
            const winRate = totalSoFar > 0 ? Math.round((cumulativeWins / totalSoFar) * 100) : 0;

            return {
                index: idx + 1,
                period: item.period.slice(-4),
                fullPeriod: item.period,
                wins: cumulativeWins,
                losses: cumulativeLosses,
                numberHits: cumulativeHits,
                winRate,
                isHit,
                isWin,
                outcomeLabel: isHit ? '2-NUM HIT' : isWin ? 'SIGNAL WIN' : 'SIGNAL LOSS',
                prediction: item.prediction,
                actual: item.actual !== '-' ? `${item.actual} (${item.number})` : '-'
            };
        });
    }, [history]);

    const performanceSummary = useMemo(() => {
        if (performanceData.length === 0) {
            return { wins: 0, losses: 0, numberHits: 0, total: 0, winRate: 0, peakRate: 0, avgRate: 0 };
        }
        const latest = performanceData[performanceData.length - 1];
        const peakRate = Math.max(...performanceData.map(p => p.winRate));
        const avgRate = Math.round(
            performanceData.reduce((acc, p) => acc + p.winRate, 0) / performanceData.length
        );
        return {
            wins: latest.wins,
            losses: latest.losses,
            numberHits: latest.numberHits,
            total: performanceData.length,
            winRate: latest.winRate,
            peakRate,
            avgRate
        };
    }, [performanceData]);

    const consistencyLabel =
        performanceSummary.total < 3
            ? 'CALIBRATING'
            : performanceSummary.winRate >= 65
            ? 'HIGH CONSISTENCY'
            : performanceSummary.winRate >= 50
            ? 'STABLE'
            : 'RECOVERING';

    useEffect(() => {
        if (logsEndRef.current) {
            logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [analysis.reasoningLogs]);

    return (
        <div className="space-y-4 sm:space-y-5 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-indigo-400/25 pb-2.5">
                <h2 className="font-display text-lg font-bold text-white uppercase tracking-wider">
                    Live Market Analytics
                </h2>
                <span className="text-[11px] font-mono text-sky-300 tabular-nums">
                    {recentDraws.length > 0 ? `${recentDraws.length} Recent Draws` : 'Syncing Stream'} · Rate {stats.accuracy}
                </span>
            </div>

            {/* Real-Time Win-Rate Progression Line Chart */}
            <section
                aria-label="Real-time win-rate progression over last 50 games"
                className="hg-panel-gold border border-amber-400/40 p-4 rounded-2xl"
            >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 border-b border-white/10 pb-2.5">
                    <div className="flex items-center gap-2">
                        <Activity size={16} className="text-amber-300 shrink-0" />
                        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white">
                            Win-Rate Progression (Last 50 Games)
                        </h3>
                    </div>
                    <span
                        className={`text-[11px] font-mono font-bold tabular-nums ${
                            performanceSummary.winRate >= 60
                                ? 'text-teal-300'
                                : performanceSummary.winRate >= 50
                                ? 'text-amber-300'
                                : 'text-rose-300'
                        }`}
                    >
                        {consistencyLabel} · {performanceSummary.winRate}%
                    </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4 font-mono">
                    <div className="bg-[#050916]/85 border border-white/10 rounded-xl p-2.5 text-center">
                        <div className="text-[10px] text-slate-400 uppercase">Window</div>
                        <div className="text-sm font-bold text-white tabular-nums mt-0.5">{performanceSummary.total}/50</div>
                    </div>
                    <div className="bg-[#050916]/85 border border-amber-400/40 rounded-xl p-2.5 text-center">
                        <div className="text-[10px] text-slate-400 uppercase">Current Acc</div>
                        <div className="text-sm font-bold text-amber-300 tabular-nums mt-0.5">{performanceSummary.winRate}%</div>
                    </div>
                    <div className="bg-[#050916]/85 border border-teal-400/40 rounded-xl p-2.5 text-center">
                        <div className="text-[10px] text-slate-400 uppercase">Peak Rate</div>
                        <div className="text-sm font-bold text-teal-300 tabular-nums mt-0.5">{performanceSummary.peakRate}%</div>
                    </div>
                    <div className="bg-[#050916]/85 border border-sky-400/40 rounded-xl p-2.5 text-center">
                        <div className="text-[10px] text-slate-400 uppercase">Avg Curve</div>
                        <div className="text-sm font-bold text-sky-300 tabular-nums mt-0.5">{performanceSummary.avgRate}%</div>
                    </div>
                </div>

                <div className="h-52 sm:h-56 w-full">
                    {performanceData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={performanceData} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
                                <CartesianGrid stroke="#fbbf24" strokeOpacity={0.14} strokeDasharray="3 3" />
                                <XAxis
                                    dataKey="period"
                                    stroke="#94a3b8"
                                    fontSize={10}
                                    tickLine={false}
                                    axisLine={{ stroke: '#334155' }}
                                />
                                <YAxis
                                    stroke="#94a3b8"
                                    fontSize={10}
                                    tickLine={false}
                                    axisLine={{ stroke: '#334155' }}
                                    domain={[0, 100]}
                                    unit="%"
                                />
                                <ReferenceLine y={50} stroke="#38bdf8" strokeDasharray="4 4" strokeOpacity={0.6} />
                                <ReferenceLine y={65} stroke="#2dd4bf" strokeDasharray="3 3" strokeOpacity={0.5} />
                                <Tooltip
                                    content={({ active, payload }) => {
                                        if (!active || !payload || payload.length === 0) return null;
                                        const point = payload[0].payload as PerformancePoint;
                                        return (
                                            <div className="bg-[#050916]/95 border border-amber-400/55 p-2.5 text-[11px] font-mono shadow-glow-gold space-y-1 rounded-xl">
                                                <div className="text-amber-300 font-bold border-b border-white/10 pb-1">
                                                    GAME #{point.index} · PERIOD {point.period}
                                                </div>
                                                <div className="flex justify-between gap-4">
                                                    <span className="text-slate-400">ACCURACY:</span>
                                                    <span className="text-amber-300 font-bold">{point.winRate}%</span>
                                                </div>
                                                <div className="flex justify-between gap-4">
                                                    <span className="text-slate-400">SIGNAL:</span>
                                                    <span className="text-white font-bold">{point.prediction}</span>
                                                </div>
                                                <div className="flex justify-between gap-4">
                                                    <span className="text-slate-400">OUTCOME:</span>
                                                    <span className={point.isWin ? 'text-teal-300 font-bold' : 'text-rose-400 font-bold'}>
                                                        {point.outcomeLabel} ({point.actual})
                                                    </span>
                                                </div>
                                                <div className="border-t border-white/10 pt-1 flex justify-between gap-3 tabular-nums">
                                                    <span className="text-teal-300">W:{point.wins}</span>
                                                    <span className="text-rose-400">L:{point.losses}</span>
                                                    <span className="text-purple-300">HIT:{point.numberHits}</span>
                                                </div>
                                            </div>
                                        );
                                    }}
                                />
                                <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '6px' }} />
                                <Line
                                    type="monotone"
                                    dataKey="winRate"
                                    name="Cumulative Accuracy %"
                                    stroke="#fbbf24"
                                    strokeWidth={2.75}
                                    dot={{ r: 3, fill: '#fbbf24', strokeWidth: 0 }}
                                    activeDot={{ r: 5, fill: '#040712', stroke: '#fbbf24', strokeWidth: 2 }}
                                    isAnimationActive={false}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-full w-full flex flex-col items-center justify-center border border-dashed border-amber-400/25 rounded-xl bg-[#050916]/80 text-center px-4">
                            <Activity size={26} className="text-amber-300/60 mb-2" />
                            <div className="text-xs font-mono font-bold text-amber-300 tracking-wider uppercase">
                                Win-Rate Progression Ready [0 / 50]
                            </div>
                            <div className="text-[11px] text-slate-300 mt-1">
                                Cumulative accuracy % plots in real time as each signal settles.
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {/* Vortex Performance: Signal Wins, Signal Losses & Number Hits */}
            <section className="hg-panel-teal border border-teal-400/35 p-4 rounded-2xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3 border-b border-white/10 pb-2.5">
                    <div className="flex items-center gap-2">
                        <TrendingUp size={16} className="text-teal-300 shrink-0" />
                        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white">
                            Win / Loss &amp; Number Hit Distribution
                        </h3>
                    </div>
                    <div className="grid grid-cols-2 sm:flex items-center gap-1.5 font-mono">
                        <button
                            type="button"
                            onClick={() => setChartMode('distribution')}
                            className={`px-3 py-1.5 min-h-[38px] text-[10px] font-bold uppercase border rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                                chartMode === 'distribution'
                                    ? 'border-teal-400 bg-teal-400/20 text-teal-100'
                                    : 'border-white/10 text-slate-400 hover:text-white'
                            }`}
                        >
                            W/L Curve
                        </button>
                        <button
                            type="button"
                            onClick={() => setChartMode('numberHits')}
                            className={`px-3 py-1.5 min-h-[38px] text-[10px] font-bold uppercase border rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                                chartMode === 'numberHits'
                                    ? 'border-purple-400 bg-purple-400/20 text-purple-100'
                                    : 'border-white/10 text-slate-400 hover:text-white'
                            }`}
                        >
                            Number Hits
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4 font-mono">
                    <div className="bg-[#050916]/85 border border-white/10 rounded-xl p-2.5 text-center">
                        <div className="text-[10px] text-slate-400 uppercase">Tracked</div>
                        <div className="text-sm font-bold text-white tabular-nums mt-0.5">{performanceSummary.total}/50</div>
                    </div>
                    <div className="bg-[#050916]/85 border border-teal-400/40 rounded-xl p-2.5 text-center">
                        <div className="text-[10px] text-slate-400 uppercase">Signal Win</div>
                        <div className="text-sm font-bold text-teal-300 tabular-nums mt-0.5">{performanceSummary.wins}</div>
                    </div>
                    <div className="bg-[#050916]/85 border border-rose-400/40 rounded-xl p-2.5 text-center">
                        <div className="text-[10px] text-slate-400 uppercase">Signal Loss</div>
                        <div className="text-sm font-bold text-rose-300 tabular-nums mt-0.5">{performanceSummary.losses}</div>
                    </div>
                    <div className="bg-[#050916]/85 border border-purple-400/40 rounded-xl p-2.5 text-center">
                        <div className="text-[10px] text-slate-400 uppercase">Number Hit</div>
                        <div className="text-sm font-bold text-purple-300 tabular-nums mt-0.5">{performanceSummary.numberHits}</div>
                    </div>
                </div>

                <div className="h-52 w-full">
                    {performanceData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={performanceData} margin={{ top: 8, right: 10, left: -14, bottom: 0 }}>
                                <CartesianGrid stroke="#818cf8" strokeOpacity={0.14} strokeDasharray="3 3" />
                                <XAxis
                                    dataKey="period"
                                    stroke="#94a3b8"
                                    fontSize={10}
                                    tickLine={false}
                                    axisLine={{ stroke: '#334155' }}
                                />
                                <YAxis
                                    stroke="#94a3b8"
                                    fontSize={10}
                                    tickLine={false}
                                    axisLine={{ stroke: '#334155' }}
                                    allowDecimals={false}
                                />
                                <Tooltip
                                    content={({ active, payload }) => {
                                        if (!active || !payload || payload.length === 0) return null;
                                        const point = payload[0].payload as PerformancePoint;
                                        return (
                                            <div className="bg-[#050916]/95 border border-teal-400/55 p-2.5 text-[11px] font-mono shadow-glow-teal space-y-1 rounded-xl">
                                                <div className="text-amber-300 font-bold border-b border-white/10 pb-1">
                                                    ROUND #{point.index} · PERIOD {point.period}
                                                </div>
                                                <div className="flex justify-between gap-4">
                                                    <span className="text-slate-400">SIGNAL:</span>
                                                    <span className="text-white font-bold">{point.prediction}</span>
                                                </div>
                                                <div className="flex justify-between gap-4">
                                                    <span className="text-slate-400">ACTUAL:</span>
                                                    <span className="text-sky-300">{point.actual}</span>
                                                </div>
                                                <div className="flex justify-between gap-4">
                                                    <span className="text-slate-400">OUTCOME:</span>
                                                    <span
                                                        className={
                                                            point.isHit
                                                                ? 'text-purple-300 font-bold'
                                                                : point.isWin
                                                                ? 'text-teal-300 font-bold'
                                                                : 'text-rose-400 font-bold'
                                                        }
                                                    >
                                                        {point.outcomeLabel}
                                                    </span>
                                                </div>
                                                <div className="border-t border-white/10 pt-1 flex justify-between gap-3 tabular-nums">
                                                    <span className="text-teal-300">W:{point.wins}</span>
                                                    <span className="text-rose-400">L:{point.losses}</span>
                                                    <span className="text-purple-300">HIT:{point.numberHits}</span>
                                                </div>
                                            </div>
                                        );
                                    }}
                                />
                                <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '6px' }} />
                                {chartMode === 'distribution' ? (
                                    <>
                                        <Line
                                            type="monotone"
                                            dataKey="wins"
                                            name="Signal Wins"
                                            stroke="#2dd4bf"
                                            strokeWidth={2.5}
                                            dot={{ r: 3, fill: '#2dd4bf', strokeWidth: 0 }}
                                            activeDot={{ r: 5, fill: '#040712', stroke: '#2dd4bf', strokeWidth: 2 }}
                                            isAnimationActive={false}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="losses"
                                            name="Signal Losses"
                                            stroke="#fb7185"
                                            strokeWidth={2.5}
                                            dot={{ r: 3, fill: '#fb7185', strokeWidth: 0 }}
                                            activeDot={{ r: 5, fill: '#040712', stroke: '#fb7185', strokeWidth: 2 }}
                                            isAnimationActive={false}
                                        />
                                    </>
                                ) : (
                                    <Line
                                        type="monotone"
                                        dataKey="numberHits"
                                        name="Cumulative Number Hits"
                                        stroke="#c084fc"
                                        strokeWidth={2.5}
                                        dot={{ r: 3, fill: '#c084fc', strokeWidth: 0 }}
                                        activeDot={{ r: 5, fill: '#040712', stroke: '#c084fc', strokeWidth: 2 }}
                                        isAnimationActive={false}
                                    />
                                )}
                            </LineChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-full w-full flex flex-col items-center justify-center border border-dashed border-indigo-400/25 rounded-xl bg-[#050916]/80 text-center px-4">
                            <TrendingUp size={26} className="text-teal-300/60 mb-2" />
                            <div className="text-xs font-mono font-bold text-amber-300 tracking-wider uppercase">
                                Awaiting Completed Rounds [0 / 50]
                            </div>
                            <div className="text-[11px] text-slate-300 mt-1">
                                Signal Win, Signal Loss, and Number Hit curves plot automatically as rounds settle.
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {/* AI Reasoning Logs */}
            <section className="hg-panel border border-indigo-400/35 rounded-2xl overflow-hidden">
                <div className="bg-[#070b18]/90 px-4 py-3 flex items-center gap-2 border-b border-white/10">
                    <Terminal size={15} className="text-amber-300 shrink-0" />
                    <span className="font-display text-xs font-bold text-amber-300 uppercase tracking-wider">
                        Neural Signal Logs (Bangla Engine)
                    </span>
                    <Cpu size={15} className="text-teal-300 ml-auto shrink-0" />
                </div>
                <div className="p-3.5 h-52 overflow-y-auto font-mono text-xs divide-y divide-white/5 bg-[#050916]/85">
                    {analysis.reasoningLogs && analysis.reasoningLogs.length > 0 ? (
                        analysis.reasoningLogs.map((log, idx) => (
                            <div key={idx} className="py-2 animate-fadeIn leading-relaxed">
                                <span className="text-slate-500 tabular-nums mr-2">
                                    {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                </span>
                                <span className="text-teal-200">{log}</span>
                            </div>
                        ))
                    ) : (
                        <div className="text-slate-500 italic py-4">System initializing neural matrix...</div>
                    )}
                    <div ref={logsEndRef} />
                </div>
            </section>

            {/* 0-9 WINNING PROBABILITY HEATMAP */}
            <section
                aria-label="0 to 9 winning probability heatmap"
                className="hg-panel-gold border border-amber-400/35 p-4 rounded-2xl"
            >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3 border-b border-white/10 pb-2.5">
                    <div className="flex items-center gap-2">
                        <Flame size={16} className="text-rose-400 shrink-0" />
                        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white">
                            0–9 Winning Probability Heatmap
                        </h3>
                    </div>

                    <div className="grid grid-cols-2 sm:flex items-center gap-1.5 font-mono">
                        <button
                            type="button"
                            onClick={() => setHeatmapOrder('numeric')}
                            className={`px-3 py-1.5 min-h-[38px] text-[10px] font-bold uppercase border rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                                heatmapOrder === 'numeric'
                                    ? 'border-sky-400 bg-sky-400/20 text-sky-100'
                                    : 'border-white/10 text-slate-400 hover:text-white'
                            }`}
                        >
                            0–9 Grid
                        </button>
                        <button
                            type="button"
                            onClick={() => setHeatmapOrder('ranked')}
                            className={`px-3 py-1.5 min-h-[38px] text-[10px] font-bold uppercase border rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                                heatmapOrder === 'ranked'
                                    ? 'border-rose-400 bg-rose-400/20 text-rose-100'
                                    : 'border-white/10 text-slate-400 hover:text-white'
                            }`}
                        >
                            Hot → Cold
                        </button>
                    </div>
                </div>

                {/* Hottest / Coldest Summary + Thermal Legend */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] font-mono mb-3.5">
                    <div className="flex items-center gap-3 tabular-nums flex-wrap">
                        <span className="flex items-center gap-1 text-rose-300 font-bold">
                            <Flame size={12} className="text-rose-400" />
                            <span>Hot: #{heatmapData.hottest.num} ({heatmapData.hottest.score}%)</span>
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="flex items-center gap-1 text-sky-300 font-bold">
                            <Snowflake size={12} className="text-sky-400" />
                            <span>Cold: #{heatmapData.coldest.num} ({heatmapData.coldest.score}%)</span>
                        </span>
                    </div>

                    <div className="flex items-center gap-2.5 text-[10px] text-slate-300 flex-wrap">
                        <span className="flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500/80 inline-block" /> Hot
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400/75 inline-block" /> Warm
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-sm bg-sky-400/65 inline-block" /> Cool
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-sm bg-slate-600/80 inline-block" /> Cold
                        </span>
                    </div>
                </div>

                {/* 5x2 Color-Coded Probability Heatmap Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono">
                    {heatmapData.items.map((cell) => {
                        const heatStyle =
                            cell.heatTier === 'HOT'
                                ? 'hg-panel-coral border-rose-400/75'
                                : cell.heatTier === 'WARM'
                                ? 'hg-panel-gold border-amber-400/55'
                                : cell.heatTier === 'COOL'
                                ? 'hg-panel-teal border-sky-400/40'
                                : 'bg-gradient-to-br from-slate-800/80 to-indigo-950/75 border-indigo-400/25 opacity-90';

                        const labelColor =
                            cell.heatTier === 'HOT'
                                ? 'text-rose-300'
                                : cell.heatTier === 'WARM'
                                ? 'text-amber-300'
                                : cell.heatTier === 'COOL'
                                ? 'text-sky-300'
                                : 'text-slate-400';

                        const digitColor =
                            cell.color === 'VIOLET'
                                ? 'text-purple-200'
                                : cell.color === 'RED'
                                ? 'text-rose-200'
                                : 'text-teal-200';

                        const barColor =
                            cell.heatTier === 'HOT'
                                ? 'bg-gradient-to-r from-rose-400 via-orange-400 to-amber-300'
                                : cell.heatTier === 'WARM'
                                ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                                : cell.heatTier === 'COOL'
                                ? 'bg-gradient-to-r from-sky-400 to-cyan-300'
                                : 'bg-slate-500';

                        return (
                            <div
                                key={cell.num}
                                title={`Digit ${cell.num} · Probability ${cell.score}% · ${cell.heatTier} · Gap ${cell.gap} · Freq ${cell.freq}`}
                                className={`rounded-xl border p-3 transition-transform duration-150 hover:-translate-y-0.5 ${heatStyle}`}
                            >
                                <div className="flex items-center justify-between text-[10px] font-bold uppercase mb-1">
                                    <span className={`flex items-center gap-1 ${labelColor}`}>
                                        {cell.heatTier === 'HOT' && <Flame size={10} />}
                                        {cell.heatTier === 'COLD' && <Snowflake size={10} />}
                                        <span>{cell.heatTier}</span>
                                    </span>
                                    <span className="text-slate-300 tabular-nums">{cell.color.slice(0, 1)}</span>
                                </div>

                                <div className="flex items-baseline justify-between my-1">
                                    <span className={`text-2xl font-extrabold tabular-nums ${digitColor}`}>
                                        {cell.num}
                                    </span>
                                    <span className="text-base font-extrabold text-white tabular-nums">
                                        {cell.score}%
                                    </span>
                                </div>

                                <div className="h-1.5 w-full bg-black/45 rounded-full overflow-hidden mb-1.5">
                                    <div
                                        className={`h-full transition-all duration-500 ${barColor}`}
                                        style={{ width: `${cell.score}%` }}
                                    />
                                </div>

                                <div className="flex items-center justify-between text-[10px] text-slate-300 tabular-nums">
                                    <span>Gap {cell.gap}</span>
                                    <span>Freq {cell.freq}</span>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {!heatmapData.hasLiveHistory && (
                    <div className="text-[11px] font-mono text-slate-400 mt-3 text-center">
                        Calibrating against baseline distribution until live draw history arrives.
                    </div>
                )}
            </section>

            {/* 2-Column Chart Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <section className="hg-panel-violet border border-purple-400/35 p-4 rounded-2xl">
                    <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-2.5">
                        <div className="flex items-center gap-2">
                            <BarChart3 size={16} className="text-purple-300 shrink-0" />
                            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white">
                                0–9 Pro Number Index
                            </h3>
                        </div>
                        <span className="text-[11px] font-mono text-purple-300">Markov + Gap</span>
                    </div>

                    <div className="h-44 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={digitChartData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                                <CartesianGrid stroke="#c084fc" strokeOpacity={0.14} strokeDasharray="3 3" />
                                <XAxis dataKey="digit" stroke="#cbd5e1" fontSize={11} tickLine={false} axisLine={false} />
                                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} domain={[0, 100]} />
                                <Tooltip
                                    cursor={{ fill: 'rgba(192, 132, 252, 0.12)' }}
                                    contentStyle={{
                                        backgroundColor: '#050916',
                                        border: '1px solid rgba(192,132,252,0.55)',
                                        color: '#f8fafc',
                                        fontSize: '11px',
                                        borderRadius: '10px'
                                    }}
                                    formatter={(value: number, _name, props) => [
                                        `${value}% (Gap: ${props.payload.gap} · Freq: ${props.payload.freq})`,
                                        `Digit ${props.payload.digit}`
                                    ]}
                                />
                                <Bar dataKey="score" radius={[6, 6, 0, 0]}>
                                    {digitChartData.map((entry) => {
                                        const barColor =
                                            entry.color === 'VIOLET'
                                                ? '#c084fc'
                                                : entry.color === 'RED'
                                                ? '#fb7185'
                                                : '#2dd4bf';
                                        return (
                                            <Cell
                                                key={`digit-${entry.digit}`}
                                                fill={barColor}
                                                fillOpacity={entry.isTop ? 1 : 0.45}
                                            />
                                        );
                                    })}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </section>

                <section className="hg-panel-gold border border-amber-400/35 p-4 rounded-2xl flex flex-col justify-between">
                    <div>
                        <div className="flex justify-between items-center mb-3 border-b border-white/10 pb-2.5">
                            <span className="font-display text-xs font-bold text-white uppercase tracking-wider">
                                Size Distribution (50 Rounds)
                            </span>
                            <span
                                className={`text-xs font-mono font-bold ${
                                    analysis.trend === 'UPTREND'
                                        ? 'text-teal-300'
                                        : analysis.trend === 'DOWNTREND'
                                        ? 'text-rose-300'
                                        : 'text-amber-300'
                                }`}
                            >
                                {analysis.trend}
                            </span>
                        </div>

                        <div className="h-32 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={trendData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                                    <XAxis dataKey="name" stroke="#cbd5e1" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                                    <Tooltip
                                        cursor={{ fill: 'rgba(251, 191, 36, 0.08)' }}
                                        contentStyle={{ backgroundColor: '#050916', border: '1px solid #fbbf24', color: '#fbbf24', borderRadius: '10px' }}
                                    />
                                    <Bar dataKey="value" barSize={48} radius={[6, 6, 0, 0]}>
                                        {trendData.map((_entry, index) => (
                                            <Cell key={`cell-${index}`} fill={index === 0 ? '#fbbf24' : '#38bdf8'} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-white/10">
                        <div className="text-center">
                            <div className="text-slate-400 text-[10px] font-mono uppercase">Temperature</div>
                            <div className={`font-display text-base font-bold ${analysis.temperature === 'HOT' ? 'text-rose-300' : 'text-sky-300'}`}>
                                {analysis.temperature}
                            </div>
                        </div>
                        <div className="text-center">
                            <div className="text-slate-400 text-[10px] font-mono uppercase">Stability</div>
                            <div className={`font-display text-base font-bold ${analysis.isUnstable ? 'text-rose-300' : 'text-teal-300'}`}>
                                {analysis.isUnstable ? 'VOLATILE' : 'STABLE'}
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default Analytics;