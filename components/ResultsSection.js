'use client';

import React, { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  Download,
  RotateCcw,
  RefreshCw,
  AlertCircle,
  FileText,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Loader2,
  Navigation,
} from 'lucide-react';
import MarkdownViewer from './MarkdownViewer';
import { generateAnswersPdf } from '@/lib/pdfGenerator';

export default function ResultsSection({
  answers,
  totalQuestions,
  answerLength,
  onRegenerate,
  onRegenerateSingle,
  onReset,
  onShowToast,
  isGenerating,
}) {
  const [copiedId, setCopiedId] = useState(null);
  const [allCopied, setAllCopied] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [regeneratingIndices, setRegeneratingIndices] = useState({});
  const [collapsedMap, setCollapsedMap] = useState({});
  const [activeNavIndex, setActiveNavIndex] = useState(0);

  // Reset collapsed state when answers array length changes
  useEffect(() => {
    setCollapsedMap({});
    setActiveNavIndex(0);
  }, [answers?.length]);

  const allCollapsed =
    answers && answers.length > 0 && answers.every((_, idx) => Boolean(collapsedMap[idx]));

  const toggleCardCollapse = (index) => {
    setCollapsedMap((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const toggleExpandCollapseAll = () => {
    if (allCollapsed) {
      setCollapsedMap({});
    } else {
      const next = {};
      answers.forEach((_, idx) => {
        next[idx] = true;
      });
      setCollapsedMap(next);
    }
  };

  const scrollToQuestion = (index) => {
    setActiveNavIndex(index);
    // Automatically expand the card if collapsed
    if (collapsedMap[index]) {
      setCollapsedMap((prev) => ({ ...prev, [index]: false }));
    }
    const el = document.getElementById(`question-card-${index}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopySingle = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    onShowToast({ type: 'success', message: 'Answer copied to clipboard!' });
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  const handleCopyAll = () => {
    if (!answers || answers.length === 0) return;

    const fullText = answers
      .map(
        (item, index) =>
          `QUESTION ${item.question_number || index + 1}:\n${item.question}\n\nANSWER:\n${item.answer}\n\n` +
          '---------------------------------------------------\n'
      )
      .join('\n');

    navigator.clipboard.writeText(fullText);
    setAllCopied(true);
    onShowToast({ type: 'success', message: 'All answers copied to clipboard!' });
    setTimeout(() => {
      setAllCopied(false);
    }, 2000);
  };

  const handleDownloadTxt = () => {
    if (!answers || answers.length === 0) return;

    const content =
      `===================================================\n` +
      `AI PDF QUESTION ANSWERING SYSTEM (PDF AI)\n` +
      `Powered by Google Gemini AI\n` +
      `Date: ${new Date().toLocaleString()}\n` +
      `Answer Depth: ${answerLength.toUpperCase()}\n` +
      `Total Questions: ${answers.length}\n` +
      `===================================================\n\n` +
      answers
        .map(
          (item, idx) =>
            `QUESTION ${item.question_number || idx + 1}:\n${item.question}\n\n` +
            `ANSWER:\n${item.answer}\n\n` +
            `===================================================\n`
        )
        .join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `PDF_AI_Answers_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    onShowToast({ type: 'success', message: 'Answers downloaded as TXT file!' });
  };

  const handleDownloadPdf = async () => {
    if (!answers || answers.length === 0 || isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      await generateAnswersPdf(answers, answerLength);
      onShowToast({ type: 'success', message: 'Answers exported as PDF!' });
    } catch (err) {
      console.error('PDF export error:', err);
      onShowToast({ type: 'error', message: 'Failed to generate PDF file.' });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleRegenerateItem = async (index) => {
    if (!onRegenerateSingle || regeneratingIndices[index]) return;
    setRegeneratingIndices((prev) => ({ ...prev, [index]: true }));
    // Ensure card is expanded so user sees the updated answer
    setCollapsedMap((prev) => ({ ...prev, [index]: false }));
    try {
      await onRegenerateSingle(index);
    } finally {
      setRegeneratingIndices((prev) => ({ ...prev, [index]: false }));
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-5 animate-slide-up">
      {/* Top Banner & Batch Actions */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-100 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>AI Generation Complete</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Verified Solutions &amp; Answers
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Processed {answers.length} of {totalQuestions} questions with Google Gemini ({answerLength} mode)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <button
            onClick={handleCopyAll}
            className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-2xl bg-purpleBrand-50 hover:bg-purpleBrand-100 text-purpleBrand-700 text-xs font-bold transition flex items-center justify-center space-x-1.5 border border-purpleBrand-200 shadow-xs"
          >
            {allCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{allCopied ? 'All Copied' : 'Copy All'}</span>
          </button>

          <button
            onClick={handleDownloadPdf}
            disabled={isExportingPdf}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white text-xs font-bold transition flex items-center justify-center space-x-1.5 shadow-sm hover:shadow-md disabled:opacity-60"
          >
            {isExportingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileText className="w-4 h-4" />
            )}
            <span>{isExportingPdf ? 'Exporting...' : 'Download PDF'}</span>
          </button>

          <button
            onClick={handleDownloadTxt}
            className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-2xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold transition flex items-center justify-center space-x-1.5 border border-sky-200 shadow-xs"
          >
            <Download className="w-4 h-4" />
            <span>Download TXT</span>
          </button>

          <button
            onClick={onReset}
            className="px-3.5 py-2.5 rounded-2xl text-slate-600 hover:bg-slate-100 text-xs font-bold transition flex items-center space-x-1 border border-slate-200"
            title="Start fresh with a new document"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New PDF</span>
          </button>
        </div>
      </div>

      {/* Question Navigation Pills & Global Expand/Collapse Bar */}
      {answers.length > 0 && (
        <div className="bg-white/95 backdrop-blur-md rounded-2xl p-3.5 sm:px-5 border border-slate-100 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sticky top-16 z-20">
          <div className="flex items-center space-x-2 overflow-x-auto max-w-full pb-1 sm:pb-0">
            <span className="flex items-center space-x-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex-shrink-0 mr-1">
              <Navigation className="w-3 h-3 text-purpleBrand-500" />
              <span className="hidden sm:inline">Jump to:</span>
            </span>
            <div className="flex items-center space-x-1.5">
              {answers.map((item, idx) => {
                const isActive = activeNavIndex === idx;
                const isErr = item.status === 'error';
                return (
                  <button
                    key={idx}
                    onClick={() => scrollToQuestion(idx)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all flex-shrink-0 border ${
                      isErr
                        ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                        : isActive
                        ? 'bg-gradient-to-r from-sky-500 to-purpleBrand-600 text-white border-transparent shadow-xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-sky-50 hover:text-brand-700 hover:border-sky-200'
                    }`}
                    title={`Jump to Question ${item.question_number || idx + 1}`}
                  >
                    Q{item.question_number || idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            onClick={toggleExpandCollapseAll}
            className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-bold border border-slate-200 transition flex items-center space-x-1.5 flex-shrink-0 self-end sm:self-auto"
          >
            <ChevronsUpDown className="w-3.5 h-3.5 text-purpleBrand-600" />
            <span>{allCollapsed ? 'Expand All' : 'Collapse All'}</span>
          </button>
        </div>
      )}

      {/* Answer Cards */}
      <div className="space-y-5">
        {answers.map((item, index) => {
          const isError = item.status === 'error';
          const isCopied = copiedId === (item.id || index);
          const isCollapsed = Boolean(collapsedMap[index]);
          const isRegenerating = Boolean(regeneratingIndices[index]);

          return (
            <div
              key={item.id || index}
              id={`question-card-${index}`}
              className="scroll-mt-32 bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-card-hover transition-all duration-300 overflow-hidden"
            >
              {/* Question Header Card */}
              <div
                onClick={() => toggleCardCollapse(index)}
                className="cursor-pointer bg-gradient-to-r from-sky-50/70 via-purpleBrand-50/30 to-white p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between gap-4 select-none"
              >
                <div className="flex items-start space-x-3.5 flex-1 min-w-0">
                  <span className="min-w-8 h-8 px-2 rounded-xl bg-gradient-to-tr from-sky-500 via-indigo-600 to-purpleBrand-600 text-white font-extrabold text-xs flex items-center justify-center flex-shrink-0 shadow-xs mt-0.5">
                    {item.question_number || index + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-purpleBrand-700">
                        Question {item.question_number || index + 1}
                      </span>
                      {item.answer_type && (
                        <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-sky-100 text-sky-800">
                          {item.answer_type}
                        </span>
                      )}
                    </div>
                    <h4 className="text-base font-extrabold text-slate-900 leading-snug">
                      {item.question}
                    </h4>
                  </div>
                </div>

                {/* Card Action Buttons (Stop propagation so clicks don't collapse card) */}
                <div
                  className="flex items-center space-x-1.5 flex-shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Regenerate individual answer button */}
                  {onRegenerateSingle && (
                    <button
                      onClick={() => handleRegenerateItem(index)}
                      disabled={isRegenerating || isGenerating}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 border bg-white hover:bg-purpleBrand-50 text-purpleBrand-700 border-slate-200 hover:border-purpleBrand-200 shadow-xs disabled:opacity-50"
                      title="Regenerate this answer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin text-purpleBrand-600' : ''}`}
                      />
                      <span className="hidden md:inline">
                        {isRegenerating ? 'Regenerating...' : 'Regenerate'}
                      </span>
                    </button>
                  )}

                  {/* Copy single answer button */}
                  <button
                    onClick={() =>
                      handleCopySingle(
                        item.id || index,
                        `Question: ${item.question}\n\nAnswer:\n${item.answer}`
                      )
                    }
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 border ${
                      isCopied
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200 shadow-xs'
                    }`}
                    title="Copy question and answer"
                  >
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    <span className="hidden sm:inline">{isCopied ? 'Copied' : 'Copy'}</span>
                  </button>

                  {/* Collapse / Expand toggle */}
                  <button
                    onClick={() => toggleCardCollapse(index)}
                    className="p-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-500 border border-slate-200 shadow-xs transition"
                    title={isCollapsed ? 'Expand answer' : 'Collapse answer'}
                  >
                    {isCollapsed ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronUp className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Answer Body (Collapsible) */}
              {!isCollapsed && (
                <div className="p-6 sm:p-7">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <span
                        className={`w-2 h-2 rounded-full inline-block ${
                          isRegenerating ? 'bg-amber-500 animate-ping' : 'bg-emerald-500 animate-pulse'
                        }`}
                      />
                      <span>{isRegenerating ? 'Regenerating Answer...' : 'AI Generated Answer'}</span>
                      {item.modelUsed && (
                        <span className="text-[10px] font-mono bg-purpleBrand-50 text-purpleBrand-700 border border-purpleBrand-200/60 px-2 py-0.5 rounded-md lowercase">
                          {item.modelUsed}
                        </span>
                      )}
                    </div>
                  </div>

                  {isRegenerating ? (
                    <div className="py-8 flex flex-col items-center justify-center text-center space-y-3 bg-slate-50/70 rounded-2xl border border-slate-100">
                      <Loader2 className="w-6 h-6 text-purpleBrand-600 animate-spin" />
                      <p className="text-xs font-semibold text-slate-500">
                        Crafting a fresh answer with Google Gemini...
                      </p>
                    </div>
                  ) : isError ? (
                    <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-2xl text-sm flex items-start space-x-3">
                      <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">Answer Generation Failed</p>
                        <p className="text-xs text-rose-700 mt-1">{item.answer}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-slate-800 leading-relaxed">
                      <MarkdownViewer content={item.answer} />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
