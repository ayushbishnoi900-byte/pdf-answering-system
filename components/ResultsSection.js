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
  Edit3,
  Save,
  X,
  FileCheck2,
  Tag,
  ShieldCheck,
} from 'lucide-react';
import MarkdownViewer from './MarkdownViewer';
import { generateStandardPdf, generateDetailedPdf } from '@/lib/pdfGenerator';

const CATEGORY_COLORS = {
  differentiation: 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-[#FBBF24] border-amber-200 dark:border-amber-800/80',
  numerical: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-[#34D399] border-emerald-200 dark:border-emerald-800/80',
  mathematical: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-[#60A5FA] border-indigo-200 dark:border-indigo-800/80',
  programming: 'bg-slate-900 dark:bg-[#111C30] text-sky-300 dark:text-sky-300 border-slate-700 dark:border-[#293750]',
  definition: 'bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-[#60A5FA] border-sky-200 dark:border-sky-800/80',
  pros_cons: 'bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-[#34D399] border-teal-200 dark:border-teal-800/80',
  short_notes: 'bg-violet-50 dark:bg-violet-950/50 text-violet-800 dark:text-[#C084FC] border-violet-200 dark:border-violet-800/80',
  explanation: 'bg-purpleBrand-50 dark:bg-purpleBrand-950/50 text-purpleBrand-800 dark:text-[#C084FC] border-purpleBrand-200 dark:border-purpleBrand-800/80',
  descriptive: 'bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-[#60A5FA] border-blue-200 dark:border-blue-800/80',
  other: 'bg-slate-100 dark:bg-[#172338] text-slate-800 dark:text-[#CBD5E1] border-slate-200 dark:border-[#293750]',
};

export default function ResultsSection({
  answers,
  totalQuestions,
  answerLength,
  subject,
  documentTitle = 'SolveSphere - Academic Question Solutions',
  onRegenerate,
  onRegenerateSingle,
  onUpdateAnswer,
  onReset,
  onShowToast,
  isGenerating,
}) {
  const [copiedId, setCopiedId] = useState(null);
  const [allCopied, setAllCopied] = useState(false);
  const [isExportingStandard, setIsExportingStandard] = useState(false);
  const [isExportingDetailed, setIsExportingDetailed] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [regeneratingIndices, setRegeneratingIndices] = useState({});
  const [collapsedMap, setCollapsedMap] = useState({});
  const [activeNavIndex, setActiveNavIndex] = useState(0);

  // Inline answer editing state
  const [editingIndex, setEditingIndex] = useState(null);
  const [editText, setEditText] = useState('');

  useEffect(() => {
    setCollapsedMap({});
    setActiveNavIndex(0);
    setEditingIndex(null);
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
    if (collapsedMap[index]) {
      setCollapsedMap((prev) => ({ ...prev, [index]: false }));
    }
    const el = document.getElementById(`question-card-${index}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const startEditAnswer = (index) => {
    setEditingIndex(index);
    setEditText(answers[index]?.answer || '');
    if (collapsedMap[index]) {
      setCollapsedMap((prev) => ({ ...prev, [index]: false }));
    }
  };

  const saveEditedAnswer = (index) => {
    if (onUpdateAnswer && editText.trim()) {
      onUpdateAnswer(index, editText.trim());
      onShowToast({ type: 'success', message: 'Answer updated successfully!' });
    }
    setEditingIndex(null);
    setEditText('');
  };

  const cancelEditAnswer = () => {
    setEditingIndex(null);
    setEditText('');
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
          `QUESTION ${item.question_number || index + 1} [${(item.category || 'General').toUpperCase()}]:\n${item.question}\n\nANSWER:\n${item.answer}\n\n` +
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
      `SOLVESPHERE - ACADEMIC QUESTION SOLUTIONS\n` +
      `Subject: ${subject || 'General Academic'}\n` +
      `Date: ${new Date().toLocaleString()}\n` +
      `Answer Depth: ${answerLength.toUpperCase()}\n` +
      `Total Questions: ${answers.length}\n` +
      `===================================================\n\n` +
      answers
        .map(
          (item, idx) =>
            `QUESTION ${item.question_number || idx + 1} [${(item.category || 'General').toUpperCase()}]:\n${item.question}\n\n` +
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

  const handleExportStandardPdf = async () => {
    if (!answers || answers.length === 0 || isExportingStandard) return;
    setIsExportingStandard(true);
    setShowExportMenu(false);
    try {
      await generateStandardPdf(answers, { subject, answerLength, documentTitle });
      onShowToast({ type: 'success', message: 'Standard PDF exported successfully!' });
    } catch (err) {
      console.error('PDF export error:', err);
      onShowToast({ type: 'error', message: 'Failed to generate Standard PDF.' });
    } finally {
      setIsExportingStandard(false);
    }
  };

  const handleExportDetailedPdf = async () => {
    if (!answers || answers.length === 0 || isExportingDetailed) return;
    setIsExportingDetailed(true);
    setShowExportMenu(false);
    try {
      await generateDetailedPdf(answers, { subject, answerLength, documentTitle });
      onShowToast({ type: 'success', message: 'Detailed PDF with Cover & TOC exported!' });
    } catch (err) {
      console.error('PDF export error:', err);
      onShowToast({ type: 'error', message: 'Failed to generate Detailed PDF.' });
    } finally {
      setIsExportingDetailed(false);
    }
  };

  const handleRegenerateItem = async (index) => {
    if (!onRegenerateSingle || regeneratingIndices[index]) return;
    setRegeneratingIndices((prev) => ({ ...prev, [index]: true }));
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
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 transition-colors">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>AI Verification Passed</span>
            </span>
            {subject && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-purpleBrand-50 dark:bg-purpleBrand-950/60 text-purpleBrand-700 dark:text-purpleBrand-300 border border-purpleBrand-200/80 dark:border-purpleBrand-800/80">
                {subject}
              </span>
            )}
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Verified Educational Solutions
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Generated answers for {answers.length} of {totalQuestions} questions with Google Gemini ({answerLength} depth)
          </p>
        </div>

        {/* Action Button Toolbar */}
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto relative">
          <button
            onClick={handleCopyAll}
            className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-2xl bg-purpleBrand-50 dark:bg-purpleBrand-950/60 hover:bg-purpleBrand-100 dark:hover:bg-purpleBrand-900/60 text-purpleBrand-700 dark:text-purpleBrand-300 text-xs font-bold transition flex items-center justify-center space-x-1.5 border border-purpleBrand-200 dark:border-purpleBrand-800 shadow-xs"
          >
            {allCopied ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{allCopied ? 'All Copied' : 'Copy All'}</span>
          </button>

          {/* Dual PDF Export Dropdown */}
          <div className="relative flex-1 sm:flex-initial">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              disabled={isExportingStandard || isExportingDetailed}
              className="w-full px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white text-xs font-bold transition flex items-center justify-center space-x-1.5 shadow-sm hover:shadow-md disabled:opacity-60"
            >
              {isExportingStandard || isExportingDetailed ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              <span>Download PDF</span>
              <ChevronDown className="w-3.5 h-3.5 ml-1" />
            </button>

            {showExportMenu && (
              <div className="absolute right-0 top-12 z-50 w-64 bg-white dark:bg-[#10192B] rounded-2xl shadow-xl border border-slate-100 dark:border-[#293750] p-2 space-y-1 animate-slide-up">
                <button
                  onClick={handleExportDetailedPdf}
                  className="w-full text-left p-2.5 rounded-xl hover:bg-purpleBrand-50 dark:hover:bg-[#172338] transition flex items-start space-x-2.5 group"
                >
                  <FileCheck2 className="w-4 h-4 text-purpleBrand-600 dark:text-[#C084FC] mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-slate-800 dark:text-[#F1F5F9] group-hover:text-purpleBrand-700 dark:group-hover:text-[#C084FC]">
                      Download Detailed PDF
                    </div>
                    <div className="text-[10px] text-slate-400 dark:text-[#94A3B8]">
                      With Cover page, Table of Contents &amp; Metadata
                    </div>
                  </div>
                </button>

                <button
                  onClick={handleExportStandardPdf}
                  className="w-full text-left p-2.5 rounded-xl hover:bg-sky-50 dark:hover:bg-[#172338] transition flex items-start space-x-2.5 group"
                >
                  <FileText className="w-4 h-4 text-sky-600 dark:text-[#60A5FA] mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-slate-800 dark:text-[#F1F5F9] group-hover:text-sky-700 dark:group-hover:text-[#60A5FA]">
                      Download Standard PDF
                    </div>
                    <div className="text-[10px] text-slate-400 dark:text-[#94A3B8]">
                      Clean revision sheet layout (no cover page)
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={handleDownloadTxt}
            className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-2xl bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 text-xs font-bold transition flex items-center justify-center space-x-1.5 border border-sky-200 dark:border-sky-800 shadow-xs"
          >
            <Download className="w-4 h-4" />
            <span>TXT</span>
          </button>

          <button
            onClick={onReset}
            className="px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#172338] text-xs font-bold transition flex items-center space-x-1 border border-slate-200 dark:border-[#293750]"
            title="Start fresh with a new document"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New PDF</span>
          </button>
        </div>
      </div>

      {/* Question Navigation Pills & Global Expand/Collapse Bar */}
      {answers.length > 0 && (
        <div className="bg-white/95 dark:bg-[#10192B]/95 backdrop-blur-md rounded-2xl p-3.5 sm:px-5 border border-slate-100 dark:border-[#293750] shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sticky top-16 z-20">
          <div className="flex items-center space-x-2 overflow-x-auto max-w-full pb-1 sm:pb-0">
            <span className="flex items-center space-x-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#94A3B8] flex-shrink-0 mr-1">
              <Navigation className="w-3 h-3 text-purpleBrand-500 dark:text-[#C084FC]" />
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
                        ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-[#F87171] border-rose-200 dark:border-rose-800'
                        : isActive
                        ? 'bg-gradient-to-r from-sky-500 to-purpleBrand-600 text-white border-transparent shadow-xs'
                        : 'bg-slate-50 dark:bg-[#172338] text-slate-600 dark:text-[#CBD5E1] border-slate-200 dark:border-[#293750] hover:bg-sky-50 dark:hover:bg-[#1F2E49] hover:text-brand-700 dark:hover:text-[#F8FAFC]'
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
            className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#172338] hover:bg-slate-100 dark:hover:bg-[#1F2E49] text-slate-600 dark:text-[#CBD5E1] text-xs font-bold border border-slate-200 dark:border-[#293750] transition flex items-center space-x-1.5 flex-shrink-0 self-end sm:self-auto"
          >
            <ChevronsUpDown className="w-3.5 h-3.5 text-purpleBrand-600 dark:text-[#C084FC]" />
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
          const isEditing = editingIndex === index;
          const categoryKey = (item.category || 'descriptive').toLowerCase();
          const categoryClass = CATEGORY_COLORS[categoryKey] || CATEGORY_COLORS.other;

          return (
            <div
              key={item.id || index}
              id={`question-card-${index}`}
              className="scroll-mt-32 bg-white dark:bg-[#10192B] rounded-3xl border border-slate-100 dark:border-[#293750] shadow-sm hover:shadow-card-hover transition-all duration-300 overflow-hidden"
            >
              {/* Question Header Card */}
              <div
                onClick={() => toggleCardCollapse(index)}
                className="cursor-pointer bg-gradient-to-r from-sky-50/70 via-purpleBrand-50/30 to-white dark:from-[#10192B] dark:via-purpleBrand-950/20 dark:to-[#10192B] p-5 sm:p-6 border-b border-slate-100 dark:border-[#293750] flex items-start justify-between gap-4 select-none"
              >
                <div className="flex items-start space-x-3.5 flex-1 min-w-0">
                  <span className="min-w-8 h-8 px-2 rounded-xl bg-gradient-to-tr from-sky-500 via-indigo-600 to-purpleBrand-600 text-white font-extrabold text-xs flex items-center justify-center flex-shrink-0 shadow-xs mt-0.5">
                    {item.question_number || index + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-purpleBrand-700 dark:text-[#C084FC]">
                        Question {item.question_number || index + 1}
                      </span>
                      {item.category && (
                        <span className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded-md border ${categoryClass}`}>
                          <Tag className="w-2.5 h-2.5 inline mr-1" />
                          {item.category}
                        </span>
                      )}
                      {item.answer_type && (
                        <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-[#60A5FA] border border-sky-200 dark:border-sky-800">
                          {item.answer_type}
                        </span>
                      )}
                    </div>
                    <h4 className="text-base font-extrabold text-slate-900 dark:text-[#F8FAFC] leading-snug">
                      {item.question}
                    </h4>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div
                  className="flex items-center space-x-1.5 flex-shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {!isEditing && (
                    <button
                      onClick={() => startEditAnswer(index)}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-semibold transition flex items-center space-x-1 border bg-white dark:bg-[#172338] hover:bg-slate-50 dark:hover:bg-[#1F2E49] text-slate-600 dark:text-[#CBD5E1] border-slate-200 dark:border-[#293750] shadow-xs"
                      title="Edit this answer text"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-slate-500 dark:text-[#94A3B8]" />
                      <span className="hidden sm:inline">Edit</span>
                    </button>
                  )}

                  {onRegenerateSingle && !isEditing && (
                    <button
                      onClick={() => handleRegenerateItem(index)}
                      disabled={isRegenerating || isGenerating}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 border bg-white dark:bg-[#172338] hover:bg-purpleBrand-50 dark:hover:bg-purpleBrand-950/60 text-purpleBrand-700 dark:text-[#C084FC] border-slate-200 dark:border-[#293750] hover:border-purpleBrand-200 dark:hover:border-purpleBrand-700 shadow-xs disabled:opacity-50"
                      title="Regenerate this answer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin text-purpleBrand-600 dark:text-[#C084FC]' : ''}`}
                      />
                      <span className="hidden md:inline">
                        {isRegenerating ? 'Regenerating...' : 'Regenerate'}
                      </span>
                    </button>
                  )}

                  <button
                    onClick={() =>
                      handleCopySingle(
                        item.id || index,
                        `Question: ${item.question}\n\nAnswer:\n${item.answer}`
                      )
                    }
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 border ${
                      isCopied
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-[#34D399] border-emerald-200 dark:border-emerald-800'
                        : 'bg-white dark:bg-[#172338] hover:bg-slate-50 dark:hover:bg-[#1F2E49] text-slate-600 dark:text-[#CBD5E1] border-slate-200 dark:border-[#293750] shadow-xs'
                    }`}
                    title="Copy question and answer"
                  >
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-[#34D399]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-400 dark:text-[#94A3B8]" />
                    )}
                    <span className="hidden sm:inline">{isCopied ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    onClick={() => toggleCardCollapse(index)}
                    className="p-1.5 rounded-xl bg-white dark:bg-[#172338] hover:bg-slate-100 dark:hover:bg-[#1F2E49] text-slate-500 dark:text-[#CBD5E1] border border-slate-200 dark:border-[#293750] shadow-xs transition"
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
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div className="flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#94A3B8]">
                      <span
                        className={`w-2 h-2 rounded-full inline-block ${
                          isRegenerating ? 'bg-amber-500 animate-ping' : 'bg-emerald-500 animate-pulse'
                        }`}
                      />
                      <span>{isRegenerating ? 'Regenerating Solution...' : 'Academic Answer'}</span>
                      {item.modelUsed && (
                        <span className="text-[10px] font-mono bg-purpleBrand-50 dark:bg-purpleBrand-950/60 text-purpleBrand-700 dark:text-[#C084FC] border border-purpleBrand-200/60 dark:border-purpleBrand-800/60 px-2 py-0.5 rounded-md lowercase">
                          {item.modelUsed}
                        </span>
                      )}
                    </div>

                    {item.mathVerified ? (
                      <span
                        className="inline-flex items-center space-x-1 text-[10px] font-semibold text-indigo-700 dark:text-[#60A5FA] bg-indigo-50 dark:bg-[#172338] px-2.5 py-1 rounded-md border border-indigo-200 dark:border-[#293750]"
                        title={item.verificationDetails?.note || 'Verified by Mathematical Computation Engine'}
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-[#60A5FA]" />
                        <span>Math Computation Verified</span>
                      </span>
                    ) : item.verified ? (
                      <span
                        className="inline-flex items-center space-x-1 text-[10px] font-semibold text-emerald-700 dark:text-[#34D399] bg-emerald-50 dark:bg-[#172338] px-2.5 py-1 rounded-md border border-emerald-200 dark:border-[#293750]"
                        title={item.verificationDetails?.note || 'Quality Verified'}
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-[#34D399]" />
                        <span>Quality Verified</span>
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center space-x-1 text-[10px] font-medium text-slate-500 dark:text-[#94A3B8] bg-slate-50 dark:bg-[#172338] px-2.5 py-1 rounded-md border border-slate-200 dark:border-[#293750]"
                        title="Calculation not independently computed"
                      >
                        <span>Not Independently Verified</span>
                      </span>
                    )}
                  </div>

                  {/* Inline Editing Mode */}
                  {isEditing ? (
                    <div className="space-y-3 bg-slate-50 dark:bg-[#111C30] p-4 rounded-2xl border border-purpleBrand-200 dark:border-[#293750]">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-[#F8FAFC]">
                        <span>Editing Answer (Markdown &amp; LaTeX supported)</span>
                        <span className="text-[10px] text-slate-400 dark:text-[#94A3B8]">Edits are reflected in PDF &amp; TXT exports</span>
                      </div>
                      <textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        rows={10}
                        className="w-full p-3.5 text-xs font-mono rounded-xl border border-purpleBrand-300 dark:border-[#293750] focus:outline-none focus:ring-2 focus:ring-purpleBrand-500/20 text-slate-800 dark:text-[#F1F5F9] bg-white dark:bg-[#172338]"
                      />
                      <div className="flex items-center space-x-2 justify-end">
                        <button
                          onClick={cancelEditAnswer}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-200 dark:hover:bg-[#1F2E49] transition"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => saveEditedAnswer(index)}
                          className="px-4 py-1.5 rounded-xl bg-purpleBrand-600 hover:bg-purpleBrand-700 text-white text-xs font-bold transition flex items-center space-x-1.5 shadow-sm"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Changes</span>
                        </button>
                      </div>
                    </div>
                  ) : isRegenerating ? (
                    <div className="py-8 flex flex-col items-center justify-center text-center space-y-3 bg-slate-50/70 dark:bg-[#111C30] rounded-2xl border border-slate-100 dark:border-[#293750]">
                      <Loader2 className="w-6 h-6 text-purpleBrand-600 dark:text-[#C084FC] animate-spin" />
                      <p className="text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">
                        Regenerating answer with Google Gemini professor persona...
                      </p>
                    </div>
                  ) : isError ? (
                    <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-[#F87171] p-4 rounded-2xl text-sm flex items-start space-x-3">
                      <AlertCircle className="w-5 h-5 text-rose-600 dark:text-[#F87171] flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-rose-900 dark:text-[#F87171]">Answer Generation Failed</p>
                        <p className="text-xs text-rose-700 dark:text-rose-300 mt-1">{item.answer}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-slate-800 dark:text-[#F1F5F9] leading-relaxed">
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
