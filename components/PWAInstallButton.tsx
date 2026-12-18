import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
    compact?: boolean;
}

const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
    const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
    const [showGuide, setShowGuide] = useState(false);

    if (isInstalled) {
        return null;
    }

    const handleClick = async () => {
        if (isInstallable) {
            await install();
        } else {
            setShowGuide(true);
        }
    };

    return (
        <>
            <button
                type="button"
                onClick={handleClick}
                className={
                    compact
                        ? 'px-2.5 sm:px-3 py-1.5 min-h-[40px] rounded-xl border border-teal-400/55 bg-gradient-to-r from-teal-500/20 to-sky-500/15 hover:from-teal-500/30 hover:to-sky-500/25 text-teal-100 text-[11px] font-mono font-bold uppercase flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all shadow-glow-teal'
                        : 'w-full flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-teal-400/50 bg-gradient-to-r from-teal-500/20 to-sky-500/15 hover:from-teal-500/30 hover:to-sky-500/25 text-teal-100 text-xs font-mono font-bold uppercase tracking-wider transition-all shadow-glow-teal'
                }
            >
                {isInstallable ? <Download size={14} /> : <Smartphone size={14} />}
                {compact ? (
                    <>
                        <span className="sm:hidden">{isInstallable ? 'Install' : 'App'}</span>
                        <span className="hidden sm:inline">{isInstallable ? 'Install App' : 'Android App'}</span>
                    </>
                ) : (
                    <span>{isInstallable ? 'Install App' : 'Android App'}</span>
                )}
            </button>

            {showGuide && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Install Android App"
                    className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-fadeIn"
                >
                    <div className="w-full max-w-sm rounded-2xl hg-panel-teal border border-teal-400/50 p-5 text-left space-y-4">
                        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                            <div className="flex items-center gap-2">
                                <Smartphone size={18} className="text-teal-300" />
                                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                                    {isIOS ? 'Install on iPhone / iPad' : 'Install Android App'}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowGuide(false)}
                                aria-label="Close install guide"
                                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-300 hover:text-white rounded-xl"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {isIOS ? (
                            <ol className="text-xs text-slate-200 space-y-2 leading-relaxed list-decimal list-inside">
                                <li>Safari-এর নিচের <strong>Share</strong> আইকনে ট্যাপ করুন।</li>
                                <li>স্ক্রল করে <strong>Add to Home Screen</strong> সিলেক্ট করুন।</li>
                                <li><strong>Add</strong> চাপলে অ্যাপটি হোম স্ক্রিনে ইনস্টল হয়ে যাবে।</li>
                            </ol>
                        ) : (
                            <ol className="text-xs text-slate-200 space-y-2 leading-relaxed list-decimal list-inside">
                                <li>অ্যাপটির লিংক <strong>Google Chrome</strong>-এ ওপেন করুন।</li>
                                <li>উপরে ডানদিকের <strong>⋮ (3-dot menu)</strong>-তে ট্যাপ করুন।</li>
                                <li><strong>Install app</strong> বা <strong>Add to Home screen</strong> চাপুন।</li>
                                <li>অ্যান্ড্রয়েড ফোনে ফুল-স্ক্রিন নেটিভ অ্যাপের মতো চালু হবে।</li>
                            </ol>
                        )}

                        <button
                            type="button"
                            onClick={() => setShowGuide(false)}
                            className="w-full py-2.5 min-h-[44px] rounded-xl bg-teal-500/25 hover:bg-teal-500/35 border border-teal-400/55 text-teal-100 font-display text-xs font-bold uppercase tracking-wider"
                        >
                            Got It
                        </button>
                    </div>
                </div>
            )}
        </>
    );
};

export default PWAInstallButton;
