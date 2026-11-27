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
  Sparkle,
} from 'lucide-react';

const ACADEMIC_SUBJECTS = [
  'Computer Science & AI',
  'Mathematics & Statistics',
  'Physics & Engineering',
  'Electrical & Electronics',
  'Business & Economics',
  'Chemistry & Life Sciences',
  'General Academic',
];

export default function QuestionsReview({
  questions,
  setQuestions,
  answerLength,
  setAnswerLength,
  subject,
  setSubject,
  onGenerateAnswers,
  onBackToUpload,
  isGenerating,
}) {
  const [newQuestionText, setNewQuestionText] = useState('');
  const [editingIndex, setEditingIndex] = useState(null);
  const [editText, setEditText] = useState('');
  const [isCustomSubject, setIsCustomSubject] = useState(false);

  const handleAddQuestion = (e) => {
    e.preventDefault();
    if (!newQuestionText.trim()) return;
    setQuestions([...questions, newQuestionText.trim()]);
    setNewQuestionText('');
  };

  const handleRemoveQuestion = (index) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const startEdit = (index) => {
    setEditingIndex(index);
    setEditText(questions[index]);
  };

  const saveEdit = (index) => {
    if (!editText.trim()) return;
    const updated = [...questions];
    updated[index] = editText.trim();
    setQuestions(updated);
    setEditingIndex(null);
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setEditText('');
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 animate-slide-up">
      {/* Top Header & Settings bar */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-100 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <span className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-sky-50 to-purpleBrand-100 border border-purpleBrand-200 text-purpleBrand-600 flex items-center justify-center font-bold shadow-xs">
              <ListOrdered className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center space-x-2">
                <span>Review Detected Questions</span>
                <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-gradient-to-r from-sky-50 to-purpleBrand-50 text-purpleBrand-700 border border-purpleBrand-200">
                  {questions.length} questions
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Inspect questions, configure academic subject discipline, and select answer depth.
              </p>
            </div>
          </div>
        </div>

        {/* Configuration Bar: Subject Selector & Answer Depth */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
          {/* Subject Discipline */}
          <div className="space-y-1.5">
            <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700">
              <GraduationCap className="w-3.5 h-3.5 text-purpleBrand-600" />
              <span>Academic Subject:</span>
            </label>
            {!isCustomSubject ? (
              <div className="flex items-center space-x-2">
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
                  className="w-full px-3 py-2 rounded-xl text-xs font-semibold bg-slate-50 border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-purpleBrand-500/20"
                >
                  {ACADEMIC_SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                  <option value="CUSTOM">+ Other / Custom Subject...</option>
                </select>
              </div>
            ) : (
              <div className="flex items-center space-x-1.5">
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Enter custom subject (e.g. Organic Chemistry)"
                  className="flex-1 px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-purpleBrand-300 text-slate-800 focus:outline-none focus:ring-2 focus:ring-purpleBrand-500/20"
                />
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomSubject(false);
                    setSubject('General Academic');
                  }}
                  className="px-2.5 py-2 rounded-xl text-[11px] font-semibold text-slate-500 hover:bg-slate-100 border border-slate-200"
                >
                  Reset
                </button>
              </div>
            )}
          </div>

          {/* Answer Depth Selector */}
          <div className="space-y-1.5">
            <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700">
              <Sliders className="w-3.5 h-3.5 text-purpleBrand-600" />
              <span>Answer Depth Mode:</span>
            </label>
            <div className="inline-flex rounded-xl p-1 bg-slate-100 border border-slate-200/80 w-full">
              {[
                { id: 'short', label: 'Short', hint: '2M' },
                { id: 'medium', label: 'Medium', hint: '5M' },
                { id: 'detailed', label: 'Detailed', hint: '10-15M' },
                { id: 'smart', label: 'Smart AI', hint: 'Auto' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAnswerLength(opt.id)}
                  className={`flex-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1 ${
                    answerLength === opt.id
                      ? 'bg-white text-purpleBrand-700 shadow-sm border border-slate-200/60'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title={`${opt.label} (${opt.hint})`}
                >
                  <span>{opt.label}</span>
                  <span className="text-[10px] font-semibold opacity-65 hidden sm:inline">({opt.hint})</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Prominent Generate Answers CTA banner */}
      <div className="bg-gradient-to-r from-sky-500 via-indigo-600 to-purpleBrand-600 rounded-3xl p-6 sm:p-7 text-white shadow-glow-md flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center space-x-1.5 text-xs font-bold text-purpleBrand-200 uppercase tracking-wider mb-1">
            <Zap className="w-3.5 h-3.5" />
            <span>Ready to Solve • {subject || 'General Academic'}</span>
          </span>
          <h4 className="text-lg sm:text-xl font-extrabold text-white">
            Generate Answers with Google Gemini
          </h4>
          <p className="text-xs text-sky-100 mt-1 max-w-lg">
            Answers will be crafted with {answerLength.toUpperCase()} depth, complete with intelligent question classification, step-by-step logic, and LaTeX formulas.
          </p>
        </div>

        <button
          onClick={onGenerateAnswers}
          disabled={questions.length === 0 || isGenerating}
          className="w-full sm:w-auto px-8 py-3.5 rounded-2xl text-sm font-extrabold bg-white text-purpleBrand-800 hover:bg-slate-50 shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center space-x-2.5 flex-shrink-0 group hover:scale-[1.03] disabled:opacity-50"
        >
          <Sparkles className="w-4 h-4 text-purpleBrand-600 group-hover:rotate-12 transition-transform" />
          <span>Generate Answers Now</span>
        </button>
      </div>

      {/* Questions List */}
      <div className="space-y-3">
        {questions.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm">
            <HelpCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h4 className="font-bold text-slate-800">No questions detected in this document</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              You can manually add questions below, or return to upload a different PDF.
            </p>
          </div>
        ) : (
          questions.map((q, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 hover:border-purpleBrand-300 transition-all shadow-sm group flex items-start justify-between gap-3 hover:shadow-card-hover"
            >
              <div className="flex items-start space-x-3.5 flex-1 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-gradient-to-tr from-sky-50 to-purpleBrand-50 border border-purpleBrand-200 text-purpleBrand-700 font-extrabold text-xs flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
                  {idx + 1}
                </span>

                {editingIndex === idx ? (
                  <div className="flex-1 space-y-2">
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={2}
                      className="w-full text-sm p-3 rounded-xl border border-purpleBrand-400 focus:outline-none focus:ring-2 focus:ring-purpleBrand-500/20 text-slate-800 font-medium"
                    />
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => saveEdit(idx)}
                        className="px-3 py-1.5 rounded-xl bg-purpleBrand-600 text-white text-xs font-bold flex items-center space-x-1 shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save</span>
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="px-3 py-1.5 rounded-xl text-slate-500 hover:bg-slate-100 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm font-bold text-slate-800 leading-relaxed pt-1 flex-1">
                    {q}
                  </p>
                )}
              </div>

              {editingIndex !== idx && (
                <div className="flex items-center space-x-1 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => startEdit(idx)}
                    className="p-2 rounded-xl text-slate-400 hover:text-purpleBrand-600 hover:bg-purpleBrand-50 transition"
                    title="Edit question text"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleRemoveQuestion(idx)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                    title="Delete question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Add Custom Question Form */}
      <form
        onSubmit={handleAddQuestion}
        className="bg-white rounded-2xl p-3 border border-dashed border-purpleBrand-200 flex items-center gap-2 shadow-xs"
      >
        <input
          type="text"
          value={newQuestionText}
          onChange={(e) => setNewQuestionText(e.target.value)}
          placeholder="Add another question manually..."
          className="flex-1 px-3 py-2 text-sm bg-transparent border-none focus:outline-none text-slate-700 placeholder-slate-400"
        />
        <button
          type="submit"
          disabled={!newQuestionText.trim()}
          className="px-4 py-2 rounded-xl bg-purpleBrand-50 text-purpleBrand-700 hover:bg-purpleBrand-100 text-xs font-bold flex items-center space-x-1 disabled:opacity-40 transition shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Add</span>
        </button>
      </form>

      {/* Action Navigation */}
      <div className="flex items-center justify-between pt-4">
        <button
          onClick={onBackToUpload}
          className="px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-slate-600 hover:bg-slate-100 transition flex items-center space-x-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Upload Another PDF</span>
        </button>

        <button
          onClick={onGenerateAnswers}
          disabled={questions.length === 0 || isGenerating}
          className="px-7 py-3 rounded-2xl text-xs sm:text-sm font-extrabold text-white bg-gradient-to-r from-sky-500 via-indigo-600 to-purpleBrand-600 hover:from-sky-600 hover:via-indigo-700 hover:to-purpleBrand-700 shadow-glow-sm hover:shadow-glow-md flex items-center space-x-2 disabled:opacity-50 transition-all hover:scale-[1.02]"
        >
          <Sparkles className="w-4 h-4 text-purpleBrand-200" />
          <span>Generate Answers with Gemini</span>
        </button>
      </div>
    </div>
  );
}
