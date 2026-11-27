'use client';

import React, { useState, useEffect } from 'react';
import { Key, Check, AlertCircle, ExternalLink, X, ShieldCheck, Loader2, Cloud } from 'lucide-react';

export default function ApiKeyModal({ isOpen, onClose, apiKey, onSaveKey }) {
  const [keyInput, setKeyInput] = useState(apiKey || '');
  const [isVerifying, setIsVerifying] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  // Sync input when modal opens or saved apiKey changes
  useEffect(() => {
    if (isOpen) {
      setKeyInput(apiKey || '');
      setStatusMessage(null);
    }
  }, [isOpen, apiKey]);

  if (!isOpen) return null;

  const handleTestAndSave = async () => {
    const trimmed = keyInput.trim();
    if (!trimmed) {
      onSaveKey('');
      setStatusMessage({ type: 'info', text: 'API key cleared. System will use server environment key if configured.' });
      return;
    }

    setIsVerifying(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/verify-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: trimmed }),
      });
      const data = await res.json();

      if (res.ok && data.valid) {
        setStatusMessage({ type: 'success', text: 'API Key verified and saved in browser storage!' });
        onSaveKey(trimmed);
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        // Save anyway so the user doesn't lose it, but show warning
        onSaveKey(trimmed);
        setStatusMessage({
          type: 'error',
          text: data.message || 'Key saved locally, but verification returned an error. Check quota or model access.',
        });
      }
    } catch (err) {
      onSaveKey(trimmed);
      setStatusMessage({
        type: 'info',
        text: 'Saved to browser storage (network verification skipped).',
      });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-[#10192B] rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-sky-100 dark:border-[#293750] relative animate-slide-up">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-[#F8FAFC] p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#172338] transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-[#172338] border border-brand-200 dark:border-[#293750] flex items-center justify-center text-brand-600 dark:text-[#60A5FA]">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-[#F8FAFC]">Google Gemini API Key</h3>
            <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Provide an API key or configure it in .env.local</p>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-sky-50/70 dark:bg-[#172338]/80 border border-sky-100 dark:border-[#293750] rounded-xl p-3.5 mb-4 text-xs text-slate-600 dark:text-[#CBD5E1] space-y-2">
          <div className="flex items-start space-x-2">
            <ShieldCheck className="w-4 h-4 text-brand-600 dark:text-[#60A5FA] flex-shrink-0 mt-0.5" />
            <span>
              Your API key is stored safely in your browser's private storage (localStorage) and never logged or shared.
            </span>
          </div>
          <div className="flex items-center space-x-1 pt-1 border-t border-sky-200/50 dark:border-[#293750]">
            <span className="text-slate-500 dark:text-[#94A3B8]">Need a free key?</span>
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noreferrer"
              className="text-brand-600 dark:text-[#60A5FA] hover:text-brand-700 font-semibold inline-flex items-center"
            >
              Get one from Google AI Studio <ExternalLink className="w-3 h-3 ml-1" />
            </a>
          </div>
        </div>

        {/* Tip: Permanent Connection on Vercel */}
        <div className="bg-purpleBrand-50/50 dark:bg-[#172338]/80 border border-purpleBrand-100 dark:border-[#293750] rounded-xl p-3 mb-4 text-xs text-purpleBrand-900 dark:text-[#CBD5E1] flex items-start space-x-2">
          <Cloud className="w-4 h-4 text-purpleBrand-600 dark:text-[#C084FC] flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold text-slate-900 dark:text-[#F8FAFC]">Want it connected permanently for all visitors?</span>
            <p className="text-[11px] text-purpleBrand-800/90 dark:text-[#CBD5E1] mt-0.5">
              Add <code className="bg-white/80 dark:bg-[#10192B] px-1 py-0.2 rounded border border-purpleBrand-200 dark:border-[#293750] font-mono text-[10px] text-purpleBrand-800 dark:text-[#C084FC]">GEMINI_API_KEY</code> in your <strong>Vercel Project Settings → Environment Variables</strong>. Once added, nobody will ever have to connect a key manually!
            </p>
          </div>
        </div>

        {/* Input */}
        <div className="mb-4">
          <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] uppercase tracking-wider mb-1.5">
            Gemini API Key
          </label>
          <input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="AIzaSy..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#293750] bg-white dark:bg-[#111C30] focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 text-sm font-mono text-slate-800 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#94A3B8] transition"
          />
        </div>

        {/* Status Message */}
        {statusMessage && (
          <div
            className={`flex items-center space-x-2 p-3 rounded-xl mb-4 text-xs font-medium ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-[#34D399] border border-emerald-200 dark:border-emerald-800'
                : statusMessage.type === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-[#F87171] border border-rose-200 dark:border-rose-800'
                : 'bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-[#60A5FA] border border-sky-200 dark:border-sky-800'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <Check className="w-4 h-4 text-emerald-600 dark:text-[#34D399] flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-[#F87171] flex-shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end space-x-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#172338] transition"
          >
            Cancel
          </button>
          <button
            onClick={handleTestAndSave}
            disabled={isVerifying}
            className="inline-flex items-center justify-center px-5 py-2 rounded-xl text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 shadow-md shadow-brand-500/20 disabled:opacity-50 transition"
          >
            {isVerifying ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Verifying...
              </>
            ) : (
              'Save & Verify'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
