import React from 'react';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useLinksStore } from '../store/useLinksStore';

export default function ToastContainer() {
  const { toasts, dismissToast } = useLinksStore();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 lg:bottom-5 right-4 z-[60] flex flex-col gap-2 max-w-xs sm:max-w-sm pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const isErr = toast.type === 'error';
        const isInfo = toast.type === 'info';
        const Icon = isErr ? AlertCircle : isInfo ? Info : CheckCircle2;
        const iconColor = isErr
          ? 'text-rose-500'
          : isInfo
          ? 'text-blue-500'
          : 'text-emerald-500';

        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl glass-card shadow-xl border border-white/90 dark:border-white/15 animate-[fadeIn_0.2s_ease-out]"
          >
            <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 flex-1">
              {toast.message}
            </span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
