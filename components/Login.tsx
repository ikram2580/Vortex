import React, { useState } from 'react';
import {
    KeyRound,
    ArrowRight,
    AlertCircle,
    Eye,
    EyeOff,
    Send,
    Globe,
    ShieldCheck,
    ExternalLink,
    Fingerprint,
    Zap
} from 'lucide-react';
import {
    APP_NAME,
    ACCESS_PASSWORD,
    TELEGRAM_GROUP_URL,
    DEVELOPER_WEBSITE_URL,
    DEVELOPER_IDS
} from '../constants';
import PWAInstallButton from './PWAInstallButton';

interface LoginProps {
    onLogin: () => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (password.trim() === ACCESS_PASSWORD) {
            onLogin();
        } else {
            setError(true);
            setPassword('');
            setTimeout(() => setError(false), 2200);
        }
    };

    return (
        <div
            className="min-h-[100dvh] relative flex items-center justify-center bg-[#040712] px-4 py-5 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(1.25rem+env(safe-area-inset-bottom))] overflow-x-hidden font-sans"
            style={{
                backgroundImage:
                    'radial-gradient(circle at 50% 0%, rgba(45,212,191,0.16), transparent 52%), radial-gradient(circle at 88% 82%, rgba(56,189,248,0.13), transparent 48%), radial-gradient(circle at 12% 85%, rgba(192,132,252,0.13), transparent 48%)'
            }}
        >
            <div className="relative z-10 w-full max-w-md hg-panel border border-teal-400/35 rounded-3xl shadow-glow-teal p-6 sm:p-8 animate-fadeIn overflow-hidden">
                {/* Top Prismatic Specular Beam */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-teal-300 to-transparent"
                />

                {/* GPU-Accelerated Orbiting Cyber Vault Emblem */}
                <div className="text-center mb-6">
                    <div className="relative mx-auto w-24 h-24 flex items-center justify-center mb-4">
                        <div
                            aria-hidden="true"
                            className="absolute inset-0 rounded-full border-2 border-dashed border-teal-400/55 animate-orbit will-change-transform"
                        />
                        <div
                            aria-hidden="true"
                            className="absolute inset-2.5 rounded-full border border-sky-400/50 animate-orbit-reverse will-change-transform"
                        />
                        <div
                            aria-hidden="true"
                            className="absolute inset-4 rounded-full bg-gradient-to-tr from-teal-500/20 via-sky-500/15 to-purple-500/20"
                        />
                        <div className="relative w-14 h-14 rounded-2xl hg-orb-green border border-teal-300/75 flex items-center justify-center animate-float-slow will-change-transform">
                            <Fingerprint className="w-7 h-7 text-teal-100" />
                            <Zap className="w-3.5 h-3.5 text-amber-300 absolute -top-1 -right-1 drop-shadow" />
                        </div>
                    </div>

                    <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wider uppercase bg-gradient-to-r from-teal-200 via-sky-300 to-amber-300 bg-clip-text text-transparent">
                        {APP_NAME}
                    </h1>
                    <p className="text-xs font-mono text-slate-300 mt-1.5 tracking-wide">
                        Multi-Pattern Neural Core · Instant Sync
                    </p>
                </div>

                {/* Fast Access Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label
                            htmlFor="vortex-access-key"
                            className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-300 mb-1.5"
                        >
                            <span className="flex items-center gap-1.5">
                                <KeyRound size={12} className="text-teal-300" />
                                <span>Access Key</span>
                            </span>
                            <span className="text-teal-300/90 font-bold">Encrypted</span>
                        </label>
                        <div className="relative">
                            <input
                                id="vortex-access-key"
                                type={showPassword ? 'text' : 'password'}
                                inputMode="numeric"
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter Access Key"
                                className={`w-full bg-[#050916]/95 border text-white placeholder-slate-500 rounded-xl pl-4 pr-12 py-3 min-h-[52px] focus:outline-none focus:ring-2 transition-all text-center font-mono tracking-[0.28em] text-base font-bold shadow-inner ${
                                    error
                                        ? 'border-rose-400 focus:ring-rose-400/70'
                                        : 'border-indigo-400/40 focus:ring-teal-400/75 focus:border-teal-400'
                                }`}
                                autoFocus
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-teal-300 transition-colors rounded-lg"
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>

                        {error && (
                            <div
                                role="alert"
                                className="flex items-center justify-center mt-2.5 text-rose-300 text-xs font-mono gap-1.5 animate-fadeIn"
                            >
                                <AlertCircle size={14} className="shrink-0" />
                                <span>ভুল পাসওয়ার্ড! সঠিক পাসওয়ার্ড দিন।</span>
                            </div>
                        )}
                    </div>

                    <button
                        type="submit"
                        className="relative overflow-hidden w-full bg-gradient-to-r from-teal-400 via-sky-400 to-indigo-400 hover:from-teal-300 hover:via-sky-300 hover:to-indigo-300 text-slate-950 font-display font-extrabold uppercase tracking-wider py-3 px-6 min-h-[52px] rounded-xl shadow-glow-teal transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-teal-300 flex items-center justify-center gap-2"
                    >
                        <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-beam"
                        />
                        <span className="relative">Unlock System</span>
                        <ArrowRight size={18} className="relative" />
                    </button>
                </form>

                {/* Community, Install & Developer Links */}
                <div className="mt-6 pt-5 border-t border-white/10 space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                        <a
                            href={TELEGRAM_GROUP_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] rounded-xl border border-sky-400/45 bg-gradient-to-r from-sky-500/20 to-indigo-500/15 hover:from-sky-500/30 hover:to-indigo-500/25 text-sky-100 text-xs font-bold transition-colors whitespace-nowrap"
                        >
                            <Send size={14} className="text-sky-300 shrink-0" />
                            <span>Telegram</span>
                        </a>
                        <a
                            href={DEVELOPER_WEBSITE_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] rounded-xl border border-teal-400/45 bg-gradient-to-r from-teal-500/20 to-emerald-500/15 hover:from-teal-500/30 hover:to-emerald-500/25 text-teal-100 text-xs font-bold transition-colors whitespace-nowrap"
                        >
                            <Globe size={14} className="text-teal-300 shrink-0" />
                            <span>Official Site</span>
                        </a>
                    </div>

                    <PWAInstallButton />

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 pt-1">
                        <span className="flex items-center gap-1 text-amber-300 font-bold">
                            <ShieldCheck size={13} />
                            <span>Dev IDs:</span>
                        </span>
                        <div className="flex flex-wrap items-center gap-3">
                            {DEVELOPER_IDS.map((dev) => (
                                <a
                                    key={dev.handle}
                                    href={dev.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-slate-200 hover:text-teal-300 transition-colors flex items-center gap-1"
                                >
                                    <span>{dev.handle}</span>
                                    <ExternalLink size={10} className="opacity-70" />
                                </a>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
