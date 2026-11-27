import React from 'react';
import { RefreshCw } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export const PWAUpdatePrompt: React.FC = () => {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm rounded-2xl border border-emerald-500/40 bg-white dark:bg-[#131B2E] p-3.5 shadow-xl flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <RefreshCw className="w-4 h-4 text-emerald-500 shrink-0" />
        <p className="text-xs font-medium text-slate-800 dark:text-slate-100">
          App update ready to apply.
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          Later
        </button>
        <button
          type="button"
          onClick={() => {
            void updateServiceWorker(true);
          }}
          className="min-h-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
        >
          Update Now
        </button>
      </div>
    </div>
  );
};
