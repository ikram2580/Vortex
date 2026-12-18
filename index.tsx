import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  try {
    registerSW({
      immediate: true,
      onRegisterError() {
        // Non-fatal service worker registration failure
      }
    });
  } catch {
    // Ignore service worker init failures
  }
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  declare readonly props: Readonly<{ children: React.ReactNode }>;
  state: ErrorBoundaryState = { hasError: false };

  constructor(props: { children: React.ReactNode }) {
    super(props);
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  handleRecover = () => {
    try {
      localStorage.removeItem('vortex_history_v3');
      localStorage.removeItem('vortex_draw_archive_v1');
      sessionStorage.removeItem('vortex_auth_v1');
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-[#040712] text-slate-100 flex items-center justify-center p-5 font-sans">
          <div className="max-w-sm w-full hg-panel-coral border border-rose-400/50 rounded-2xl p-6 text-center space-y-4">
            <h1 className="font-display text-lg font-bold uppercase tracking-wider text-rose-200">
              Vortex Session Recovery
            </h1>
            <p className="text-xs font-mono text-slate-300 leading-relaxed">
              পুরনো ক্যাশ ডেটার কারণে রেন্ডারে সমস্যা হয়েছে। নিচের বাটনে চাপ দিলে অ্যাপ ফ্রেশ হয়ে চালু হবে।
            </p>
            <button
              type="button"
              onClick={this.handleRecover}
              className="w-full py-3 min-h-[44px] rounded-xl bg-teal-500/25 hover:bg-teal-500/35 border border-teal-400/60 text-teal-100 font-display text-xs font-bold uppercase tracking-wider"
            >
              Reset Cache &amp; Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>
);