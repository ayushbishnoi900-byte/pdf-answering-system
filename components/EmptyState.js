'use client';

import React from 'react';
import { Sparkles, CheckCircle2, Copy, FileText, ArrowRight } from 'lucide-react';

export default function EmptyState({ onSelectSampleQuestions }) {
  return (
    <div className="w-full max-w-4xl mx-auto mt-6 bg-gradient-to-b from-white to-slate-50/70 rounded-3xl border border-slate-100 shadow-sm p-6 sm:p-8 animate-fade-in">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200/80 mb-1.5">
            <Sparkles className="w-3 h-3 mr-1 text-sky-500" />
            AI Output Preview
          </span>
          <h3 className="text-base sm:text-lg font-bold text-slate-900">
            What your generated answers will look like
          </h3>
          <p className="text-xs text-slate-500">
            Cleanly structured markdown with bullet points, code blocks, and copy-ready cards.
          </p>
        </div>

        <button
          onClick={() => onSelectSampleQuestions('Computer Science & AI')}
          className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold text-purpleBrand-700 bg-purpleBrand-50 hover:bg-purpleBrand-100 border border-purpleBrand-200 transition shadow-xs flex-shrink-0"
        >
          <span>Try Sample Exam Now</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Mock Answer Card Preview */}
      <div className="mt-6 bg-white rounded-2xl border border-purpleBrand-100/80 shadow-md shadow-purpleBrand-500/5 overflow-hidden">
        <div className="bg-gradient-to-r from-sky-50/70 via-purpleBrand-50/40 to-white px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <span className="w-6 h-6 rounded-lg bg-purpleBrand-600 text-white font-extrabold text-[11px] flex items-center justify-center">
              1
            </span>
            <span className="text-xs font-bold text-slate-800">
              What is the difference between supervised and unsupervised learning?
            </span>
          </div>
          <span className="hidden sm:inline-flex items-center space-x-1 text-[11px] font-semibold text-slate-400 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
            <Copy className="w-3 h-3 text-slate-400" />
            <span>Copy Answer</span>
          </span>
        </div>

        <div className="p-5 text-xs text-slate-600 space-y-2.5 leading-relaxed">
          <p>
            <strong className="text-slate-800 font-semibold">Supervised Learning</strong> trains models on labeled input-output pairs where the correct target output is known (e.g. classification of spam emails or regression for house pricing).
          </p>
          <ul className="list-disc ml-5 space-y-1 text-slate-600">
            <li>
              <strong className="text-slate-700">Data Requirement:</strong> Requires tagged training datasets prepared with ground-truth targets.
            </li>
            <li>
              <strong className="text-slate-700">Common Algorithms:</strong> Linear Regression, SVM, Decision Trees, Neural Networks.
            </li>
          </ul>
          <p>
            <strong className="text-slate-800 font-semibold">Unsupervised Learning</strong> identifies hidden patterns, clusters, or representations in unlabeled data without prior feedback (e.g. customer segmentation, dimensionality reduction with PCA).
          </p>
        </div>
      </div>

      {/* 3 Value Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-100">
        <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-100">
          <span className="text-xs font-bold text-slate-800 block mb-1">⚡ Automatic Question Parsing</span>
          <p className="text-[11px] text-slate-500 leading-normal">
            Detects multiple questions across multi-page PDFs with zero manual copy-pasting.
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-100">
          <span className="text-xs font-bold text-slate-800 block mb-1">🎯 3 Answer Depth Modes</span>
          <p className="text-[11px] text-slate-500 leading-normal">
            Select between Short (quick points), Medium (balanced), and Detailed (in-depth tutor explanations).
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-100">
          <span className="text-xs font-bold text-slate-800 block mb-1">📄 1-Click TXT &amp; Clipboard Export</span>
          <p className="text-[11px] text-slate-500 leading-normal">
            Copy individual solutions or download the complete solved document for studying.
          </p>
        </div>
      </div>
    </div>
  );
}
