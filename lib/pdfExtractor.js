/**
 * PDF Text Extraction & Scanned Document OCR Engine
 * Module 7: Scanned PDF Support using PDF.js canvas rendering + Tesseract.js
 */

/**
 * Extracts selectable text from a PDF or runs OCR on scanned pages
 * @param {File} file - The uploaded PDF file
 * @param {Function} [onProgress] - Optional callback for live progress reporting
 * @returns {Promise<{ text: string, numPages: number, method: string, isOcr?: boolean }>}
 */
export async function extractTextFromPdf(file, onProgress = null) {
  if (!file) {
    throw new Error('No PDF file provided.');
  }

  // 1. Validation checks
  if (file.size === 0) {
    throw new Error('The uploaded PDF file is empty (0 bytes). Please upload a valid PDF document.');
  }

  if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Invalid file type. Please upload a valid PDF document (.pdf).');
  }

  const MAX_SIZE_MB = 15;
  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    throw new Error(`File size exceeds ${MAX_SIZE_MB}MB limit. Please upload a smaller PDF.`);
  }

  let clientParsedPages = 0;

  // 2. Client-side extraction with PDF.js (Digital Text First)
  try {
    onProgress?.({
      stage: 'reading',
      percent: 10,
      message: 'Reading PDF document structure...',
    });

    const arrayBuffer = await file.arrayBuffer();
    const pdfjs = await import('pdfjs-dist/build/pdf');

    if (typeof window !== 'undefined' && !pdfjs.GlobalWorkerOptions.workerSrc) {
      const version = pdfjs.version || '3.11.174';
      pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${version}/pdf.worker.min.js`;
    }

    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(arrayBuffer),
      useWorkerFetch: false,
      isEvalSupported: false,
      useSystemFonts: true,
    });

    const pdf = await loadingTask.promise;
    clientParsedPages = pdf.numPages || 0;

    if (clientParsedPages === 0) {
      throw new Error('The uploaded PDF has 0 pages.');
    }

    onProgress?.({
      stage: 'extracting',
      percent: 30,
      message: `Extracting digital text from ${pdf.numPages} page${pdf.numPages > 1 ? 's' : ''}...`,
    });

    let fullDigitalText = '';

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();

      let lastY;
      let pageText = '';
      for (const item of textContent.items) {
        if (lastY !== undefined && Math.abs(item.transform[5] - lastY) > 5) {
          pageText += '\n';
        } else if (pageText && !pageText.endsWith(' ') && !item.str.startsWith(' ')) {
          pageText += ' ';
        }
        pageText += item.str;
        lastY = item.transform[5];
      }

      fullDigitalText += pageText.trim() + '\n\n';
    }

    const cleanedDigitalText = fullDigitalText.trim();

    // Check if this is a standard digital PDF (> 20 alphanumeric characters)
    const alphanumericCount = (cleanedDigitalText.match(/[a-zA-Z0-9]/g) || []).length;

    if (alphanumericCount >= 20) {
      onProgress?.({
        stage: 'complete',
        percent: 100,
        message: 'Digital text extraction complete.',
      });

      return {
        text: cleanedDigitalText,
        numPages: pdf.numPages,
        method: 'pdf.js-digital',
        isOcr: false,
      };
    }

    // 3. SCANNED PDF FALLBACK: Run In-Browser OCR using Tesseract.js
    console.info('PDF contains no digital text. Initializing Tesseract.js OCR engine...');
    onProgress?.({
      stage: 'ocr_init',
      percent: 35,
      message: 'Scanned image PDF detected. Initializing OCR engine...',
    });

    const ocrText = await performOcrOnPdf(pdf, onProgress);

    if (ocrText && ocrText.trim().length > 10) {
      return {
        text: ocrText,
        numPages: pdf.numPages,
        method: 'tesseract-ocr',
        isOcr: true,
      };
    }

    throw new Error('OCR was unable to detect readable text in this scanned document. The scan may be blurry or blank.');
  } catch (err) {
    console.warn('Client extraction / OCR error:', err.message);
    // If client failed completely, try server fallback
  }

  // 4. Server-Side Fallback
  try {
    onProgress?.({
      stage: 'server_fallback',
      percent: 50,
      message: 'Attempting server-side extraction fallback...',
    });

    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch('/api/extract-pdf', {
      method: 'POST',
      body: formData,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.error || 'Server extraction failed.');
    }

    if (data.text && data.text.trim().length > 10) {
      return {
        text: data.text,
        numPages: data.numPages || clientParsedPages || 1,
        method: 'pdf-server-api',
        isOcr: false,
      };
    }

    throw new Error('Unable to extract text from document.');
  } catch (serverErr) {
    throw serverErr;
  }
}

/**
 * Renders each page of a scanned PDF to canvas and extracts text using Tesseract.js
 */
async function performOcrOnPdf(pdf, onProgress) {
  const { createWorker } = await import('tesseract.js');

  let worker = null;
  try {
    worker = await createWorker('eng', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text' && onProgress) {
          const pageProgress = Math.round((m.progress || 0) * 100);
          onProgress({
            stage: 'ocr_progress',
            percent: Math.min(95, 35 + Math.round(pageProgress * 0.55)),
            message: `Optical Character Recognition: ${m.status} (${pageProgress}%)...`,
          });
        }
      },
    });

    let fullOcrText = '';
    const totalPages = pdf.numPages;

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      onProgress?.({
        stage: 'ocr_page',
        percent: 35 + Math.round(((pageNum - 1) / totalPages) * 55),
        message: `Running OCR on page ${pageNum} of ${totalPages}...`,
      });

      const page = await pdf.getPage(pageNum);
      // Scale 2.0x for sharp high-DPI rendering that improves OCR accuracy on scanned papers
      const viewport = page.getViewport({ scale: 2.0 });

      // Create an off-screen canvas
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      // Render PDF page to canvas
      await page.render({
        canvasContext: ctx,
        viewport,
      }).promise;

      // Recognize text from rendered canvas
      const { data } = await worker.recognize(canvas);
      const pageText = (data.text || '').trim();

      if (pageText) {
        fullOcrText += `--- Page ${pageNum} ---\n` + pageText + '\n\n';
      }

      // Cleanup canvas memory
      canvas.width = 0;
      canvas.height = 0;
    }

    onProgress?.({
      stage: 'ocr_complete',
      percent: 95,
      message: 'OCR extraction complete! Parsing questions...',
    });

    return postCleanOcrText(fullOcrText);
  } finally {
    if (worker) {
      await worker.terminate().catch(() => {});
    }
  }
}

/**
 * Post-processes raw OCR text to fix broken line-wraps and common OCR artifacts
 */
function postCleanOcrText(rawText) {
  if (!rawText) return '';

  return rawText
    // Remove hyphenated line-breaks (e.g. "com- \n puter" -> "computer")
    .replace(/(\w+)-\s*\n\s*(\w+)/g, '$1$2')
    // Fix isolated pipe characters that are often misread 'I' or '1'
    .replace(/(?<=\s)\|(?=\s)/g, 'I')
    // Standardize line breaks
    .replace(/\r\n/g, '\n')
    // Collapse multiple blank lines
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
