import React from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, AlertTriangle } from 'lucide-react';

export interface PopupAlertState {
  type: 'success' | 'error';
  title?: string;
  message: string;
}

interface PopupAlertModalProps {
  alert: PopupAlertState | null;
  onClose: () => void;
}

export const PopupAlertModal: React.FC<PopupAlertModalProps> = ({ alert, onClose }) => {
  if (!alert || typeof document === 'undefined') return null;

  const isSuccess = alert.type === 'success';
  const title = alert.title || (isSuccess ? 'Berhasil!' : 'Perhatian');

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl p-6 text-center space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center ${
            isSuccess
              ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
              : 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
          }`}
        >
          {isSuccess ? <CheckCircle2 className="w-8 h-8" /> : <AlertTriangle className="w-8 h-8" />}
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-slate-900 dark:text-zinc-100">{title}</h3>
          <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">{alert.message}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white cursor-pointer transition-colors ${
            isSuccess ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
          }`}
        >
          Oke, Mengerti
        </button>
      </div>
    </div>,
    document.body
  );
};
