'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Bot,
  User,
  FileText,
  Upload,
  Plus,
  Trash2,
  Copy,
  Check,
  Download,
  Sparkles,
  BookOpen,
  HelpCircle,
  Loader2,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  Eye,
  X,
  AlertCircle,
  FileCode,
  Layers,
  ArrowRight,
  CornerDownLeft,
} from 'lucide-react';
import MarkdownViewer from '@/components/MarkdownViewer';
import PdfViewer from '@/components/PdfViewer';
import { extractTextFromPdf } from '@/lib/pdfExtractor';
import {
  chunkDocument,
  HybridRetriever,
  contextualizeQuery,
} from '@/lib/ragEngine';
import {
  exportConversationAsTxt,
  exportConversationAsPdf,
} from '@/lib/chatPdfExporter';

const SUGGESTED_PROMPTS = [
  { label: 'Summarize Document', prompt: 'Please provide a comprehensive summary of the main topics and key principles covered in this document.' },
  { label: 'Key Definitions', prompt: 'Extract and define the most critical academic terms and concepts introduced in these notes.' },
  { label: 'Important Exam Questions', prompt: 'Generate 5 high-yield university examination questions based on these notes, along with brief hints.' },
  { label: 'Compare Key Concepts', prompt: 'What are the main contrasting concepts or algorithms in this document? Present them in a comparison table.' },
  { label: 'Formulas & Derivations', prompt: 'List all important mathematical formulas, equations, or governing laws mentioned in these notes.' },
];

