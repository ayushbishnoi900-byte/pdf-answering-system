'use client';

import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      onClose();
    }, toast.duration || 3500);

    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  const isError = toast.type === 'error';

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-slide-up">
      <div
        className={`flex items-center space-x-3 px-5 py-3.5 rounded-2xl shadow-xl border text-sm font-semibold backdrop-blur-md ${
          isSuccess
            ? 'bg-slate-900/95 text-white border-emerald-500/30'
            : isError
            ? 'bg-slate-900/95 text-white border-rose-500/30'
            : 'bg-slate-900/95 text-white border-purpleBrand-500/30'
        }`}
      >
        {isSuccess && <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />}
        {isError && <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />}
        {!isSuccess && !isError && <Info className="w-5 h-5 text-sky-400 flex-shrink-0" />}

        <span className="text-slate-100">{toast.message}</span>

        <button
          onClick={onClose}
          className="text-slate-400 hover:text-white p-1 rounded-lg transition ml-2"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
