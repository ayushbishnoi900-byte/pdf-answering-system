'use client';

import React from 'react';
import { Sparkles, CheckCircle2, Copy, FileText, ArrowRight } from 'lucide-react';

export default function EmptyState({ onSelectSampleQuestions }) {
  return (
    <div className="w-full max-w-4xl mx-auto mt-6 bg-gradient-to-b from-white to-slate-50/70 dark:from-slate-900 dark:to-slate-950 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm p-6 sm:p-8 animate-fade-in">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800 mb-1.5">
            <Sparkles className="w-3 h-3 mr-1 text-sky-500 dark:text-sky-400" />
            AI Output Preview
          </span>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            What your generated answers will look like
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cleanly structured markdown with bullet points, code blocks, and copy-ready cards.
          </p>
        </div>

        <button
          onClick={() => onSelectSampleQuestions('Computer Science & AI')}
          className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold text-purpleBrand-700 dark:text-purpleBrand-300 bg-purpleBrand-50 dark:bg-purpleBrand-950/50 hover:bg-purpleBrand-100 dark:hover:bg-purpleBrand-900/60 border border-purpleBrand-200 dark:border-purpleBrand-800 transition shadow-xs flex-shrink-0"
        >
          <span>Try Sample Exam Now</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Mock Answer Card Preview */}
      <div className="mt-6 bg-white dark:bg-slate-900 rounded-2xl border border-purpleBrand-100/80 dark:border-slate-800 shadow-md shadow-purpleBrand-500/5 overflow-hidden">
        <div className="bg-gradient-to-r from-sky-50/70 via-purpleBrand-50/40 to-white dark:from-slate-800/80 dark:via-purpleBrand-950/30 dark:to-slate-900 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <span className="w-6 h-6 rounded-lg bg-purpleBrand-600 text-white font-extrabold text-[11px] flex items-center justify-center">
              1
            </span>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              What is the difference between supervised and unsupervised learning?
            </span>
          </div>
          <span className="hidden sm:inline-flex items-center space-x-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-100 dark:border-slate-700">
            <Copy className="w-3 h-3 text-slate-400 dark:text-slate-500" />
            <span>Copy Answer</span>
          </span>
        </div>

        <div className="p-5 text-xs text-slate-600 dark:text-slate-300 space-y-2.5 leading-relaxed">
          <p>
            <strong className="text-slate-800 dark:text-white font-semibold">Supervised Learning</strong> trains models on labeled input-output pairs where the correct target output is known (e.g. classification of spam emails or regression for house pricing).
          </p>
          <ul className="list-disc ml-5 space-y-1 text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-700 dark:text-slate-200">Data Requirement:</strong> Requires tagged training datasets prepared with ground-truth targets.
            </li>
            <li>
              <strong className="text-slate-700 dark:text-slate-200">Common Algorithms:</strong> Linear Regression, SVM, Decision Trees, Neural Networks.
            </li>
          </ul>
          <p>
            <strong className="text-slate-800 dark:text-white font-semibold">Unsupervised Learning</strong> identifies hidden patterns, clusters, or representations in unlabeled data without prior feedback (e.g. customer segmentation, dimensionality reduction with PCA).
          </p>
        </div>
      </div>

      {/* 3 Value Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
        <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-1">⚡ Automatic Question Parsing</span>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
            Detects multiple questions across multi-page PDFs with zero manual copy-pasting.
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-1">🎯 3 Answer Depth Modes</span>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
            Select between Short (quick points), Medium (balanced), and Detailed (in-depth tutor explanations).
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-1">📄 1-Click TXT &amp; Clipboard Export</span>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
            Copy individual solutions or download the complete solved document for studying.
          </p>
        </div>
      </div>
    </div>
  );
}
