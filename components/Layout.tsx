import React, { ReactNode } from 'react';
import { Home, Activity, Globe, List, Lock, Send, ExternalLink, ShieldCheck } from 'lucide-react';
import {
    Tab,
    APP_NAME,
    TELEGRAM_GROUP_URL,
    DEVELOPER_WEBSITE_URL,
    DEVELOPER_IDS
} from '../constants';
import PWAInstallButton from './PWAInstallButton';

interface LayoutProps {
    children: ReactNode;
    activeTab: Tab;
    onTabChange: (tab: Tab) => void;
    accuracy: string;
    numberHits: number;
    onLock?: () => void;
}

const Layout: React.FC<LayoutProps> = ({
    children,
    activeTab,
    onTabChange,
    accuracy,
    numberHits,
    onLock
}) => {
    return (
        <div className="min-h-[100dvh] flex flex-col bg-vortex-bg text-slate-200 pb-[calc(5.25rem+env(safe-area-inset-bottom))] font-sans selection:bg-teal-400 selection:text-slate-950 overflow-x-hidden">
            {/* Compact Mobile-Safe Sticky Header */}
            <header className="sticky top-0 z-50 pt-[env(safe-area-inset-top)] bg-[#050918]/90 backdrop-blur-xl border-b border-indigo-400/25 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.9)]">
                <div className="container mx-auto max-w-6xl h-14 px-3 sm:px-5 flex items-center justify-between gap-2">
                    <h1 className="font-display text-base sm:text-xl font-bold bg-gradient-to-r from-teal-300 via-sky-300 to-amber-300 bg-clip-text text-transparent tracking-wide sm:tracking-wider uppercase truncate min-w-0">
                        {APP_NAME}
                    </h1>

                    <div className="flex items-center gap-1.5 sm:gap-3 text-[11px] sm:text-xs font-mono tabular-nums whitespace-nowrap shrink-0">
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/[0.04] border border-white/10">
                            <span className="text-slate-400 hidden md:inline">WIN RATE</span>
                            <span className="font-bold text-teal-300">{accuracy}</span>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="text-slate-400 hidden md:inline">HITS</span>
                            <span className="font-bold text-purple-300">{numberHits}</span>
                        </div>

                        <PWAInstallButton compact />

                        {onLock && (
                            <button
                                type="button"
                                onClick={onLock}
                                title="Lock System"
                                aria-label="Lock System"
                                className="min-h-[40px] min-w-[40px] rounded-xl border border-indigo-400/30 bg-white/[0.03] text-slate-200 hover:text-amber-300 hover:border-amber-400/50 hover:bg-amber-400/10 transition-colors flex items-center justify-center shrink-0"
                            >
                                <Lock size={15} />
                            </button>
                        )}
                    </div>
                </div>
            </header>

            {/* Main Content + Community & Developer Footer */}
            <main className="flex-1 container mx-auto px-3 sm:px-5 py-4 sm:py-6 w-full max-w-6xl space-y-5">
                {children}

                {/* Community & Developer Hub */}
                <footer className="hg-panel border border-indigo-400/25 rounded-2xl p-4 sm:p-5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 text-xs">
                            <a
                                href={TELEGRAM_GROUP_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl border border-sky-400/45 bg-gradient-to-r from-sky-500/20 to-indigo-500/15 hover:from-sky-500/30 hover:to-indigo-500/25 text-sky-100 font-bold transition-all shadow-glow-sky whitespace-nowrap"
                            >
                                <Send size={14} className="text-sky-300 shrink-0" />
                                <span>Telegram Group</span>
                                <ExternalLink size={11} className="opacity-75 shrink-0 hidden sm:inline" />
                            </a>

                            <a
                                href={DEVELOPER_WEBSITE_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl border border-teal-400/45 bg-gradient-to-r from-teal-500/20 to-emerald-500/15 hover:from-teal-500/30 hover:to-emerald-500/25 text-teal-100 font-bold transition-all shadow-glow-teal whitespace-nowrap"
                            >
                                <Globe size={14} className="text-teal-300 shrink-0" />
                                <span>Official Website</span>
                                <ExternalLink size={11} className="opacity-75 shrink-0 hidden sm:inline" />
                            </a>
                        </div>

                        <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 text-xs font-mono pt-1 md:pt-0 border-t border-white/10 md:border-t-0">
                            <span className="flex items-center gap-1.5 text-amber-300 font-bold">
                                <ShieldCheck size={14} />
                                <span>Developers:</span>
                            </span>
                            <div className="flex flex-wrap items-center gap-3">
                                {DEVELOPER_IDS.map((dev) => (
                                    <a
                                        key={dev.handle}
                                        href={dev.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-slate-100 hover:text-teal-300 transition-colors underline decoration-indigo-400/45 underline-offset-4 py-1"
                                    >
                                        {dev.handle}
                                    </a>
                                ))}
                            </div>
                        </div>
                    </div>
                </footer>
            </main>

            {/* Fixed Thumb-Zone Bottom Navigation */}
            <nav
                aria-label="Primary navigation"
                className="fixed bottom-0 left-0 right-0 z-50 bg-[#050918]/95 backdrop-blur-xl border-t border-indigo-400/25 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_-10px_rgba(0,0,0,0.85)]"
            >
                <div className="grid grid-cols-4 items-center max-w-6xl mx-auto h-16 font-mono">
                    <NavButton
                        active={activeTab === Tab.DASHBOARD}
                        onClick={() => onTabChange(Tab.DASHBOARD)}
                        icon={<Home size={19} />}
                        label="SIGNAL"
                        accentClass="text-teal-300"
                        glowBg="bg-gradient-to-b from-teal-400/15 to-transparent"
                        barClass="bg-gradient-to-r from-teal-400 via-cyan-300 to-sky-400 shadow-[0_0_12px_rgba(45,212,191,0.8)]"
                    />
                    <NavButton
                        active={activeTab === Tab.ANALYTICS}
                        onClick={() => onTabChange(Tab.ANALYTICS)}
                        icon={<Activity size={19} />}
                        label="ANALYTICS"
                        accentClass="text-amber-300"
                        glowBg="bg-gradient-to-b from-amber-400/15 to-transparent"
                        barClass="bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 shadow-[0_0_12px_rgba(251,191,36,0.8)]"
                    />
                    <NavButton
                        active={activeTab === Tab.BROWSER}
                        onClick={() => onTabChange(Tab.BROWSER)}
                        icon={<Globe size={19} />}
                        label="BROWSER"
                        accentClass="text-sky-300"
                        glowBg="bg-gradient-to-b from-sky-400/15 to-transparent"
                        barClass="bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-400 shadow-[0_0_12px_rgba(56,189,248,0.8)]"
                    />
                    <NavButton
                        active={activeTab === Tab.HISTORY}
                        onClick={() => onTabChange(Tab.HISTORY)}
                        icon={<List size={19} />}
                        label="HISTORY"
                        accentClass="text-purple-300"
                        glowBg="bg-gradient-to-b from-purple-400/15 to-transparent"
                        barClass="bg-gradient-to-r from-purple-400 via-fuchsia-400 to-indigo-400 shadow-[0_0_12px_rgba(192,132,252,0.8)]"
                    />
                </div>
            </nav>
        </div>
    );
};

const NavButton: React.FC<{
    active: boolean;
    onClick: () => void;
    icon: React.ReactNode;
    label: string;
    accentClass: string;
    glowBg: string;
    barClass: string;
}> = ({ active, onClick, icon, label, accentClass, glowBg, barClass }) => (
    <button
        type="button"
        onClick={onClick}
        className={`relative flex flex-col items-center justify-center w-full h-full min-h-[48px] transition-all duration-150 uppercase tracking-wider whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
            active ? `${accentClass} ${glowBg}` : 'text-slate-400 hover:text-slate-200 active:scale-95'
        }`}
    >
        {active && (
            <span aria-hidden="true" className={`absolute top-0 left-3 right-3 h-[2.5px] rounded-b-full ${barClass}`} />
        )}
        {icon}
        <span className="text-[10px] font-bold mt-1">{label}</span>
    </button>
);

export default Layout;
