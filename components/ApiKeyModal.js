'use client';

import React, { useState } from 'react';
import { Key, Check, AlertCircle, ExternalLink, X, ShieldCheck, Loader2 } from 'lucide-react';

export default function ApiKeyModal({ isOpen, onClose, apiKey, onSaveKey }) {
  const [keyInput, setKeyInput] = useState(apiKey || '');
  const [isVerifying, setIsVerifying] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  if (!isOpen) return null;

  const handleTestAndSave = async () => {
    if (!keyInput.trim()) {
      onSaveKey('');
      setStatusMessage({ type: 'info', text: 'API key cleared. System will use server .env.local if configured.' });
      return;
    }

    setIsVerifying(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/verify-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: keyInput.trim() }),
      });
      const data = await res.json();

      if (res.ok && data.valid) {
        setStatusMessage({ type: 'success', text: 'API Key verified successfully with Google Gemini!' });
        onSaveKey(keyInput.trim());
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setStatusMessage({
          type: 'error',
          text: data.message || 'Verification failed. Please check the key.',
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: 'Network error verifying key. Saved locally nonetheless.',
      });
      onSaveKey(keyInput.trim());
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-sky-100 relative animate-slide-up">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-600">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Google Gemini API Key</h3>
            <p className="text-xs text-slate-500">Provide an API key or configure it in .env.local</p>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-sky-50/70 border border-sky-100 rounded-xl p-3.5 mb-5 text-xs text-slate-600 space-y-2">
          <div className="flex items-start space-x-2">
            <ShieldCheck className="w-4 h-4 text-brand-600 flex-shrink-0 mt-0.5" />
            <span>
              Your API key is only used to communicate directly with Google Gemini. It is never logged or shared.
            </span>
          </div>
          <div className="flex items-center space-x-1 pt-1 border-t border-sky-200/50">
            <span className="text-slate-500">Need a free key?</span>
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noreferrer"
              className="text-brand-600 hover:text-brand-700 font-semibold inline-flex items-center"
            >
              Get one from Google AI Studio <ExternalLink className="w-3 h-3 ml-1" />
            </a>
          </div>
        </div>

        {/* Input */}
        <div className="mb-4">
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
            Gemini API Key
          </label>
          <input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="AIzaSy..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 text-sm font-mono text-slate-800 transition"
          />
        </div>

        {/* Status Message */}
        {statusMessage && (
          <div
            className={`flex items-center space-x-2 p-3 rounded-xl mb-4 text-xs font-medium ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : statusMessage.type === 'error'
                ? 'bg-rose-50 text-rose-800 border border-rose-200'
                : 'bg-sky-50 text-sky-800 border border-sky-200'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end space-x-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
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
