import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[70] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)]"
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isSuccess = toast.type === 'success';
        const styleClass = isError
          ? 'bg-red-50 border-red-200 text-red-900'
          : isSuccess
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-white border-brand-200 text-stone-800';

        const Icon = isError ? AlertCircle : isSuccess ? CheckCircle2 : Info;
        const iconColor = isError
          ? 'text-red-600'
          : isSuccess
            ? 'text-emerald-600'
            : 'text-brand-600';

        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-2.5 p-3.5 rounded-2xl border shadow-lg backdrop-blur-sm ${styleClass}`}
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
            <p className="text-xs sm:text-sm leading-snug flex-1 break-words">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Fechar aviso"
              className="opacity-60 hover:opacity-100 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
