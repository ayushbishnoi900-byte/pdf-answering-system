'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Maximize2,
  Minimize2,
  Download,
  Layers,
  PanelLeft,
  Loader2,
  FileText,
  AlertCircle,
} from 'lucide-react';

export default function PdfViewer({
  file,
  jumpToPage = null,
  onClose = null,
  className = '',
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const currentRenderTask = useRef(null);

  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.15);
  const [rotation, setRotation] = useState(0);
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);

  // Jump to specific page requested by parent
  useEffect(() => {
    if (jumpToPage && jumpToPage >= 1 && jumpToPage <= numPages) {
      setCurrentPage(jumpToPage);
    }
  }, [jumpToPage, numPages]);

  // Load PDF document from File object or ArrayBuffer
  useEffect(() => {
    let isCancelled = false;

    async function loadPdf() {
      if (!file) return;

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const pdfjs = await import('pdfjs-dist/build/pdf');
        if (typeof window !== 'undefined' && !pdfjs.GlobalWorkerOptions.workerSrc) {
          const version = pdfjs.version || '3.11.174';
          pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${version}/pdf.worker.min.js`;
        }

        let data;
        if (file instanceof File || file instanceof Blob) {
          data = new Uint8Array(await file.arrayBuffer());
        } else if (file.data) {
          data = file.data;
        } else {
          throw new Error('Invalid PDF file reference.');
        }

        const loadingTask = pdfjs.getDocument({
          data,
          useWorkerFetch: false,
          isEvalSupported: false,
          useSystemFonts: true,
        });

        const doc = await loadingTask.promise;
        if (isCancelled) return;

        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setCurrentPage(1);
      } catch (err) {
        if (isCancelled) return;
        console.error('Failed to load PDF document in viewer:', err);
        setErrorMessage(err.message || 'Unable to render PDF document preview.');
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadPdf();

    return () => {
      isCancelled = true;
    };
  }, [file]);

  // Render active page to canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    let isCancelled = false;

    async function renderPage() {
      try {
        if (currentRenderTask.current) {
          try {
            currentRenderTask.current.cancel();
          } catch (_) {}
        }

        const page = await pdfDoc.getPage(currentPage);
        if (isCancelled || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        const viewport = page.getViewport({ scale, rotation });
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        const renderContext = {
          canvasContext: ctx,
          viewport,
        };

        const task = page.render(renderContext);
        currentRenderTask.current = task;
        await task.promise;
      } catch (err) {
        if (err.name !== 'RenderingCancelledException' && !isCancelled) {
          console.warn('Page render issue:', err);
        }
      }
    }

    renderPage();

    return () => {
      isCancelled = true;
      if (currentRenderTask.current) {
        try {
          currentRenderTask.current.cancel();
        } catch (_) {}
      }
    };
  }, [pdfDoc, currentPage, scale, rotation]);

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage((p) => p - 1);
  };

  const handleNextPage = () => {
    if (currentPage < numPages) setCurrentPage((p) => p + 1);
  };

  const handleZoomIn = () => {
    setScale((s) => Math.min(2.5, parseFloat((s + 0.15).toFixed(2))));
  };

  const handleZoomOut = () => {
    setScale((s) => Math.max(0.6, parseFloat((s - 0.15).toFixed(2))));
  };

  const handleFitToWidth = () => {
    if (!containerRef.current || !pdfDoc) return;
    const containerW = containerRef.current.clientWidth - (showThumbnails ? 160 : 32);
    // Baseline A4 width is 595.28
    const fitScale = parseFloat((containerW / 610).toFixed(2));
    setScale(Math.max(0.6, Math.min(1.8, fitScale)));
  };

  const handleRotate = () => {
    setRotation((r) => (r + 90) % 360);
  };

  const handleToggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleDownloadOriginal = () => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name || 'original_document.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      ref={containerRef}
      className={`flex flex-col bg-slate-900 rounded-3xl border border-slate-800 shadow-xl overflow-hidden transition-all select-none ${className}`}
    >
      {/* Top PDF Controls Header Bar */}
      <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-950/90 border-b border-slate-800 text-slate-300 gap-2 flex-wrap text-xs">
        {/* Left: Thumbnail & Document Title */}
        <div className="flex items-center space-x-2 min-w-0">
          <button
            onClick={() => setShowThumbnails(!showThumbnails)}
            className={`p-1.5 rounded-xl border transition ${
              showThumbnails
                ? 'bg-purpleBrand-900/60 border-purpleBrand-500/60 text-purpleBrand-300'
                : 'bg-slate-900 border-slate-800 hover:bg-slate-800 text-slate-400'
            }`}
            title="Toggle Page Thumbnails"
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center space-x-1.5 truncate max-w-[150px] sm:max-w-[200px]" title={file?.name}>
            <FileText className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
            <span className="truncate font-semibold text-slate-200 text-[11px]">
              {file?.name || 'Document.pdf'}
            </span>
          </div>
        </div>

        {/* Center: Pagination Controls */}
        <div className="flex items-center space-x-1.5 bg-slate-900 px-2 py-1 rounded-xl border border-slate-800">
          <button
            onClick={handlePrevPage}
            disabled={currentPage <= 1 || isLoading}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 transition"
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="text-[11px] font-mono font-bold text-slate-200 px-1">
            {currentPage} <span className="text-slate-500 font-normal">/</span> {numPages || 1}
          </span>

          <button
            onClick={handleNextPage}
            disabled={currentPage >= numPages || isLoading}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 transition"
            title="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Zoom, Rotate, Fullscreen & Download */}
        <div className="flex items-center space-x-1">
          <button
            onClick={handleZoomOut}
            className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white transition"
            title="Zoom Out (-)"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <span className="text-[10px] font-mono text-slate-400 w-10 text-center">
            {Math.round(scale * 100)}%
          </span>

          <button
            onClick={handleZoomIn}
            className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white transition"
            title="Zoom In (+)"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleFitToWidth}
            className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white transition hidden sm:inline-flex"
            title="Fit to Width"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleRotate}
            className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white transition"
            title="Rotate 90 Clockwise"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleDownloadOriginal}
            className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white transition"
            title="Download Original PDF"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleToggleFullscreen}
            className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white transition"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Body: Sidebar Thumbnails + Canvas Viewing Area */}
      <div className="flex-1 flex overflow-hidden relative min-h-[460px] max-h-[700px]">
        {/* Left Thumbnails Strip */}
        {showThumbnails && numPages > 0 && (
          <div className="w-36 bg-slate-950 border-r border-slate-800 p-2.5 overflow-y-auto space-y-2 flex-shrink-0 animate-fade-in">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center space-x-1">
              <Layers className="w-3 h-3" />
              <span>Pages ({numPages})</span>
            </div>
            {Array.from({ length: numPages }).map((_, idx) => {
              const p = idx + 1;
              const isActive = p === currentPage;
              return (
                <button
                  key={p}
                  onClick={() => setCurrentPage(p)}
                  className={`w-full p-2 rounded-xl border text-center transition flex flex-col items-center gap-1.5 ${
                    isActive
                      ? 'bg-purpleBrand-950/80 border-purpleBrand-500 text-white shadow-xs'
                      : 'bg-slate-900/60 border-slate-800 hover:bg-slate-900 text-slate-400'
                  }`}
                >
                  <div className="w-16 h-20 bg-slate-800 rounded border border-slate-700/60 flex items-center justify-center text-[10px] font-mono text-slate-500 shadow-inner">
                    P.{p}
                  </div>
                  <span className="text-[10px] font-semibold">Page {p}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Canvas Display Viewport */}
        <div className="flex-1 overflow-auto p-4 sm:p-6 flex items-start justify-center bg-slate-950/70">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400 space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-purpleBrand-500" />
              <p className="text-xs font-semibold">Rendering PDF page...</p>
            </div>
          ) : errorMessage ? (
            <div className="flex flex-col items-center justify-center h-64 text-rose-400 p-6 text-center max-w-sm space-y-2">
              <AlertCircle className="w-8 h-8 text-rose-500" />
              <p className="text-xs font-semibold text-slate-200">{errorMessage}</p>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-2xl p-0.5 border border-slate-200 overflow-hidden transition-transform">
              <canvas ref={canvasRef} className="block max-w-none" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
