import React from 'react';
import { MarketToast } from '../types';
import { TrendingUp, TrendingDown, AlertTriangle, Activity, X } from 'lucide-react';

interface ToastContainerProps {
    toasts: MarketToast[];
    onDismiss: (id: string) => void;
}

const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
    if (toasts.length === 0) return null;

    return (
        <div
            aria-live="polite"
            aria-label="Market trend notifications"
            className="fixed top-[calc(4rem+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-5 z-[65] flex flex-col gap-2.5 w-[calc(100vw-1.5rem)] max-w-sm pointer-events-none"
        >
            {toasts.map((toast) => {
                const styleMap = {
                    STRONG_UP: {
                        border: 'hg-panel-teal border-teal-400/65',
                        iconColor: 'text-teal-300',
                        titleColor: 'text-teal-200',
                        Icon: TrendingUp
                    },
                    STRONG_DOWN: {
                        border: 'hg-panel-coral border-rose-400/65',
                        iconColor: 'text-rose-300',
                        titleColor: 'text-rose-200',
                        Icon: TrendingDown
                    },
                    VOLATILE: {
                        border: 'hg-panel-gold border-amber-400/65',
                        iconColor: 'text-amber-300',
                        titleColor: 'text-amber-200',
                        Icon: AlertTriangle
                    },
                    INFO: {
                        border: 'hg-panel border-sky-400/55',
                        iconColor: 'text-sky-300',
                        titleColor: 'text-sky-200',
                        Icon: Activity
                    }
                };

                const cfg = styleMap[toast.severity];
                const IconComponent = cfg.Icon;

                return (
                    <div
                        key={toast.id}
                        role="status"
                        className={`pointer-events-auto rounded-2xl border p-3.5 animate-fadeIn ${cfg.border}`}
                    >
                        <div className="flex items-start gap-2.5">
                            <IconComponent size={16} className={`mt-0.5 shrink-0 ${cfg.iconColor}`} />
                            <div className="flex-1 min-w-0">
                                <div className={`font-display text-xs font-bold uppercase tracking-wider ${cfg.titleColor}`}>
                                    {toast.title}
                                </div>
                                <p className="text-[11px] text-slate-200 mt-1 leading-relaxed">
                                    {toast.message}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => onDismiss(toast.id)}
                                aria-label="Dismiss notification"
                                className="min-w-[32px] min-h-[32px] flex items-center justify-center text-slate-300 hover:text-white rounded-lg transition-colors shrink-0"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default ToastContainer;
