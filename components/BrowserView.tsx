import React, { useEffect, useState } from 'react';
import { PredictionResult } from '../types';
import {
    Globe,
    Play,
    RotateCcw,
    Save,
    Trash2,
    Check,
    ExternalLink,
    Copy,
    Zap,
    Clock,
    Maximize2,
    Minimize2,
    Bookmark
} from 'lucide-react';

interface BrowserViewProps {
    nextPeriod: string;
    prediction: PredictionResult;
    isRecovery: boolean;
}

const BrowserView: React.FC<BrowserViewProps> = ({ nextPeriod, prediction, isRecovery }) => {
    const [browserUrl, setBrowserUrl] = useState<string>('');
    const [activeUrl, setActiveUrl] = useState<string>('');
    const [bookmarks, setBookmarks] = useState<string[]>(['', '', '', '', '']);
    const [saveStatus, setSaveStatus] = useState<number | null>(null);
    const [copied, setCopied] = useState<boolean>(false);
    const [timeLeft, setTimeLeft] = useState<number>(0);
    const [isExpanded, setIsExpanded] = useState<boolean>(false);
    const [showBookmarks, setShowBookmarks] = useState<boolean>(true);

    useEffect(() => {
        const savedBookmarks = localStorage.getItem('vortex_bookmarks');
        if (savedBookmarks) {
            try {
                setBookmarks(JSON.parse(savedBookmarks));
            } catch {
                // Ignore malformed JSON
            }
        }
    }, []);

    useEffect(() => {
        const updateClock = () => {
            const remaining = 60 - new Date().getSeconds();
            setTimeLeft(remaining === 60 ? 0 : remaining);
        };
        updateClock();
        const timer = setInterval(updateClock, 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!isExpanded) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsExpanded(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [isExpanded]);

    const isLocked = timeLeft <= 5;
    const [sigNum1, sigNum2] = prediction.signalNumbers;

    const saveBookmark = (index: number) => {
        if (!browserUrl) return;
        const normalized = browserUrl.startsWith('http') ? browserUrl : `https://${browserUrl}`;
        const newBookmarks = [...bookmarks];
        newBookmarks[index] = normalized;
        setBookmarks(newBookmarks);
        localStorage.setItem('vortex_bookmarks', JSON.stringify(newBookmarks));
        setSaveStatus(index);
        setTimeout(() => setSaveStatus(null), 2000);
    };

    const deleteBookmark = (index: number) => {
        const newBookmarks = [...bookmarks];
        newBookmarks[index] = '';
        setBookmarks(newBookmarks);
        localStorage.setItem('vortex_bookmarks', JSON.stringify(newBookmarks));
    };

    const loadBookmark = (url: string) => {
        if (url) {
            setBrowserUrl(url);
            setActiveUrl(url);
        }
    };

    const handleNavigate = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (!browserUrl.trim()) return;
        const target = browserUrl.startsWith('http') ? browserUrl.trim() : `https://${browserUrl.trim()}`;
        setBrowserUrl(target);
        setActiveUrl(target);
    };

    const periodShort3 = nextPeriod === 'Loading...' ? '---' : nextPeriod.slice(-3);
    const compactSignal = `⚡ ${periodShort3}/${prediction.type}/${sigNum1}-${sigNum2} 🎯`;

    const handleCopySignal = () => {
        if (isLocked) return;
        navigator.clipboard.writeText(compactSignal).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        });
    };

    const signalColor =
        prediction.type === 'BIG'
            ? 'text-amber-300'
            : prediction.type === 'SMALL'
            ? 'text-sky-300'
            : prediction.type === 'RED'
            ? 'text-rose-300'
            : prediction.type === 'GREEN'
            ? 'text-teal-300'
            : 'text-slate-300';

    return (
        <div
            className={
                isExpanded
                    ? 'fixed inset-0 z-[75] bg-[#040712] flex flex-col p-2.5 sm:p-4 pt-[calc(0.65rem+env(safe-area-inset-top))] pb-[calc(0.65rem+env(safe-area-inset-bottom))] gap-2.5 animate-fadeIn'
                    : 'space-y-3.5 animate-fadeIn'
            }
        >
            {/* Live Signal HUD Display above Browser */}
            <section
                aria-label="Live Signal Display"
                className={`rounded-2xl border px-3.5 py-2.5 sm:px-4 sm:py-3 shrink-0 ${
                    isRecovery ? 'hg-panel-gold border-amber-400/55' : 'hg-panel-teal border-teal-400/40'
                }`}
            >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center justify-between sm:justify-start gap-2.5 flex-wrap">
                        <div className="flex items-center gap-2">
                            <Zap size={14} className={isRecovery ? 'text-amber-300' : 'text-teal-300'} />
                            <span className="font-mono font-bold text-xs text-slate-200 tabular-nums">
                                #{periodShort3}
                            </span>
                            <span className={`font-display text-lg font-bold tracking-wider ${isLocked ? 'text-rose-300 animate-pulse' : signalColor}`}>
                                {isLocked ? 'LOCKED' : prediction.type}
                            </span>
                        </div>

                        <div className="text-xs font-mono text-slate-200 tabular-nums flex items-center gap-2">
                            <strong className="text-teal-200">{compactSignal}</strong>
                            <span aria-hidden="true" className="text-slate-500">·</span>
                            <strong className="text-white">{prediction.confidence}%</strong>
                        </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 pt-1.5 sm:pt-0 border-t border-white/10 sm:border-t-0">
                        <span
                            className={`text-xs font-mono font-bold tabular-nums flex items-center gap-1.5 ${
                                isLocked ? 'text-rose-300' : 'text-amber-300'
                            }`}
                        >
                            <Clock size={13} />
                            {`00:${timeLeft < 10 ? '0' : ''}${timeLeft}`}
                        </span>

                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={handleCopySignal}
                                disabled={isLocked}
                                className="px-3 py-1.5 min-h-[38px] text-[11px] font-mono font-bold uppercase rounded-xl border border-teal-400/50 bg-teal-400/15 text-teal-100 hover:bg-teal-400/25 disabled:opacity-40 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                            >
                                {copied ? <Check size={12} /> : <Copy size={12} />}
                                <span>{copied ? 'Copied' : 'Copy'}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsExpanded((prev) => !prev)}
                                className="px-3 py-1.5 min-h-[38px] text-[11px] font-mono font-bold uppercase rounded-xl border border-sky-400/50 bg-sky-500/15 text-sky-100 hover:bg-sky-500/25 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                            >
                                {isExpanded ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
                                <span>{isExpanded ? 'Exit Full' : 'Big View'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Enlarged Browser Terminal */}
            <section
                className={`hg-panel border border-indigo-400/35 p-3 sm:p-4 rounded-2xl flex flex-col ${
                    isExpanded ? 'flex-1 min-h-0' : ''
                }`}
            >
                <div className="flex items-center justify-between gap-2 mb-2.5 shrink-0">
                    <h2 className="font-display text-sm font-bold uppercase tracking-wider text-sky-300 flex items-center gap-2">
                        <Globe size={16} />
                        <span>Vortex Live Browser</span>
                    </h2>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setShowBookmarks((prev) => !prev)}
                            className="px-2.5 py-1.5 min-h-[34px] text-[10px] font-mono font-bold uppercase rounded-lg border border-indigo-400/35 bg-white/[0.04] text-slate-200 hover:text-teal-200 flex items-center gap-1 whitespace-nowrap"
                        >
                            <Bookmark size={11} />
                            <span>{showBookmarks ? 'Hide Slots' : 'Bookmarks'}</span>
                        </button>
                        {activeUrl && (
                            <a
                                href={activeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-sky-300 hover:text-white flex items-center gap-1 whitespace-nowrap min-h-[34px] px-2"
                            >
                                <span>New Tab</span>
                                <ExternalLink size={12} />
                            </a>
                        )}
                    </div>
                </div>

                <form onSubmit={handleNavigate} className="flex gap-2 mb-2.5 shrink-0">
                    <input
                        type="url"
                        value={browserUrl}
                        onChange={(e) => setBrowserUrl(e.target.value)}
                        placeholder="https://example-club.com"
                        aria-label="Browser URL"
                        className="flex-1 min-w-0 bg-[#050916]/90 border border-indigo-400/35 text-slate-100 px-3 py-2 min-h-[44px] rounded-xl focus:outline-none focus:border-teal-400 text-sm sm:text-xs font-mono"
                    />
                    <button
                        type="submit"
                        aria-label="Navigate"
                        className="bg-gradient-to-r from-teal-500/25 to-sky-500/25 hover:from-teal-500/40 hover:to-sky-500/40 text-teal-100 px-3.5 min-h-[44px] min-w-[44px] rounded-xl border border-teal-400/50 flex items-center justify-center transition-all shrink-0"
                    >
                        <Play size={16} />
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setBrowserUrl('');
                            setActiveUrl('');
                        }}
                        aria-label="Reset Browser"
                        className="bg-rose-500/15 hover:bg-rose-500/30 text-rose-200 px-3.5 min-h-[44px] min-w-[44px] rounded-xl border border-rose-400/45 flex items-center justify-center transition-all shrink-0"
                    >
                        <RotateCcw size={16} />
                    </button>
                </form>

                {/* Collapsible Bookmarks Bar */}
                {showBookmarks && (
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-3 font-mono shrink-0">
                        {bookmarks.map((bm, idx) => {
                            let label = `SLOT ${idx + 1}`;
                            if (bm) {
                                try {
                                    label = new URL(bm.startsWith('http') ? bm : `https://${bm}`).hostname.replace('www.', '');
                                } catch {
                                    label = `SITE ${idx + 1}`;
                                }
                            }
                            return (
                                <div
                                    key={idx}
                                    className={`flex flex-col gap-1 ${idx === 4 ? 'col-span-2 sm:col-span-1' : ''}`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => loadBookmark(bm)}
                                        disabled={!bm}
                                        className={`min-h-[38px] text-[11px] font-bold border rounded-xl transition-colors overflow-hidden text-ellipsis whitespace-nowrap px-2 ${
                                            bm
                                                ? 'border-sky-400/50 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
                                                : 'border-white/10 bg-white/[0.02] text-slate-500 cursor-not-allowed'
                                        }`}
                                    >
                                        {label}
                                    </button>
                                    <div className="flex gap-1">
                                        <button
                                            type="button"
                                            onClick={() => saveBookmark(idx)}
                                            className="flex-1 min-h-[32px] text-[10px] bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 py-1 rounded-lg border border-white/10 flex items-center justify-center gap-1"
                                            title="Save current URL to slot"
                                        >
                                            {saveStatus === idx ? <Check size={12} className="text-teal-300" /> : <Save size={12} />}
                                        </button>
                                        {bm && (
                                            <button
                                                type="button"
                                                onClick={() => deleteBookmark(idx)}
                                                className="flex-1 min-h-[32px] text-[10px] bg-rose-400/15 hover:bg-rose-400/25 text-rose-200 py-1 rounded-lg border border-rose-400/35 flex items-center justify-center"
                                                title="Clear slot"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Large Browser Display Viewport */}
                <div
                    className={`w-full bg-[#050916] rounded-xl overflow-hidden border border-white/15 relative ${
                        isExpanded
                            ? 'flex-1 min-h-0'
                            : 'h-[72vh] min-h-[500px] max-h-[860px]'
                    }`}
                >
                    {activeUrl ? (
                        <iframe
                            src={activeUrl}
                            className="w-full h-full bg-white"
                            title="Vortex Embedded Browser"
                            sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
                        />
                    ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-gradient-to-b from-[#050916] to-[#0c1428] px-4 text-center">
                            <Globe size={56} className="mb-3 text-sky-400/55 animate-float-slow" />
                            <span className="font-display text-base font-bold tracking-widest text-sky-300 uppercase">
                                Vortex Live Browser Display
                            </span>
                            <span className="text-xs text-slate-300 mt-1.5 max-w-sm leading-relaxed">
                                Enter any site URL above or tap a bookmark slot. Use Big View anytime for full-screen trading with live signals pinned on top.
                            </span>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};

export default BrowserView;
