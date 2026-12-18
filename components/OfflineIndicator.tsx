import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

const OfflineIndicator: React.FC = () => {
    const [isOnline, setIsOnline] = useState<boolean>(
        typeof navigator !== 'undefined' ? navigator.onLine : true
    );

    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    if (isOnline) return null;

    return (
        <div
            role="status"
            className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[75] flex items-center gap-2 rounded-xl bg-amber-400/95 px-3.5 py-2 text-xs font-mono font-bold text-slate-950 shadow-glow-gold whitespace-nowrap"
        >
            <WifiOff size={14} className="shrink-0" />
            <span>Offline Mode — Cached app active</span>
        </div>
    );
};

export default OfflineIndicator;
