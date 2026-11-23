import React from 'react';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map(toast => {
        let bg = 'bg-slate-900 text-white';
        let icon = <Info className="w-5 h-5 text-blue-400 shrink-0" />;

        if (toast.type === 'success') {
          bg = 'bg-emerald-600 text-white';
          icon = <CheckCircle2 className="w-5 h-5 text-emerald-100 shrink-0" />;
        } else if (toast.type === 'error') {
          bg = 'bg-rose-600 text-white';
          icon = <AlertCircle className="w-5 h-5 text-rose-100 shrink-0" />;
        } else if (toast.type === 'warning') {
          bg = 'bg-amber-600 text-white';
          icon = <AlertTriangle className="w-5 h-5 text-amber-100 shrink-0" />;
        }

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-xl transition-all transform animate-in fade-in slide-in-from-bottom-2 duration-200 text-sm font-medium ${bg}`}
          >
            <div className="flex items-center gap-2.5">
              {icon}
              <span>{toast.message}</span>
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="p-1 hover:bg-black/10 rounded-lg transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