export default function NotesChatSection({
  apiKey,
  onOpenApiKeyModal,
  onShowToast,
}) {
  // Document State
  const [documents, setDocuments] = useState([]); // Array of { id, file, name, size, numPages, pagesData, chunks }
  const [isProcessingDocs, setIsProcessingDocs] = useState(false);
  const [processingStatus, setProcessingStatus] = useState('');

  // Active Document for PDF Viewer Modal/Drawer
  const [previewDoc, setPreviewDoc] = useState(null);
  const [jumpPage, setJumpPage] = useState(1);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Hybrid Retriever Instance (stored in ref to avoid reindexing unnecessarily)
  const retrieverRef = useRef(new HybridRetriever());
  const allChunksRef = useRef([]);

  // Chat State
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content: `👋 **Welcome to SolveSphere Notes Tutor!**\n\nUpload your lecture notes, textbook chapters, or academic PDFs on the left, and ask me anything about their contents.\n\n* **Ask conceptual questions** (e.g., *"Explain process scheduling"*)\n* **Request differentiations** (e.g., *"Preemptive vs Non-Preemptive"*)\n* **Solve equations and proofs** with step-by-step mathematical reasoning\n* **Generate exam questions** and chapter summaries\n\nEvery answer includes verifiable **Page References** citing your uploaded notes!`,
      sources: [],
      timestamp: new Date().toISOString(),
    },
  ]);

  const [inputQuestion, setInputQuestion] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Auto-scroll to bottom of chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isGenerating]);

  // Handle uploading one or more reference PDFs
  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsProcessingDocs(true);
    let addedCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setProcessingStatus(`Extracting & indexing ${file.name} (${i + 1}/${files.length})...`);

      try {
        const { text, numPages, pagesData } = await extractTextFromPdf(file, (p) => {
          setProcessingStatus(`[${file.name}] ${p.message || 'Processing...'}`);
        });

        const docId = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        const docObj = {
          id: docId,
          file,
          name: file.name,
          size: file.size,
          numPages,
          pagesData: pagesData || [{ pageNum: 1, text }],
        };

        // Chunk document
        const chunks = chunkDocument(docObj);
        docObj.chunks = chunks;

        setDocuments((prev) => [...prev, docObj]);

        // Add to retriever index
        allChunksRef.current = [...allChunksRef.current, ...chunks];
        retrieverRef.current.indexChunks(allChunksRef.current);

        addedCount++;
      } catch (err) {
        console.error('Error processing document:', err);
        onShowToast?.({
          type: 'error',
          message: `Failed to process ${file.name}: ${err.message || 'Corrupt PDF'}`,
        });
      }
    }

    setIsProcessingDocs(false);
    setProcessingStatus('');

    if (addedCount > 0) {
      onShowToast?.({
        type: 'success',
        message: `Indexed ${addedCount} document${addedCount > 1 ? 's' : ''} successfully! You can now ask questions.`,
      });
    }

    // Reset file input
    e.target.value = '';
  };

  // Remove a document
  const handleRemoveDoc = (docId) => {
    setDocuments((prev) => prev.filter((d) => d.id !== docId));
    allChunksRef.current = allChunksRef.current.filter((c) => c.docId !== docId);
    retrieverRef.current.indexChunks(allChunksRef.current);

    if (previewDoc?.id === docId) {
      setIsPreviewOpen(false);
      setPreviewDoc(null);
    }

    onShowToast?.({
      type: 'info',
      message: 'Document removed from study session.',
    });
  };

  // Open PDF viewer to a specific page
  const handleOpenSourceInPdf = (docName, pageNum) => {
    const targetDoc = documents.find((d) => d.name === docName) || documents[0];
    if (targetDoc) {
      setPreviewDoc(targetDoc);
      setJumpPage(Number(pageNum) || 1);
      setIsPreviewOpen(true);
    } else {
      onShowToast?.({
        type: 'info',
        message: `Viewing source: ${docName} (Page ${pageNum})`,
      });
    }
  };

  // Send question to Notes Chat RAG
  const handleSendMessage = async (customPrompt = null) => {
    const questionText = (customPrompt || inputQuestion).trim();
    if (!questionText || isGenerating) return;

    if (documents.length === 0) {
      onShowToast?.({
        type: 'info',
        message: 'Please upload at least one PDF notes document first.',
      });
      return;
    }

    const userMessageId = `user_${Date.now()}`;
    const userMsg = {
      id: userMessageId,
      role: 'user',
      content: questionText,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuestion('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    setIsGenerating(true);

    try {
      // 1. Multi-turn query contextualization
      const conversationHistory = messages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, content: m.content }));

      const searchAugmentedQuery = contextualizeQuery(questionText, conversationHistory);

      // 2. Hybrid Retrieval: Retrieve top 5 most relevant chunks across all documents
      const topChunks = retrieverRef.current.retrieve(searchAugmentedQuery, 5);

      // 3. Call API Route
      const res = await fetch('/api/notes-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: questionText,
          conversationHistory,
          retrievedChunks: topChunks,
          documents: documents.map((d) => ({ id: d.id, name: d.name, numPages: d.numPages })),
          apiKey: apiKey || undefined,
          subject: 'Academic Study Notes',
        }),
      });

      const resText = await res.text();
      let data;
      try {
        data = JSON.parse(resText);
      } catch (parseErr) {
        throw new Error(
          res.status === 504 || res.status === 408
            ? 'Tutor response timed out. Please try asking a more specific question.'
            : `Server returned error (${res.status}): ${resText.slice(0, 100) || res.statusText}`
        );
      }

      if (!res.ok) {
        if (data.requiresApiKey) {
          onOpenApiKeyModal?.();
        }
        throw new Error(data.error || 'Failed to get answer from tutor.');
      }

      const assistantMsg = {
        id: `ai_${Date.now()}`,
        role: 'assistant',
        content: data.answer,
        sources: data.sources || topChunks.map((c) => ({
          docName: c.docName,
          pageNum: c.pageNum,
          heading: c.heading,
          excerpt: c.excerpt,
        })),
        followUpQuestions: data.followUpQuestions || [],
        modelUsed: data.modelUsed,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: `⚠️ **Error generating response:** ${err.message || 'Please check your connection and try again.'}`,
          sources: [],
          timestamp: new Date().toISOString(),
        },
      ]);

      onShowToast?.({
        type: 'error',
        message: err.message || 'Error communicating with AI tutor.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Keyboard shortcut: Enter to send, Shift+Enter for new line
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Auto-resize textarea
  const handleInputChange = (e) => {
    setInputQuestion(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
  };

  // Copy answer to clipboard
  const handleCopyMessage = (text, index) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
    onShowToast?.({
      type: 'success',
      message: 'Answer copied to clipboard!',
    });
  };

  // Clear chat
  const handleClearChat = () => {
    if (window.confirm('Are you sure you want to clear the conversation history?')) {
      setMessages([
        {
          id: 'welcome_reset',
          role: 'assistant',
          content: 'Conversation cleared. You can continue asking questions about your uploaded study notes!',
          sources: [],
          timestamp: new Date().toISOString(),
        },
      ]);
      onShowToast?.({ type: 'info', message: 'Chat history cleared.' });
    }
  };

  // Export as TXT
  const handleExportTxt = () => {
    const txt = exportConversationAsTxt(messages, documents);
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SolveSphere_Notes_Chat_${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    onShowToast?.({ type: 'success', message: 'Transcript exported as TXT!' });
  };

  // Export as PDF
  const handleExportPdf = async () => {
    try {
      onShowToast?.({ type: 'info', message: 'Generating study consultation PDF...' });
      const pdfBytes = await exportConversationAsPdf(
        messages.filter((m) => m.id !== 'welcome' && m.id !== 'welcome_reset'),
        documents,
        'Study Notes & Academic Consultation'
      );
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `SolveSphere_Notes_Consultation_${new Date().toISOString().slice(0, 10)}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
      onShowToast?.({ type: 'success', message: 'Consultation exported as PDF!' });
    } catch (err) {
      console.error(err);
      onShowToast?.({ type: 'error', message: 'Failed to export conversation as PDF.' });
    }
  };

  return (
    <div className="w-full flex flex-col lg:flex-row gap-6 items-start">
      {/* LEFT COLUMN: Study Materials & Document Workspace */}
      <div className="w-full lg:w-80 xl:w-96 flex-shrink-0 space-y-5">
        {/* Document Upload Card */}
        <div className="bg-white dark:bg-[#10192B] rounded-3xl p-5 border border-slate-200/80 dark:border-[#293750] shadow-sm transition">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">Study Materials</h3>
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                  {documents.length} document{documents.length === 1 ? '' : 's'} indexed
                </p>
              </div>
            </div>

            {/* Hidden File Input */}
            <label className="cursor-pointer inline-flex items-center px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition">
              <Plus className="w-3.5 h-3.5 mr-1" />
              Upload PDF
              <input
                type="file"
                multiple
                accept="application/pdf,.pdf"
                onChange={handleFileUpload}
                disabled={isProcessingDocs}
                className="hidden"
              />
            </label>
          </div>

          {/* Processing Progress */}
          {isProcessingDocs && (
            <div className="mb-4 p-3 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 text-xs flex items-center space-x-2.5 animate-pulse">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400 flex-shrink-0" />
              <span className="truncate">{processingStatus || 'Indexing document...'}</span>
            </div>
          )}

          {/* Document List */}
          {documents.length === 0 ? (
            <div className="text-center py-8 px-4 border-2 border-dashed border-slate-200 dark:border-[#293750] rounded-2xl">
              <Upload className="w-8 h-8 mx-auto text-slate-400 dark:text-[#94A3B8] mb-2" />
              <p className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]">
                No documents uploaded yet
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] mt-1 max-w-[200px] mx-auto">
                Upload course notes, textbook chapters, or reference PDFs to start chatting.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-[#172338] border border-slate-200/60 dark:border-[#293750] group hover:border-indigo-300 dark:hover:border-indigo-600 transition"
                >
                  <div
                    onClick={() => {
                      setPreviewDoc(doc);
                      setJumpPage(1);
                      setIsPreviewOpen(true);
                    }}
                    className="flex items-center space-x-2.5 min-w-0 cursor-pointer flex-1"
                  >
                    <FileText className="w-4 h-4 text-indigo-500 dark:text-sky-400 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800 dark:text-[#F1F5F9] truncate group-hover:text-indigo-600 dark:group-hover:text-sky-300 transition">
                        {doc.name}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-[#94A3B8]">
                        {doc.numPages} pages • {doc.chunks?.length || 0} chunks
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1 flex-shrink-0">
                    <button
                      onClick={() => {
                        setPreviewDoc(doc);
                        setJumpPage(1);
                        setIsPreviewOpen(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 dark:text-[#94A3B8] hover:text-indigo-600 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-[#1F2E49] transition"
                      title="Preview PDF"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleRemoveDoc(doc.id)}
                      className="p-1.5 rounded-lg text-slate-400 dark:text-[#94A3B8] hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                      title="Remove document"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Action Prompt Pills */}
        <div className="bg-white dark:bg-[#10192B] rounded-3xl p-5 border border-slate-200/80 dark:border-[#293750] shadow-sm">
          <div className="flex items-center space-x-2 mb-3">
            <Sparkles className="w-4 h-4 text-purpleBrand-500 dark:text-purple-400" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#F8FAFC]">
              Quick Study Actions
            </h4>
          </div>
          <div className="space-y-2">
            {SUGGESTED_PROMPTS.map((item, i) => (
              <button
                key={i}
                onClick={() => handleSendMessage(item.prompt)}
                disabled={documents.length === 0 || isGenerating}
                className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] bg-slate-50 dark:bg-[#172338] hover:bg-indigo-50 dark:hover:bg-[#1F2E49] hover:text-indigo-600 dark:hover:text-[#F8FAFC] border border-slate-200/60 dark:border-[#293750] transition flex items-center justify-between group disabled:opacity-50"
              >
                <span>{item.label}</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-[#94A3B8] group-hover:text-indigo-500 dark:group-hover:text-sky-300 group-hover:translate-x-0.5 transition" />
              </button>
            ))}
          </div>
        </div>

        {/* RAG Grounding Guarantee Badge */}
        <div className="p-4 rounded-3xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/80 text-emerald-900 dark:text-emerald-200 text-xs space-y-1.5">
          <div className="flex items-center space-x-1.5 font-bold text-emerald-950 dark:text-emerald-100">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Strict Document Grounding</span>
          </div>
          <p className="text-[11px] text-emerald-800/90 dark:text-emerald-300/90 leading-relaxed">
            All answers are retrieved directly from your uploaded materials with exact page attribution. Uncovered topics are clearly flagged.
          </p>
        </div>
      </div>

      {/* RIGHT COLUMN: Chat Conversation Stream */}
      <div className="flex-1 w-full bg-white dark:bg-[#10192B] rounded-3xl border border-slate-200/80 dark:border-[#293750] shadow-sm flex flex-col h-[780px] overflow-hidden">
        {/* Chat Stream Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-[#293750] flex items-center justify-between bg-slate-50/50 dark:bg-[#10192B]/90 backdrop-blur-sm">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-xs">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC] flex items-center space-x-2">
                <span>SolveSphere Academic Tutor</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80">
                  RAG Active
                </span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                {documents.length > 0
                  ? `Answering using ${documents.map((d) => d.name).join(', ')}`
                  : 'Upload PDF notes to begin asking questions'}
              </p>
            </div>
          </div>

          {/* Export & Clear Actions */}
          <div className="flex items-center space-x-2">
            <button
              onClick={handleExportTxt}
              disabled={messages.length <= 1}
              className="p-2 rounded-xl text-slate-500 dark:text-[#CBD5E1] hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#172338] transition disabled:opacity-40"
              title="Export conversation as TXT"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={handleExportPdf}
              disabled={messages.length <= 1}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-indigo-600 dark:text-sky-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 transition flex items-center space-x-1.5 disabled:opacity-40"
              title="Export formatted consultation as PDF"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
            <button
              onClick={handleClearChat}
              disabled={messages.length <= 1}
              className="p-2 rounded-xl text-slate-400 dark:text-[#94A3B8] hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition disabled:opacity-40"
              title="Clear conversation"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((msg, index) => {
            const isUser = msg.role === 'user';

            return (
              <div
                key={msg.id || index}
                className={`flex items-start space-x-3.5 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}
              >
                {/* Avatar */}
                <div
                  className={`w-8 h-8 rounded-2xl flex items-center justify-center flex-shrink-0 text-white shadow-xs ${
                    isUser
                      ? 'bg-gradient-to-tr from-purpleBrand-500 to-indigo-600'
                      : 'bg-gradient-to-tr from-sky-500 to-indigo-600'
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Message Bubble */}
                <div
                  className={`max-w-[85%] rounded-3xl p-5 shadow-xs ${
                    isUser
                      ? 'bg-gradient-to-br from-indigo-600 to-purpleBrand-600 text-white rounded-tr-none'
                      : 'bg-slate-50 dark:bg-[#172338] text-slate-800 dark:text-[#F1F5F9] border border-slate-200/70 dark:border-[#293750] rounded-tl-none'
                  }`}
                >
                  {/* Content */}
                  {isUser ? (
                    <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap">
                      {msg.content}
                    </p>
                  ) : (
                    <div className="text-sm">
                      <MarkdownViewer content={msg.content} />
                    </div>
                  )}

                  {/* Document Source Attribution Badges */}
                  {!isUser && Array.isArray(msg.sources) && msg.sources.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-slate-200 dark:border-[#293750]">
                      <p className="text-[11px] font-bold text-slate-500 dark:text-[#CBD5E1] uppercase tracking-wider mb-2 flex items-center">
                        <BookOpen className="w-3 h-3 mr-1 text-indigo-500 dark:text-sky-400" />
                        Verified Sources in Uploaded Notes:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {msg.sources.map((src, sIdx) => (
                          <button
                            key={sIdx}
                            onClick={() => handleOpenSourceInPdf(src.docName, src.pageNum)}
                            className="inline-flex items-center px-2.5 py-1 rounded-xl text-xs font-semibold bg-white dark:bg-[#10192B] border border-indigo-200 dark:border-[#293750] text-indigo-600 dark:text-[#60A5FA] hover:bg-indigo-50 dark:hover:bg-[#1E2D4A] hover:border-indigo-400 dark:hover:border-[#60A5FA] hover:dark:text-white transition shadow-xs group"
                            title={`Jump to Page ${src.pageNum} in ${src.docName}`}
                          >
                            <span className="truncate max-w-[160px]">{src.docName}</span>
                            <span className="mx-1 opacity-40">•</span>
                            <span>Page {src.pageNum}</span>
                            <ExternalLink className="w-3 h-3 ml-1 text-indigo-400 dark:text-[#60A5FA] group-hover:text-indigo-600 dark:group-hover:text-white" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Follow-up Questions Suggestions */}
                  {!isUser && Array.isArray(msg.followUpQuestions) && msg.followUpQuestions.length > 0 && (
                    <div className="mt-3.5 pt-3 border-t border-slate-200/60 dark:border-[#293750]">
                      <p className="text-[10px] font-bold text-slate-400 dark:text-[#CBD5E1] uppercase tracking-wider mb-2 flex items-center">
                        <Sparkles className="w-2.5 h-2.5 mr-1 text-purpleBrand-500 dark:text-purple-400" />
                        Suggested Next Questions:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.followUpQuestions.map((q, qIdx) => (
                          <button
                            key={qIdx}
                            onClick={() => handleSendMessage(q)}
                            className="text-left px-2.5 py-1 rounded-lg text-xs bg-purpleBrand-50 dark:bg-purple-950/70 text-purpleBrand-700 dark:text-[#C084FC] hover:bg-purpleBrand-100 dark:hover:bg-purple-900/60 hover:dark:text-[#F8FAFC] border border-purpleBrand-200/60 dark:border-purple-800/80 transition"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Message Footer: Timestamp & Copy Button */}
                  <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400 dark:text-[#94A3B8]">
                    <span>
                      {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                    {!isUser && (
                      <button
                        onClick={() => handleCopyMessage(msg.content, index)}
                        className="flex items-center space-x-1 text-slate-400 dark:text-[#94A3B8] hover:text-slate-700 dark:hover:text-[#F1F5F9] transition p-1"
                        title="Copy answer"
                      >
                        {copiedIndex === index ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500 dark:text-[#34D399]" />
                            <span className="text-emerald-600 dark:text-[#34D399]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Typing Indicator */}
          {isGenerating && (
            <div className="flex items-start space-x-3.5">
              <div className="w-8 h-8 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-xs">
                <Bot className="w-4 h-4 animate-pulse" />
              </div>
              <div className="rounded-3xl p-4 bg-slate-50 dark:bg-[#172338] border border-slate-200/70 dark:border-[#293750] rounded-tl-none flex items-center space-x-3 text-xs text-slate-500 dark:text-[#CBD5E1]">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-sky-400" />
                <span>Searching your notes & synthesizing educational answer...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input Bar */}
        <div className="p-4 border-t border-slate-100 dark:border-[#293750] bg-white dark:bg-[#10192B]">
          <div className="relative rounded-2xl bg-slate-50 dark:bg-[#111C30] border border-slate-200 dark:border-[#293750] focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition flex items-end p-2.5">
            <textarea
              ref={textareaRef}
              rows={1}
              value={inputQuestion}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder={
                documents.length === 0
                  ? 'Upload a PDF notes document to start asking questions...'
                  : 'Ask anything about your notes (Press Enter to send, Shift+Enter for new line)...'
              }
              disabled={documents.length === 0 || isGenerating}
              className="flex-1 bg-transparent border-0 resize-none text-sm text-slate-800 dark:text-[#F1F5F9] focus:outline-none max-h-36 px-2 py-1 placeholder:text-slate-400 dark:placeholder:text-[#94A3B8]"
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={!inputQuestion.trim() || isGenerating || documents.length === 0}
              className="ml-2 p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white shadow-sm transition flex-shrink-0"
              title="Send message"
            >
              {isGenerating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 dark:text-[#94A3B8] px-1">
            <span>
              💡 Try: <em>"Explain the main algorithm"</em> or <em>"Summarize Chapter 1"</em>
            </span>
            <span>Markdown & LaTeX Math Supported</span>
          </div>
        </div>
      </div>

      {/* PDF VIEWER MODAL: Jumps directly to cited page */}
      {isPreviewOpen && previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-[#10192B] rounded-3xl shadow-2xl max-w-4xl w-full h-[85vh] flex flex-col border border-slate-200 dark:border-[#293750] overflow-hidden animate-slide-up">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-200 dark:border-[#293750] bg-slate-50 dark:bg-[#080D19]">
              <div className="flex items-center space-x-2.5">
                <FileText className="w-4 h-4 text-indigo-600 dark:text-sky-400" />
                <span className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC] truncate max-w-md">
                  {previewDoc.name}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-sky-300 border border-indigo-200 dark:border-indigo-800 font-bold">
                  Page {jumpPage} of {previewDoc.numPages}
                </span>
              </div>
              <button
                onClick={() => setIsPreviewOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 dark:text-[#94A3B8] hover:text-slate-600 dark:hover:text-[#F8FAFC] hover:bg-slate-200/60 dark:hover:bg-[#172338] transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: PdfViewer */}
            <div className="flex-1 overflow-hidden p-4">
              <PdfViewer
                file={previewDoc.file}
                jumpToPage={jumpPage}
                className="h-full"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
