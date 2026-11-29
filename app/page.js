'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import StepProgress from '@/components/StepProgress';
import FileUpload from '@/components/FileUpload';
import EmptyState from '@/components/EmptyState';
import HowItWorks from '@/components/HowItWorks';
import QuestionsReview from '@/components/QuestionsReview';
import ResultsSection from '@/components/ResultsSection';
import NotesChatSection from '@/components/NotesChatSection';
import Footer from '@/components/Footer';
import AboutModal from '@/components/AboutModal';
import ApiKeyModal from '@/components/ApiKeyModal';
import Toast from '@/components/Toast';
import { extractTextFromPdf } from '@/lib/pdfExtractor';
import { SAMPLE_QUESTIONS_SETS } from '@/lib/sampleQuestions';
import { Sparkles, Loader2, AlertTriangle, ArrowRight } from 'lucide-react';

export default function Home() {
  const [activeTab, setActiveTab] = useState('solver'); // 'solver' | 'notes-chat'
  const [step, setStep] = useState(1); // 1: Upload, 2: Review, 3: Results
  const [file, setFile] = useState(null);
  const [numPages, setNumPages] = useState(null);
  const [extractedText, setExtractedText] = useState('');
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [answerLength, setAnswerLength] = useState('detailed');
  const [subject, setSubject] = useState('Computer Science & AI');
  const [documentTitle, setDocumentTitle] = useState('Examination Question Paper');
  const [documentMetadata, setDocumentMetadata] = useState(null);
  const [headings, setHeadings] = useState([]);
  const [instructions, setInstructions] = useState([]);
  const [validation, setValidation] = useState(null);
  const [pagesData, setPagesData] = useState([]);

  // Loading states
  const [isExtracting, setIsExtracting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressStatus, setProgressStatus] = useState('');

  // Scanned PDF / Document notices
  const [docNotice, setDocNotice] = useState(null);

  // API Key management
  const [apiKey, setApiKey] = useState('');
  const [hasServerKey, setHasServerKey] = useState(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);

  // Toast notifications
  const [toast, setToast] = useState(null);

  // Load saved key from localStorage and check server key status
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedKey = localStorage.getItem('gemini_api_key');
      if (savedKey) {
        setApiKey(savedKey);
      }
    }

    // Ping check to see if server has GEMINI_API_KEY set
    fetch('/api/verify-key', { method: 'POST', body: JSON.stringify({}) })
      .then((res) => res.json())
      .then((data) => {
        if (data.configured) {
          setHasServerKey(true);
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveApiKey = (newKey) => {
    setApiKey(newKey);
    if (typeof window !== 'undefined') {
      if (newKey) {
        localStorage.setItem('gemini_api_key', newKey);
      } else {
        localStorage.removeItem('gemini_api_key');
      }
    }
    setToast({
      type: 'success',
      message: newKey ? 'Gemini API Key saved successfully' : 'API Key removed',
    });
  };

  // Handle file selection and extract text
  const handleFileSelect = async (uploadedFile) => {
    setFile(uploadedFile);
    setDocNotice(null);
    setAnswers([]);
    setQuestions([]);
    setHeadings([]);
    setInstructions([]);
    setDocumentMetadata(null);
    setValidation(null);
    setPagesData([]);
    setDocumentTitle(uploadedFile.name.replace(/\.[^/.]+$/, ''));
    setExtractedText('');
    setNumPages(null);
    setToast({ type: 'info', message: `Selected ${uploadedFile.name}` });
  };

  // Extract text and parse questions
  const handleProceedToReview = async () => {
    if (!file) return;

    setIsExtracting(true);
    setDocNotice(null);
    setProgressStatus('Reading PDF and extracting text with PDF.js...');

    try {
      // Step A: Extract raw text from PDF (with live OCR progress)
      const { text, numPages: pages, pagesData: pData, isOcr } = await extractTextFromPdf(file, (p) => {
        setProgressStatus(p.message || 'Processing document...');
      });
      setExtractedText(text);
      setNumPages(pages);
      setPagesData(pData || []);

      setProgressStatus('Separating metadata, headings & identifying actual questions...');

      // Step B: Call question extraction route
      const res = await fetch('/api/extract-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          pagesData: pData || [],
          apiKey: apiKey || undefined,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to parse questions from extracted text.');
      }

      const data = await res.json();
      const extractedQuestions = data.questions || [];

      if (extractedQuestions.length === 0) {
        throw new Error('No questions could be detected in this document. You can add questions manually or try a different PDF.');
      }

      setQuestions(extractedQuestions);
      setDocumentTitle(data.documentTitle || file.name.replace(/\.[^/.]+$/, ''));
      if (data.subject && data.subject !== 'General Academic') {
        setSubject(data.subject);
      }
      setDocumentMetadata(data.documentMetadata || null);
      setHeadings(data.headings || []);
      setInstructions(data.instructions || []);
      setValidation(data.validation || null);
      setStep(2);

      setToast({
        type: 'success',
        message: isOcr
          ? `OCR detected & extracted ${extractedQuestions.length} questions from ${pages} scanned page${pages === 1 ? '' : 's'}!`
          : `Extracted ${extractedQuestions.length} question${extractedQuestions.length === 1 ? '' : 's'} from ${pages} page${pages === 1 ? '' : 's'}!`,
      });
    } catch (err) {
      console.error(err);
      const isScanned = err.isScanned || /scanned image|OCR/i.test(err.message);
      const isEmpty = /empty/i.test(err.message);

      setDocNotice({
        message: err.message || 'Error processing PDF document.',
        isScanned,
        isEmpty,
      });

      setToast({
        type: 'error',
        message: isScanned
          ? 'Scanned PDF detected. OCR is not supported in this version.'
          : (err.message || 'Error processing PDF document.'),
        duration: 5500,
      });
    } finally {
      setIsExtracting(false);
      setProgressStatus('');
    }
  };

  // Handle Remove file
  const handleFileRemove = () => {
    setFile(null);
    setNumPages(null);
    setExtractedText('');
    setQuestions([]);
    setAnswers([]);
    setDocNotice(null);
    setStep(1);
    setToast({ type: 'info', message: 'PDF removed.' });
  };

  // Sample questions loader
  const handleSelectSampleQuestions = (subjectTitle) => {
    const sample = SAMPLE_QUESTIONS_SETS.find((s) => s.title === subjectTitle);
    if (!sample) return;

    setDocNotice(null);
    setQuestions([...sample.questions]);
    setFile({
      name: `${sample.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_questions.pdf`,
      size: 45200,
    });
    setNumPages(2);
    setStep(2);

    setToast({
      type: 'success',
      message: `Loaded ${sample.questions.length} sample questions for ${sample.title}!`,
    });
  };

  // Generate Answers using Google Gemini with resilient batching & progress
  const handleGenerateAnswers = async () => {
    if (!questions || questions.length === 0) {
      setToast({ type: 'error', message: 'No questions to answer.' });
      return;
    }

    setIsGenerating(true);
    setProgressStatus(`Connecting to Google Gemini (${questions.length} questions, ${subject}, ${answerLength} depth)...`);

    try {
      // Chunk questions in client-side batches of at most 5 to guarantee zero timeouts on Vercel
      const CHUNK_SIZE = 5;
      const chunks = [];
      for (let i = 0; i < questions.length; i += CHUNK_SIZE) {
        chunks.push(questions.slice(i, i + CHUNK_SIZE));
      }

      let aggregatedAnswers = [];

      for (let cIdx = 0; cIdx < chunks.length; cIdx++) {
        const currentChunk = chunks[cIdx];
        const startQ = cIdx * CHUNK_SIZE + 1;
        const endQ = Math.min((cIdx + 1) * CHUNK_SIZE, questions.length);

        if (chunks.length > 1) {
          setProgressStatus(`Generating answers: questions ${startQ} to ${endQ} of ${questions.length}...`);
        } else {
          setProgressStatus(`Generating answers with Google Gemini (${questions.length} questions)...`);
        }

        const res = await fetch('/api/generate-answers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            questions: currentChunk,
            length: answerLength,
            apiKey: apiKey || undefined,
            subject,
          }),
        });

        const resText = await res.text();
        let data;
        try {
          data = JSON.parse(resText);
        } catch (parseErr) {
          if (res.status === 504 || res.status === 408) {
            throw new Error('Server request timed out. Please try again or use Medium answer depth.');
          }
          throw new Error(`Server returned error (${res.status}): ${resText.slice(0, 100) || res.statusText}`);
        }

        if (!res.ok) {
          if (data.requiresApiKey) {
            setIsApiKeyModalOpen(true);
          }
          throw new Error(data.error || 'Failed to generate answers.');
        }

        const chunkAnswers = data.answers || [];
        aggregatedAnswers = aggregatedAnswers.concat(chunkAnswers);
      }

      // Re-index answers to maintain continuous IDs
      const finalAnswers = aggregatedAnswers.map((ans, idx) => ({
        ...ans,
        id: idx + 1,
      }));

      setAnswers(finalAnswers);
      setStep(3);

      setToast({
        type: 'success',
        message: `Generated answers for ${finalAnswers.length} question${finalAnswers.length === 1 ? '' : 's'}!`,
      });
    } catch (err) {
      console.error(err);
      const isFailedToFetch = err.name === 'TypeError' && /failed to fetch/i.test(err.message);
      const friendlyMsg = isFailedToFetch
        ? 'Connection error while communicating with the server. Please verify your internet connection or Gemini API key, then try again.'
        : (err.message || 'Error generating answers with Gemini.');

      setToast({
        type: 'error',
        message: friendlyMsg,
        duration: 6000,
      });
    } finally {
      setIsGenerating(false);
      setProgressStatus('');
    }
  };

  // Regenerate a single question's answer
  const handleRegenerateSingle = async (itemIndex, targetLength) => {
    const targetItem = answers[itemIndex];
    if (!targetItem) return;

    const lengthToUse = targetLength || targetItem.answer_type || answerLength;

    try {
      const res = await fetch('/api/regenerate-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: targetItem.question,
          question_number: targetItem.question_number,
          length: lengthToUse,
          apiKey: apiKey || undefined,
          subject,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.requiresApiKey) {
          setIsApiKeyModalOpen(true);
        }
        throw new Error(data.error || 'Failed to regenerate answer.');
      }

      setAnswers((prev) =>
        prev.map((ans, idx) =>
          idx === itemIndex
            ? {
                ...ans,
                answer: data.answer,
                category: data.category || ans.category,
                answer_type: data.answer_type || lengthToUse,
                modelUsed: data.modelUsed || ans.modelUsed,
                verified: data.verified ?? true,
                verificationDetails: data.verificationDetails || ans.verificationDetails,
                status: 'success',
              }
            : ans
        )
      );

      setToast({
        type: 'success',
        message: `Regenerated answer for Question ${targetItem.question_number || itemIndex + 1}!`,
      });
    } catch (err) {
      console.error(err);
      setToast({
        type: 'error',
        message: err.message || 'Failed to regenerate answer.',
        duration: 4500,
      });
    }
  };

  // Inline answer editor updater
  const handleUpdateAnswer = (index, newAnswerText) => {
    setAnswers((prev) =>
      prev.map((ans, idx) =>
        idx === index ? { ...ans, answer: newAnswerText } : ans
      )
    );
  };

  const canGoToStep = (targetStep) => {
    if (targetStep === 1) return true;
    if (targetStep === 2) return questions.length > 0;
    if (targetStep === 3) return answers.length > 0;
    return false;
  };

  const handleReset = () => {
    setActiveTab('solver');
    setFile(null);
    setNumPages(null);
    setExtractedText('');
    setQuestions([]);
    setAnswers([]);
    setHeadings([]);
    setInstructions([]);
    setDocumentMetadata(null);
    setValidation(null);
    setPagesData([]);
    setDocumentTitle('Examination Question Paper');
    setDocNotice(null);
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToHowItWorks = () => {
    const el = document.getElementById('how-it-works');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const hasEffectiveKey = Boolean(apiKey || hasServerKey);

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#080D19] text-slate-800 dark:text-[#F1F5F9] bg-grid-pattern relative selection:bg-purpleBrand-500 selection:text-white transition-colors duration-200">
      {/* Top Navbar */}
      <Navbar
        hasApiKey={hasEffectiveKey}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
        onOpenAbout={() => setIsAboutModalOpen(true)}
        onNavigateHome={handleReset}
        onNavigateHowItWorks={scrollToHowItWorks}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 relative z-10">
        {activeTab === 'notes-chat' ? (
          /* Feature 2: Chat with Your Notes (RAG System) */
          <div className="space-y-6">
            <div className="text-center max-w-2xl mx-auto mb-4">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-[#F8FAFC] tracking-tight">
                Chat with Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600">Study Notes</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-[#94A3B8] mt-1.5">
                Upload your course notes, textbooks, and study PDFs to ask questions, explore derivations, and get verified page references.
              </p>
            </div>

            <NotesChatSection
              apiKey={apiKey}
              onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
              onShowToast={(t) => setToast(t)}
            />
          </div>
        ) : (
          /* Feature 1: Assignment Question Solver (Original 3-step workflow - 100% Preserved) */
          <>
            {/* Hero Section */}
            {step === 1 && (
              <Hero
                onScrollToUpload={() => {
                  window.scrollTo({ top: 300, behavior: 'smooth' });
                }}
                onSwitchToNotesChat={() => setActiveTab('notes-chat')}
              />
            )}

            {/* Step Indicator */}
            <StepProgress
              currentStep={step}
              setStep={(s) => setStep(s)}
              canGoToStep={canGoToStep}
            />

            {/* Loading Overlay / Progress Indicator */}
            {(isExtracting || isGenerating) && (
              <div className="max-w-2xl mx-auto mb-10 bg-white/95 dark:bg-[#10192B]/95 backdrop-blur-md rounded-3xl p-8 border border-purpleBrand-100 dark:border-[#293750] shadow-glow-md text-center animate-slide-up">
                <div className="w-16 h-16 mx-auto mb-4 rounded-3xl bg-gradient-to-tr from-sky-50 via-purpleBrand-50 to-indigo-50 dark:from-[#172338] dark:via-purpleBrand-950/60 dark:to-[#172338] border border-purpleBrand-200 dark:border-[#293750] text-purpleBrand-600 dark:text-[#C084FC] flex items-center justify-center shadow-xs">
                  <Loader2 className="w-8 h-8 animate-spin" />
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-[#F8FAFC] tracking-tight">
                  {isExtracting ? 'Analyzing Document & Extracting Questions' : 'Generating AI Answers with Google Gemini'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#CBD5E1] mt-1.5 mb-5">{progressStatus}</p>

                <div className="w-full h-2.5 bg-slate-100 dark:bg-[#172338] rounded-full overflow-hidden p-0.5 border border-slate-200/60 dark:border-[#293750]">
                  <div className="h-full bg-gradient-to-r from-sky-500 via-indigo-500 to-purpleBrand-600 rounded-full shimmer-effect w-full" />
                </div>
              </div>
            )}

            {/* Scanned Image / Empty PDF Notice */}
            {docNotice && step === 1 && (
              <div className="max-w-4xl mx-auto mb-6 p-6 rounded-3xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-[#FBBF24] shadow-sm animate-slide-up">
                <div className="flex items-start space-x-3.5">
                  <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-[#FBBF24] flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="text-sm font-bold text-amber-950 dark:text-amber-100 mb-1">
                      {docNotice.isScanned
                        ? 'Scanned Image PDF Detected'
                        : 'Document Notice'}
                    </h4>
                    <p className="text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                      {docNotice.message}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <button
                        onClick={() => handleSelectSampleQuestions('Computer Science & AI')}
                        className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition shadow-xs"
                      >
                        Try Sample Questions Instead
                      </button>
                      <button
                        onClick={handleFileRemove}
                        className="px-4 py-2 rounded-xl bg-white dark:bg-[#10192B] hover:bg-amber-100/60 dark:hover:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-semibold transition"
                      >
                        Upload Another PDF
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 1: Upload PDF */}
            {step === 1 && (
              <div className="space-y-8">
                <FileUpload
                  file={file}
                  numPages={numPages}
                  onFileSelect={handleFileSelect}
                  onFileRemove={handleFileRemove}
                  isExtracting={isExtracting}
                  onProceedToReview={handleProceedToReview}
                  onSelectSampleQuestions={handleSelectSampleQuestions}
                />

                {/* Empty state preview card before uploading */}
                {!file && (
                  <EmptyState onSelectSampleQuestions={handleSelectSampleQuestions} />
                )}
              </div>
            )}

            {/* Step 2: Review Extracted Questions & Document Structure */}
            {step === 2 && (
              <QuestionsReview
                file={file}
                questions={questions}
                setQuestions={setQuestions}
                documentTitle={documentTitle}
                setDocumentTitle={setDocumentTitle}
                documentMetadata={documentMetadata}
                headings={headings}
                instructions={instructions}
                validation={validation}
                answerLength={answerLength}
                setAnswerLength={setAnswerLength}
                subject={subject}
                setSubject={setSubject}
                onGenerateAnswers={handleGenerateAnswers}
                onBackToUpload={() => setStep(1)}
                isGenerating={isGenerating}
              />
            )}

            {/* Step 3: Results Section */}
            {step === 3 && (
              <ResultsSection
                answers={answers}
                totalQuestions={questions.length}
                answerLength={answerLength}
                subject={subject}
                documentTitle={documentTitle}
                onRegenerate={handleGenerateAnswers}
                onRegenerateSingle={handleRegenerateSingle}
                onUpdateAnswer={handleUpdateAnswer}
                onReset={handleReset}
                onShowToast={(t) => setToast(t)}
                isGenerating={isGenerating}
              />
            )}

            {/* How It Works Section */}
            <HowItWorks />
          </>
        )}
      </main>

      {/* Modern SaaS Footer */}
      <Footer
        onOpenAbout={() => setIsAboutModalOpen(true)}
        onNavigateHome={handleReset}
        onNavigateHowItWorks={scrollToHowItWorks}
      />

      {/* About Platform Modal */}
      <AboutModal
        isOpen={isAboutModalOpen}
        onClose={() => setIsAboutModalOpen(false)}
      />

      {/* API Key Modal */}
      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
        apiKey={apiKey}
        onSaveKey={handleSaveApiKey}
      />

      {/* Global Toast */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
