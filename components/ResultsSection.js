'use client';

import React, { useState } from 'react';
import {
  Copy,
  Check,
  Download,
  RotateCcw,
  Sparkles,
  AlertCircle,
  FileText,
  Sliders,
  CheckCircle2,
} from 'lucide-react';
import MarkdownViewer from './MarkdownViewer';

export default function ResultsSection({
  answers,
  totalQuestions,
  answerLength,
  onRegenerate,
  onReset,
  onShowToast,
  isGenerating,
}) {
  const [copiedId, setCopiedId] = useState(null);
  const [allCopied, setAllCopied] = useState(false);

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
          `QUESTION ${index + 1}:\n${item.question}\n\nANSWER:\n${item.answer}\n\n` +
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
            `QUESTION ${idx + 1}:\n${item.question}\n\n` +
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

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 animate-slide-up">
      {/* Top Banner & Batch Actions */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-100 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>AI Generation Complete</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Verified Solutions &amp; Answers
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Processed {answers.length} of {totalQuestions} questions with Google Gemini ({answerLength} depth)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <button
            onClick={handleCopyAll}
            className="flex-1 md:flex-initial px-4 py-2.5 rounded-2xl bg-purpleBrand-50 hover:bg-purpleBrand-100 text-purpleBrand-700 text-xs font-bold transition flex items-center justify-center space-x-1.5 border border-purpleBrand-200 shadow-xs"
          >
            {allCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{allCopied ? 'All Copied' : 'Copy All Answers'}</span>
          </button>

          <button
            onClick={handleDownloadTxt}
            className="flex-1 md:flex-initial px-5 py-2.5 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white text-xs font-bold transition flex items-center justify-center space-x-1.5 shadow-sm hover:shadow-md"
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

      {/* Answer Cards */}
      <div className="space-y-6">
        {answers.map((item, index) => {
          const isError = item.status === 'error';
          const isCopied = copiedId === item.id;

          return (
            <div
              key={item.id || index}
              className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-card-hover transition-all duration-300 overflow-hidden"
            >
              {/* Question Header Card */}
              <div className="bg-gradient-to-r from-sky-50/70 via-purpleBrand-50/30 to-white p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between gap-4">
                <div className="flex items-start space-x-3.5">
                  <span className="min-w-8 h-8 px-2 rounded-xl bg-gradient-to-tr from-sky-500 via-indigo-600 to-purpleBrand-600 text-white font-extrabold text-xs flex items-center justify-center flex-shrink-0 shadow-xs mt-0.5">
                    {item.question_number || index + 1}
                  </span>
                  <div>
                    <div className="flex items-center space-x-2 mb-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-purpleBrand-700">
                        Question {item.question_number || index + 1}
                      </span>
                      {item.answer_type && (
                        <span className="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded bg-sky-100 text-sky-800">
                          {item.answer_type}
                        </span>
                      )}
                    </div>
                    <h4 className="text-base font-extrabold text-slate-900 leading-snug">
                      {item.question}
                    </h4>
                  </div>
                </div>

                {/* Copy single answer button */}
                <button
                  onClick={() => handleCopySingle(item.id, `Question: ${item.question}\n\nAnswer:\n${item.answer}`)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 flex-shrink-0 border ${
                    isCopied
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200 shadow-xs'
                  }`}
                  title="Copy question and answer"
                >
                  {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                  <span className="hidden sm:inline">{isCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              {/* Answer Body */}
              <div className="p-6 sm:p-7">
                <div className="flex items-center space-x-2 mb-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
                  <span>AI Generated Answer</span>
                  {item.modelUsed && (
                    <span className="text-[10px] font-mono bg-purpleBrand-50 text-purpleBrand-700 border border-purpleBrand-200/60 px-2 py-0.5 rounded-md lowercase">
                      {item.modelUsed}
                    </span>
                  )}
                </div>

                {isError ? (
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
            </div>
          );
        })}
      </div>
    </div>
  );
}
