import React from 'react';
import { WinAlert } from '../types';
import { Trophy, Sparkles, CheckCircle2, X } from 'lucide-react';

interface WinPopupProps {
    alert: WinAlert | null;
    onDismiss: () => void;
}

const WinPopup: React.FC<WinPopupProps> = ({ alert, onDismiss }) => {
    if (!alert) return null;

    const isStreak = alert.winStreak >= 2;
    const periodShort = alert.period.slice(-3);

    const headline = alert.isNumberHit
        ? `🎯 2-NUM SNIPER HIT!`
        : isStreak
        ? `🏆 BACK-TO-BACK WIN (${alert.winStreak}x)!`
        : `🎉 SIGNAL WIN!`;

    const styleClass = alert.isNumberHit
        ? 'hg-panel-violet border-purple-400/80'
        : isStreak
        ? 'hg-panel-gold border-amber-400/85'
        : 'hg-panel-teal border-teal-400/80';

    const titleColor = alert.isNumberHit
        ? 'text-purple-200'
        : isStreak
        ? 'text-amber-300'
        : 'text-teal-200';

    const Icon = alert.isNumberHit ? Sparkles : isStreak ? Trophy : CheckCircle2;

    return (
        <div
            role="status"
            aria-live="assertive"
            className="fixed top-[calc(0.75rem+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[80] w-[calc(100vw-1.5rem)] max-w-md pointer-events-auto animate-fadeIn"
        >
            <div className={`rounded-2xl border px-4 py-3 flex items-center gap-3 ${styleClass}`}>
                <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                    <Icon size={20} className={titleColor} />
                </div>

                <div className="flex-1 min-w-0">
                    <div className={`font-display text-sm font-bold tracking-wider uppercase truncate ${titleColor}`}>
                        {headline}
                    </div>
                    <div className="text-xs font-mono text-slate-100 tabular-nums mt-0.5 truncate">
                        #{periodShort} · {alert.signal} → Hit{' '}
                        <strong className="text-white">
                            {alert.actualNumber} ({alert.actualSize})
                        </strong>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onDismiss}
                    aria-label="Close win popup"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-300 hover:text-white rounded-xl transition-colors shrink-0"
                >
                    <X size={16} />
                </button>
            </div>
        </div>
    );
};

export default WinPopup;
