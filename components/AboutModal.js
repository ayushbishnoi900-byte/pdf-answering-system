'use client';

import React from 'react';
import { X, ShieldCheck, Cpu, Zap, Lock, Sparkles, CheckCircle2 } from 'lucide-react';

export default function AboutModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-[#10192B] rounded-3xl shadow-2xl max-w-xl w-full p-6 sm:p-8 border border-slate-100 dark:border-[#293750] relative animate-slide-up max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-[#F8FAFC] p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#172338] transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-500 via-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/25">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-[#F8FAFC]">About SolveSphere</h3>
            <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Autonomous Question Extraction &amp; AI Solving Platform</p>
          </div>
        </div>

        <p className="text-sm text-slate-600 dark:text-[#CBD5E1] leading-relaxed mb-6">
          <strong>SolveSphere</strong> is a modern AI platform designed for students, educators, and professionals. It eliminates manual question typing by extracting questions directly from PDF documents using spatial coordinate analysis and generating comprehensive, structured solutions in seconds with Google Gemini and Math.js.
        </p>

        {/* Core Architecture highlights */}
        <div className="space-y-3.5 mb-6">
          <div className="flex items-start space-x-3 p-3.5 rounded-2xl bg-sky-50/60 dark:bg-[#172338]/80 border border-sky-100 dark:border-[#293750]">
            <Cpu className="w-5 h-5 text-sky-600 dark:text-[#60A5FA] flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-slate-800 dark:text-[#F8FAFC]">Google Gemini AI Engine</h4>
              <p className="text-xs text-slate-600 dark:text-[#CBD5E1] mt-0.5">
                Leverages Google Gemini models to generate accurate, academic-grade explanations with markdown, LaTeX math formulas, and code formatting.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-3.5 rounded-2xl bg-purpleBrand-50/60 dark:bg-[#172338]/80 border border-purpleBrand-100 dark:border-[#293750]">
            <Zap className="w-5 h-5 text-purpleBrand-600 dark:text-[#C084FC] flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-slate-800 dark:text-[#F8FAFC]">PDF.js Dual-Engine Extraction</h4>
              <p className="text-xs text-slate-600 dark:text-[#CBD5E1] mt-0.5">
                Spatial coordinate-aware document processing, Tesseract.js OCR preprocessing, and interactive split-screen review workspace.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-[#172338]/80 border border-emerald-100 dark:border-[#293750]">
            <Lock className="w-5 h-5 text-emerald-600 dark:text-[#34D399] flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-slate-800 dark:text-[#F8FAFC]">Privacy &amp; Security First</h4>
              <p className="text-xs text-slate-600 dark:text-[#CBD5E1] mt-0.5">
                Your API keys and documents are strictly handled client-side and in secure Next.js API route sessions. No data is shared with third parties.
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 dark:border-[#293750] pt-5 flex items-center justify-between">
          <span className="text-xs text-slate-400 dark:text-[#94A3B8]">Next.js App Router • Tailwind CSS</span>
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-[#F1F5F9] hover:bg-slate-800 dark:hover:bg-white text-white dark:text-[#080D19] text-xs font-bold transition shadow-sm"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
