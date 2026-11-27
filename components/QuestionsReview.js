'use client';

import React, { useState } from 'react';
import {
  ListOrdered,
  Plus,
  Trash2,
  Sparkles,
  ArrowLeft,
  Sliders,
  HelpCircle,
  Edit2,
  Check,
  Zap,
  GraduationCap,
  BookOpen,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Bookmark,
  Layers,
  Eye,
  EyeOff,
  Award,
  Calendar,
  FileCheck2,
  FolderTree,
} from 'lucide-react';
import PdfViewer from './PdfViewer';

const ACADEMIC_SUBJECTS = [
  'Discrete Mathematics',
  'Computer Science & AI',
  'Software Engineering',
  'Mathematics & Statistics',
  'Physics & Engineering',
  'Electrical & Electronics',
  'Business & Economics',
  'Chemistry & Life Sciences',
  'General Academic',
];

export default function QuestionsReview({
  file,
  questions,
  setQuestions,
  documentTitle,
  setDocumentTitle,
  documentMetadata = null,
  headings = [],
  instructions = [],
  validation = null,
  answerLength,
  setAnswerLength,
  subject,
  setSubject,
  onGenerateAnswers,
  onBackToUpload,
  isGenerating,
}) {
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newQuestionPage, setNewQuestionPage] = useState(1);
  const [newQuestionSection, setNewQuestionSection] = useState('PART A');
  const [editingIndex, setEditingIndex] = useState(null);
  const [editText, setEditText] = useState('');
  const [editNumber, setEditNumber] = useState('');
  const [isCustomSubject, setIsCustomSubject] = useState(false);

  // Split-screen & Mobile tab state
  const [showPdfViewer, setShowPdfViewer] = useState(true);
  const [mobileTab, setMobileTab] = useState('review'); // 'viewer' | 'review'
  const [viewerJumpPage, setViewerJumpPage] = useState(1);

  // Original questions snapshot for "Restore Original" feature
  const [originalQuestions] = useState([...questions]);

  const handleAddQuestion = (e) => {
    e.preventDefault();
    if (!newQuestionText.trim()) return;

    const nextId = questions.length + 1;
    const newQ = {
      id: nextId,
      question_number: String(nextId),
      question: newQuestionText.trim(),
      source_page: parseInt(newQuestionPage, 10) || 1,
      section: newQuestionSection,
      category: 'descriptive',
      subquestions: [],
    };

    setQuestions([...questions, newQ]);
    setNewQuestionText('');
  };

  const handleRemoveQuestion = (index) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const startEdit = (index) => {
    setEditingIndex(index);
    const item = questions[index];
    setEditText(typeof item === 'string' ? item : item.question);
    setEditNumber(typeof item === 'string' ? String(index + 1) : item.question_number || String(index + 1));
  };

  const saveEdit = (index) => {
    if (!editText.trim()) return;
    const updated = [...questions];
    const item = updated[index];

    if (typeof item === 'string') {
      updated[index] = editText.trim();
    } else {
      updated[index] = {
        ...item,
        question_number: editNumber.trim() || item.question_number,
        question: editText.trim(),
      };
    }

    setQuestions(updated);
    setEditingIndex(null);
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setEditText('');
    setEditNumber('');
  };

  const handleRestoreOriginal = () => {
    setQuestions([...originalQuestions]);
    setEditingIndex(null);
  };

  const handleJumpToPdfPage = (page) => {
    setViewerJumpPage(page);
    setShowPdfViewer(true);
    setMobileTab('viewer');
  };

  const partAQuestions = questions.filter(q => q.section === 'PART A' || /^A\d+/i.test(q.question_number));
  const partBQuestions = questions.filter(q => q.section === 'PART B' || /^B\d+/i.test(q.question_number));
  const partCQuestions = questions.filter(q => q.section === 'PART C' || /^C\d+/i.test(q.question_number));
  const totalSubquestions = questions.reduce((sum, q) => sum + (q.subquestions?.length || 0), 0);

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 animate-slide-up">
      {/* Mobile Tab Switcher */}
      <div className="flex lg:hidden bg-slate-100 dark:bg-slate-900 p-1 rounded-2xl border border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setMobileTab('review')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition flex items-center justify-center space-x-1.5 ${
            mobileTab === 'review'
              ? 'bg-white dark:bg-slate-800 text-purpleBrand-700 dark:text-purpleBrand-300 shadow-xs'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <ListOrdered className="w-4 h-4" />
          <span>Review Questions ({questions.length})</span>
        </button>

        {file && (
          <button
            onClick={() => setMobileTab('viewer')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition flex items-center justify-center space-x-1.5 ${
              mobileTab === 'viewer'
                ? 'bg-white dark:bg-slate-800 text-purpleBrand-700 dark:text-purpleBrand-300 shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>PDF Preview</span>
          </button>
        )}
      </div>

      {/* Main Split Layout: Left PDF Viewer | Right Review Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Built-in PDF Viewer */}
        {file && (
          <div
            className={`${
              showPdfViewer ? 'lg:col-span-5' : 'hidden'
            } ${
              mobileTab === 'viewer' ? 'block' : 'hidden lg:block'
            } transition-all`}
          >
            <div className="sticky top-20 space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center space-x-1.5">
                  <FileText className="w-3.5 h-3.5 text-purpleBrand-500" />
                  <span>Original Document Preview</span>
                </span>
                <button
                  onClick={() => setShowPdfViewer(false)}
                  className="hidden lg:flex items-center space-x-1 text-[11px] font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  title="Collapse PDF Viewer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Hide Viewer</span>
                </button>
              </div>

              <PdfViewer
                file={file}
                jumpToPage={viewerJumpPage}
                className="w-full"
              />
            </div>
          </div>
        )}

        {/* Right Side: Questions Review & Structure Outline */}
        <div
          className={`${
            file && showPdfViewer ? 'lg:col-span-7' : 'lg:col-span-12'
          } ${
            mobileTab === 'review' ? 'block' : 'hidden lg:block'
          } space-y-5 transition-all`}
        >
          {/* Header Card: Document Information, Validation & Settings */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-7 border border-slate-100 dark:border-slate-800 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-3.5">
                <span className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-50 to-purpleBrand-100 dark:from-slate-800 dark:to-purpleBrand-950/80 border border-purpleBrand-200 dark:border-purpleBrand-800 text-purpleBrand-600 dark:text-purpleBrand-400 flex items-center justify-center font-bold shadow-xs">
                  <FileCheck2 className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-[#F8FAFC] flex items-center space-x-2">
                    <span>Review &amp; Confirm Extraction</span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purpleBrand-50 dark:bg-purpleBrand-950/60 text-purpleBrand-700 dark:text-[#C084FC] border border-purpleBrand-200 dark:border-purpleBrand-800">
                      {questions.length} Main Questions
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8] mt-0.5">
                    Sections, headings &amp; metadata are separated. Confirm questions before generating AI solutions.
                  </p>
                </div>
              </div>

              {/* Toggle Split PDF Viewer Button on Desktop */}
              {file && !showPdfViewer && (
                <button
                  onClick={() => setShowPdfViewer(true)}
                  className="px-3 py-1.5 rounded-xl bg-purpleBrand-50 dark:bg-[#172338] text-purpleBrand-700 dark:text-[#C084FC] border border-purpleBrand-200 dark:border-[#293750] text-xs font-semibold flex items-center space-x-1.5 hover:bg-purpleBrand-100 dark:hover:bg-[#1F2E49] transition"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Show PDF Viewer</span>
                </button>
              )}
            </div>

            {/* DOCUMENT INFORMATION (Separated from Questions) */}
            <div className="bg-slate-50 dark:bg-[#111C30] rounded-2xl p-4 border border-slate-200 dark:border-[#293750] space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-[#293750] pb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-[#F8FAFC] flex items-center space-x-1.5">
                  <Bookmark className="w-3.5 h-3.5 text-purpleBrand-500 dark:text-[#C084FC]" />
                  <span>Document Information</span>
                </span>
                <span className="text-[10px] font-semibold text-emerald-600 dark:text-[#34D399] bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                  Non-Question Metadata
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                {/* Document Title */}
                <div className="p-2.5 rounded-xl bg-white dark:bg-[#172338] border border-slate-200 dark:border-[#293750]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#94A3B8] block mb-0.5">
                    Title
                  </span>
                  <input
                    type="text"
                    value={documentTitle || ''}
                    onChange={(e) => setDocumentTitle?.(e.target.value)}
                    placeholder="Document Title"
                    className="w-full font-bold text-slate-800 dark:text-[#F1F5F9] bg-transparent border-none focus:outline-none p-0 text-xs truncate"
                  />
                </div>

                {/* Subject */}
                <div className="p-2.5 rounded-xl bg-white dark:bg-[#172338] border border-slate-200 dark:border-[#293750]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#94A3B8] block mb-0.5">
                    Subject
                  </span>
                  <span className="font-bold text-slate-800 dark:text-[#F1F5F9] truncate block">
                    {documentMetadata?.subject || subject || 'Discrete Mathematics'}
                  </span>
                </div>

                {/* Assignment / Exam Info */}
                <div className="p-2.5 rounded-xl bg-white dark:bg-[#172338] border border-slate-200 dark:border-[#293750]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#94A3B8] block mb-0.5">
                    Assignment / Exam
                  </span>
                  <span className="font-bold text-slate-800 dark:text-[#F1F5F9] truncate block">
                    {documentMetadata?.assignmentInfo || 'Assignment-1'}
                  </span>
                </div>

                {/* Total Marks */}
                <div className="p-2.5 rounded-xl bg-white dark:bg-[#172338] border border-slate-200 dark:border-[#293750]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#94A3B8] block mb-0.5">
                    Total Marks
                  </span>
                  <span className="font-bold text-purpleBrand-600 dark:text-[#C084FC] block">
                    {documentMetadata?.totalMarks ? `${documentMetadata.totalMarks} Marks` : '64 Marks'}
                  </span>
                </div>
              </div>
            </div>

            {/* PART A, PART B, PART C STRUCTURE BREAKDOWN */}
            {(partAQuestions.length > 0 || partBQuestions.length > 0 || partCQuestions.length > 0) && (
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-sky-50/70 via-indigo-50/40 to-purpleBrand-50/70 dark:from-slate-950/70 dark:via-purpleBrand-950/30 dark:to-slate-950/70 border border-purpleBrand-100 dark:border-purpleBrand-900/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-purpleBrand-900 dark:text-purpleBrand-300 flex items-center space-x-1.5">
                    <FolderTree className="w-3.5 h-3.5 text-purpleBrand-600" />
                    <span>Assignment Section Breakdown ({questions.length} Questions):</span>
                  </span>
                  {totalSubquestions > 0 && (
                    <span className="text-[10px] font-bold bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800">
                      {totalSubquestions} Subquestions Detected
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {/* Part A */}
                  <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-extrabold text-sky-700 dark:text-sky-300">PART A</span>
                      <span className="px-1.5 py-0.2 bg-sky-50 dark:bg-sky-950 text-sky-600 text-[10px] font-bold rounded">
                        {partAQuestions.length} Questions
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      {partAQuestions.map(q => q.question_number).join(', ') || 'None'}
                    </div>
                  </div>

                  {/* Part B */}
                  <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-extrabold text-indigo-700 dark:text-indigo-300">PART B</span>
                      <span className="px-1.5 py-0.2 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 text-[10px] font-bold rounded">
                        {partBQuestions.length} Questions
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      {partBQuestions.map(q => q.question_number).join(', ') || 'None'}
                    </div>
                  </div>

                  {/* Part C */}
                  <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-extrabold text-purpleBrand-700 dark:text-purpleBrand-300">PART C</span>
                      <span className="px-1.5 py-0.2 bg-purpleBrand-50 dark:bg-purpleBrand-950 text-purpleBrand-600 text-[10px] font-bold rounded">
                        {partCQuestions.length} Questions
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      {partCQuestions.map(q => q.question_number).join(', ') || 'None'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Detected Headings & Sections */}
            {headings && headings.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1">
                  <Layers className="w-3 h-3 text-sky-500" />
                  <span>Document Headings &amp; Units (Ignored in QA):</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {headings.slice(0, 8).map((h, hIdx) => (
                    <span
                      key={hIdx}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70 flex items-center space-x-1"
                    >
                      <span className="text-purpleBrand-600 dark:text-purpleBrand-400 font-bold">#</span>
                      <span className="truncate max-w-[160px]">{h.title}</span>
                      {h.page && (
                        <span className="text-[9px] text-slate-400 opacity-80">(P.{h.page})</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* General Instructions notice if detected */}
            {instructions && instructions.length > 0 && (
              <div className="p-2.5 rounded-xl bg-sky-50/60 dark:bg-sky-950/30 border border-sky-100 dark:border-sky-800 text-xs text-sky-900 dark:text-sky-300 flex items-start space-x-2">
                <FileText className="w-3.5 h-3.5 text-sky-500 flex-shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-bold">Paper Instructions: </span>
                  <span>{instructions[0]}</span>
                </div>
              </div>
            )}

            {/* Extraction Validation Health Banner */}
            {validation && (
              <div
                className={`p-3 rounded-2xl text-xs flex items-start space-x-2.5 border ${
                  validation.isContinuous && validation.warnings.length === 0
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800/60'
                    : 'bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-800/60'
                }`}
              >
                {validation.isContinuous && validation.warnings.length === 0 ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1 leading-relaxed">
                  <span className="font-bold">Extraction Health Check: </span>
                  <span>{validation.summary}</span>
                  {validation.warnings && validation.warnings.length > 0 && (
                    <ul className="mt-1 list-disc ml-4 text-[11px] space-y-0.5">
                      {validation.warnings.map((w, wIdx) => (
                        <li key={wIdx}>{w}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* Subject Selector & Depth Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-1">
                  <GraduationCap className="w-3.5 h-3.5 text-purpleBrand-500" />
                  <span>Academic Subject:</span>
                </label>
                {!isCustomSubject ? (
                  <select
                    value={subject}
                    onChange={(e) => {
                      if (e.target.value === 'CUSTOM') {
                        setIsCustomSubject(true);
                        setSubject('');
                      } else {
                        setSubject(e.target.value);
                      }
                    }}
                    className="w-full px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none"
                  >
                    {ACADEMIC_SUBJECTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                    <option value="CUSTOM">+ Custom Subject...</option>
                  </select>
                ) : (
                  <div className="flex items-center space-x-1">
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="e.g. Discrete Mathematics"
                      className="flex-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-purpleBrand-300 text-slate-800 dark:text-slate-100 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomSubject(false);
                        setSubject('Discrete Mathematics');
                      }}
                      className="px-2 py-1.5 rounded-xl text-[10px] font-semibold text-slate-500 hover:bg-slate-100 border border-slate-200"
                    >
                      Reset
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-1">
                  <Sliders className="w-3.5 h-3.5 text-purpleBrand-500" />
                  <span>Answer Depth:</span>
                </label>
                <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 w-full">
                  {[
                    { id: 'short', label: 'Short (2M)' },
                    { id: 'medium', label: 'Medium (5M)' },
                    { id: 'detailed', label: 'Detailed (10M)' },
                    { id: 'smart', label: 'Smart AI' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAnswerLength(opt.id)}
                      className={`flex-1 py-1 rounded-lg text-[11px] font-bold transition ${
                        answerLength === opt.id
                          ? 'bg-white dark:bg-slate-900 text-purpleBrand-700 dark:text-purpleBrand-300 shadow-xs'
                          : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Prominent Confirm & Generate Action Banner */}
          <div className="bg-gradient-to-r from-sky-500 via-indigo-600 to-purpleBrand-600 rounded-3xl p-5 sm:p-6 text-white shadow-glow-md flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center space-x-1.5 text-[11px] font-bold text-purpleBrand-200 uppercase tracking-wider mb-1">
                <Zap className="w-3.5 h-3.5" />
                <span>Ready to Solve • {subject || 'Discrete Mathematics'}</span>
              </span>
              <h4 className="text-base sm:text-lg font-extrabold text-white">
                Confirm Questions &amp; Generate Answers
              </h4>
              <p className="text-xs text-sky-100 mt-0.5">
                AI will solve {questions.length} questions in {answerLength.toUpperCase()} mode with LaTeX math and step-by-step proofs.
              </p>
            </div>

            <div className="flex items-center space-x-2 w-full sm:w-auto">
              <button
                onClick={handleRestoreOriginal}
                className="px-3.5 py-3 rounded-2xl text-xs font-bold text-sky-100 hover:bg-white/10 transition border border-white/20"
                title="Revert all edits to original extracted state"
              >
                <RotateCcw className="w-3.5 h-3.5 inline mr-1" />
                <span>Reset</span>
              </button>

              <button
                onClick={onGenerateAnswers}
                disabled={questions.length === 0 || isGenerating}
                className="flex-1 sm:flex-initial px-7 py-3 rounded-2xl text-xs sm:text-sm font-extrabold bg-white text-purpleBrand-800 hover:bg-slate-50 shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center space-x-2 disabled:opacity-50 hover:scale-[1.02]"
              >
                <Sparkles className="w-4 h-4 text-purpleBrand-600" />
                <span>Confirm &amp; Generate</span>
              </button>
            </div>
          </div>

          {/* DETECTED QUESTIONS LIST */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8] flex items-center space-x-1.5">
                <ListOrdered className="w-3.5 h-3.5 text-purpleBrand-500 dark:text-[#C084FC]" />
                <span>Detected Questions ({questions.length})</span>
              </span>
              <span className="text-[11px] text-slate-400 dark:text-[#94A3B8]">
                Only these questions receive AI answers
              </span>
            </div>

            {questions.map((item, idx) => {
              const qText = typeof item === 'string' ? item : item.question;
              const qNum = typeof item === 'string' ? String(idx + 1) : item.question_number || String(idx + 1);
              const sourcePage = typeof item === 'string' ? 1 : item.source_page || 1;
              const sectionName = item.section;
              const subparts = item.subquestions || [];
              const isEditing = editingIndex === idx;

              return (
                <div
                  key={idx}
                  className="bg-white dark:bg-[#10192B] rounded-2xl p-4 sm:p-5 border border-slate-100 dark:border-[#293750] hover:border-purpleBrand-300 dark:hover:border-purpleBrand-700 transition shadow-xs group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start space-x-3 flex-1 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-50 to-purpleBrand-50 dark:from-[#172338] dark:to-purpleBrand-950/80 border border-purpleBrand-200 dark:border-[#293750] text-purpleBrand-700 dark:text-[#C084FC] font-extrabold text-xs flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
                        {qNum}
                      </span>

                      {isEditing ? (
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center space-x-2">
                            <label className="text-[11px] font-bold text-slate-500 dark:text-[#94A3B8]">Q#:</label>
                            <input
                              type="text"
                              value={editNumber}
                              onChange={(e) => setEditNumber(e.target.value)}
                              className="w-16 px-2 py-1 rounded-lg text-xs font-bold border border-purpleBrand-300 dark:border-[#293750] dark:bg-[#172338] text-slate-800 dark:text-[#F1F5F9]"
                            />
                          </div>
                          <textarea
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            rows={3}
                            className="w-full text-xs sm:text-sm p-3 rounded-xl border border-purpleBrand-400 dark:border-[#293750] focus:outline-none focus:ring-2 focus:ring-purpleBrand-500/20 text-slate-800 dark:text-[#F1F5F9] bg-slate-50 dark:bg-[#111C30]"
                          />
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => saveEdit(idx)}
                              className="px-3 py-1.5 rounded-xl bg-purpleBrand-600 hover:bg-purpleBrand-700 text-white text-xs font-bold flex items-center space-x-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Save Edit</span>
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="px-3 py-1.5 rounded-xl text-slate-500 dark:text-[#CBD5E1] text-xs font-semibold hover:bg-slate-100 dark:hover:bg-[#172338]"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                            {sectionName && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-purpleBrand-50 dark:bg-purpleBrand-950/60 text-purpleBrand-700 dark:text-[#C084FC] border border-purpleBrand-200 dark:border-purpleBrand-800">
                                {sectionName}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleJumpToPdfPage(sourcePage)}
                              className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-[#60A5FA] border border-sky-200 dark:border-sky-800 hover:bg-sky-100 dark:hover:bg-[#1E2D4A] transition flex items-center space-x-1"
                              title="Click to view this page in the PDF Viewer"
                            >
                              <FileText className="w-2.5 h-2.5" />
                              <span>Page {sourcePage}</span>
                            </button>
                            {item.category && (
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#172338] text-slate-600 dark:text-[#CBD5E1] border border-transparent dark:border-[#293750]">
                                {item.category}
                              </span>
                            )}
                          </div>

                          <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-[#F1F5F9] leading-relaxed whitespace-pre-line">
                            {qText}
                          </p>

                          {/* Subquestions Preview Pill list if present (e.g. C2) */}
                          {subparts.length > 0 && (
                            <div className="mt-2.5 p-2 rounded-xl bg-slate-50 dark:bg-[#111C30] border border-slate-200/70 dark:border-[#293750] space-y-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#94A3B8] block">
                                Subquestions ({subparts.length}):
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-slate-600 dark:text-[#CBD5E1] font-medium">
                                {subparts.map((sp, spIdx) => (
                                  <div key={spIdx} className="flex items-center space-x-1">
                                    <span className="font-bold text-purpleBrand-600 dark:text-purpleBrand-400">
                                      {sp.subNumber}.
                                    </span>
                                    <span className="truncate">{sp.text}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex items-center space-x-1 flex-shrink-0">
                        <button
                          onClick={() => startEdit(idx)}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-purpleBrand-600 hover:bg-purpleBrand-50 dark:hover:bg-slate-800 transition"
                          title="Edit question text and number"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleRemoveQuestion(idx)}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition"
                          title="Delete this question"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add Missing Question Form */}
          <form
            onSubmit={handleAddQuestion}
            className="bg-white dark:bg-slate-900 rounded-2xl p-3 border border-dashed border-purpleBrand-200 dark:border-purpleBrand-800/80 flex flex-col sm:flex-row items-center gap-2"
          >
            <input
              type="text"
              value={newQuestionText}
              onChange={(e) => setNewQuestionText(e.target.value)}
              placeholder="Add missing question manually..."
              className="flex-1 px-3 py-2 text-xs sm:text-sm bg-transparent border-none focus:outline-none text-slate-700 dark:text-slate-200 placeholder-slate-400 w-full"
            />
            <div className="flex items-center space-x-2 self-end sm:self-auto">
              <select
                value={newQuestionSection}
                onChange={(e) => setNewQuestionSection(e.target.value)}
                className="px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
              >
                <option value="PART A">Part A</option>
                <option value="PART B">Part B</option>
                <option value="PART C">Part C</option>
              </select>
              <span className="text-[11px] text-slate-400 font-semibold">Page:</span>
              <input
                type="number"
                min={1}
                value={newQuestionPage}
                onChange={(e) => setNewQuestionPage(e.target.value)}
                className="w-12 px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={!newQuestionText.trim()}
                className="px-4 py-2 rounded-xl bg-purpleBrand-50 dark:bg-purpleBrand-950/60 text-purpleBrand-700 dark:text-purpleBrand-300 hover:bg-purpleBrand-100 text-xs font-bold flex items-center space-x-1 disabled:opacity-40 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </form>

          {/* Action Bottom Bar */}
          <div className="flex items-center justify-between pt-2">
            <button
              onClick={onBackToUpload}
              className="px-4 py-2.5 rounded-2xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center space-x-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Upload Different PDF</span>
            </button>

            <button
              onClick={onGenerateAnswers}
              disabled={questions.length === 0 || isGenerating}
              className="px-7 py-3 rounded-2xl text-xs sm:text-sm font-extrabold text-white bg-gradient-to-r from-sky-500 via-indigo-600 to-purpleBrand-600 hover:from-sky-600 hover:via-indigo-700 hover:to-purpleBrand-700 shadow-glow-sm hover:shadow-glow-md flex items-center space-x-2 disabled:opacity-50 transition-all hover:scale-[1.02]"
            >
              <Sparkles className="w-4 h-4 text-purpleBrand-200" />
              <span>Confirm &amp; Generate Answers</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
