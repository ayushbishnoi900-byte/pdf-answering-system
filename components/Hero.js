'use client';

import React from 'react';
import { Sparkles, FileText, CheckCircle2, Zap, ArrowDown } from 'lucide-react';

export default function Hero({ onScrollToUpload, onSwitchToNotesChat }) {
  return (
    <section className="relative pt-6 pb-12 sm:pt-10 sm:pb-16 text-center max-w-4xl mx-auto px-4 overflow-hidden">
      {/* Ambient background glows */}
      <div className="ambient-glow w-96 h-96 bg-purpleBrand-400/20 -top-10 left-1/4" />
      <div className="ambient-glow w-80 h-80 bg-brand-400/25 top-10 right-1/4" />

      {/* Pill Badge */}
      <div className="relative inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-sky-50 via-purpleBrand-50 to-sky-50 dark:from-slate-900 dark:via-purpleBrand-950/40 dark:to-slate-900 border border-purpleBrand-200/70 dark:border-purpleBrand-800/60 text-purpleBrand-700 dark:text-purpleBrand-300 text-xs font-bold mb-6 shadow-sm shadow-purpleBrand-500/5 animate-fade-in">
        <Sparkles className="w-3.5 h-3.5 text-purpleBrand-600 dark:text-purpleBrand-400 animate-spin-slow" />
        <span className="text-slate-700 dark:text-slate-300">Next-Gen Document Intelligence</span>
        <span className="w-1 h-1 rounded-full bg-purpleBrand-400"></span>
        <span className="text-purpleBrand-600 dark:text-purpleBrand-400 font-semibold">Gemini AI</span>
      </div>

      {/* Main Heading requested by user */}
      <h1 className="relative text-4xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.15] mb-5">
        Your PDF Questions,{' '}
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600">
          Answered by AI.
        </span>
      </h1>

      {/* Subtitle requested by user */}
      <p className="relative text-base sm:text-lg md:text-xl text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto font-normal mb-8">
        Upload your question paper and let artificial intelligence generate clear and detailed answers within seconds.
      </p>

      {/* Chat with Notes Callout */}
      {onSwitchToNotesChat && (
        <div className="relative mb-8 inline-block">
          <button
            onClick={onSwitchToNotesChat}
            className="group px-4 py-2 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition shadow-xs flex items-center space-x-2"
          >
            <span className="px-1.5 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] uppercase tracking-wide">
              New Feature
            </span>
            <span>Have textbook notes or study materials? Try <strong>Chat with Your Notes</strong></span>
            <span className="group-hover:translate-x-1 transition-transform">➔</span>
          </button>
        </div>
      )}

      {/* Quick Feature Badges */}
      <div className="relative flex flex-wrap items-center justify-center gap-2.5 sm:gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
        <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 shadow-xs backdrop-blur-sm">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
          <span>Automated Question Extraction</span>
        </div>
        <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 shadow-xs backdrop-blur-sm">
          <Zap className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
          <span>Short, Medium &amp; Detailed Depth</span>
        </div>
        <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 shadow-xs backdrop-blur-sm">
          <FileText className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />
          <span>One-Click Export to TXT</span>
        </div>
      </div>
    </section>
  );
}
