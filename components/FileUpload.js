'use client';

import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileUp,
  FileText,
  X,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Layers,
  Sparkles,
  CheckCircle2,
  Download,
} from 'lucide-react';

export default function FileUpload({
  file,
  numPages,
  onFileSelect,
  onFileRemove,
  isExtracting,
  onProceedToReview,
  onSelectSampleQuestions,
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const inputRef = useRef(null);

  const validateAndHandle = (selectedFile) => {
    setErrorMessage(null);

    if (!selectedFile) return;

    // Check PDF type
    const isPdf =
      selectedFile.type === 'application/pdf' ||
      selectedFile.name.toLowerCase().endsWith('.pdf');

    if (!isPdf) {
      setErrorMessage('Invalid file type! Please upload a PDF document (.pdf).');
      return;
    }

    // Check max size: 15MB
    const MAX_SIZE_MB = 15;
    if (selectedFile.size > MAX_SIZE_MB * 1024 * 1024) {
      setErrorMessage(`File is too large! Maximum allowed PDF size is ${MAX_SIZE_MB}MB.`);
      return;
    }

    onFileSelect(selectedFile);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndHandle(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndHandle(e.target.files[0]);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Large Drag & Drop Upload Zone */}
      {!file ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-3xl p-10 sm:p-16 text-center cursor-pointer transition-all duration-300 group overflow-hidden ${
            isDragOver
              ? 'border-purpleBrand-500 bg-gradient-to-b from-sky-50/60 to-purpleBrand-50/60 dark:from-purpleBrand-950/30 dark:to-slate-900 scale-[1.01] shadow-glow-md'
              : 'border-slate-200 dark:border-slate-800 hover:border-purpleBrand-400 dark:hover:border-purpleBrand-500 bg-white dark:bg-slate-900/60 hover:bg-gradient-to-b hover:from-white hover:to-sky-50/30 dark:hover:bg-slate-900 shadow-sm hover:shadow-card-hover'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileInputChange}
            className="hidden"
          />

          {/* Ambient glow in upload area */}
          <div className="ambient-glow w-64 h-64 bg-purpleBrand-400/10 dark:bg-purpleBrand-500/10 top-0 left-1/3 group-hover:bg-purpleBrand-400/20 transition-all duration-500" />

          {/* Upload Icon */}
          <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-tr from-sky-100 via-indigo-50 to-purpleBrand-100 dark:from-slate-800 dark:via-purpleBrand-950/40 dark:to-slate-800 border border-purpleBrand-200/60 dark:border-slate-700 flex items-center justify-center mx-auto mb-5 group-hover:scale-110 group-hover:shadow-glow-sm transition-all duration-300 text-purpleBrand-600 dark:text-purpleBrand-400 shadow-xs">
            <UploadCloud className="w-10 h-10 stroke-[1.75]" />
          </div>

          <h3 className="relative text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight mb-2">
            Upload your Question PDF
          </h3>
          <p className="relative text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-md mx-auto leading-relaxed">
            Drag and drop your document here, or browse files from your computer. Works with exam papers, homework, and study guides.
          </p>

          <div className="relative inline-flex items-center space-x-2.5 px-6 py-3 rounded-2xl bg-gradient-to-r from-sky-600 via-indigo-600 to-purpleBrand-600 hover:from-sky-700 hover:via-indigo-700 hover:to-purpleBrand-700 text-white font-bold text-sm shadow-md shadow-indigo-500/20 group-hover:shadow-glow-md transition-all duration-300 group-hover:scale-[1.02]">
            <FileUp className="w-4 h-4" />
            <span>Browse PDF Files</span>
          </div>

          <div className="relative mt-8 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400 dark:text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-5">
            <span className="flex items-center space-x-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Digital &amp; Scanned PDFs</span>
            </span>
            <span>•</span>
            <span className="flex items-center space-x-1 text-purpleBrand-600 dark:text-purpleBrand-400 font-semibold">
              <Sparkles className="w-3 h-3" />
              <span>Tesseract.js OCR Enabled</span>
            </span>
            <span>•</span>
            <span>Max file size: 15MB</span>
          </div>
        </div>
      ) : (
        /* Selected File Card with Prominent Action Button */
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-100 dark:border-slate-800 shadow-md shadow-indigo-500/5 animate-slide-up">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-rose-50 to-purpleBrand-50 dark:from-slate-800 dark:to-purpleBrand-950/40 border border-purpleBrand-200 dark:border-purpleBrand-800 text-purpleBrand-600 dark:text-purpleBrand-400 flex items-center justify-center flex-shrink-0 shadow-xs">
                <FileText className="w-8 h-8 text-rose-500 dark:text-rose-400" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-purpleBrand-600 dark:text-purpleBrand-300 bg-purpleBrand-50 dark:bg-purpleBrand-950/50 px-2 py-0.5 rounded-full border border-purpleBrand-200/60 dark:border-purpleBrand-800 inline-block mb-1">
                  Ready for AI Analysis
                </span>
                <h4 className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg break-all line-clamp-1" title={file.name}>
                  {file.name}
                </h4>
                <div className="flex items-center space-x-3 text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                  <span className="font-medium bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-md text-slate-700 dark:text-slate-300">
                    {formatFileSize(file.size)}
                  </span>
                  {numPages && (
                    <span className="font-medium bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 px-2.5 py-0.5 rounded-md flex items-center space-x-1 border border-sky-100 dark:border-sky-800">
                      <Layers className="w-3.5 h-3.5 mr-1" />
                      {numPages} {numPages === 1 ? 'Page' : 'Pages'}
                    </span>
                  )}
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5"></span>
                    Verified PDF
                  </span>
                </div>
              </div>
            </div>

            {/* Prominent Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
              <button
                onClick={onFileRemove}
                disabled={isExtracting}
                className="px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 hover:border-rose-300 dark:hover:border-rose-800 transition-colors flex items-center space-x-2"
                title="Remove uploaded PDF"
              >
                <X className="w-4 h-4" />
                <span>Remove</span>
              </button>

              <button
                onClick={onProceedToReview}
                disabled={isExtracting}
                className="flex-1 md:flex-initial px-7 py-3 rounded-2xl text-xs sm:text-sm font-extrabold text-white bg-gradient-to-r from-sky-500 via-indigo-600 to-purpleBrand-600 hover:from-sky-600 hover:via-indigo-700 hover:to-purpleBrand-700 shadow-glow-sm hover:shadow-glow-md transition-all duration-300 flex items-center justify-center space-x-2.5 disabled:opacity-50 hover:scale-[1.02]"
              >
                <Sparkles className="w-4 h-4 text-purpleBrand-200" />
                <span>{isExtracting ? 'Analyzing Document...' : 'Extract & Generate Answers'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error alert */}
      {errorMessage && (
        <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 rounded-2xl p-4 flex items-center space-x-3 text-sm animate-fade-in shadow-xs">
          <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0" />
          <span className="font-medium">{errorMessage}</span>
        </div>
      )}

      {/* Quick Demo Sample Sets */}
      {!file && (
        <div className="bg-gradient-to-r from-sky-50/70 via-white to-purpleBrand-50/70 dark:from-slate-900/80 dark:via-slate-900/60 dark:to-purpleBrand-950/30 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 text-center shadow-xs">
          <div className="flex items-center justify-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
            <BookOpen className="w-4 h-4 text-purpleBrand-600 dark:text-purpleBrand-400" />
            <span>Don&apos;t have a PDF right now? Try pre-loaded sample questions</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Click any subject to load prepared questions and test the AI answer generator instantly:
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              onClick={() => onSelectSampleQuestions('Computer Science & AI')}
              className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-purpleBrand-50 dark:hover:bg-purpleBrand-950/50 border border-slate-200 dark:border-slate-700 hover:border-purpleBrand-300 dark:hover:border-purpleBrand-600 text-slate-700 dark:text-slate-200 hover:text-purpleBrand-700 dark:hover:text-purpleBrand-300 text-xs font-semibold transition shadow-xs"
            >
              💻 Computer Science &amp; AI
            </button>
            <button
              onClick={() => onSelectSampleQuestions('Physics & General Science')}
              className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-sky-950/50 border border-slate-200 dark:border-slate-700 hover:border-sky-300 dark:hover:border-sky-600 text-slate-700 dark:text-slate-200 hover:text-sky-700 dark:hover:text-sky-300 text-xs font-semibold transition shadow-xs"
            >
              ⚛️ Physics &amp; Science
            </button>
            <button
              onClick={() => onSelectSampleQuestions('Business & Economics')}
              className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-600 text-slate-700 dark:text-slate-200 hover:text-indigo-700 dark:hover:text-indigo-300 text-xs font-semibold transition shadow-xs"
            >
              📊 Business &amp; Economics
            </button>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center space-x-2 text-xs">
            <span className="text-slate-400 dark:text-slate-500">Want to test uploading a real file?</span>
            <a
              href="/sample_questions.pdf"
              download="sample_exam_questions.pdf"
              className="text-purpleBrand-600 dark:text-purpleBrand-400 hover:text-purpleBrand-700 dark:hover:text-purpleBrand-300 font-bold inline-flex items-center space-x-1"
            >
              <Download className="w-3 h-3 mr-0.5" />
              <span>Download Sample PDF</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
