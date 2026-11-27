/**
 * PDF Text Extraction using PDF.js with scanned/image PDF detection
 */

const OCR_NOT_SUPPORTED_MESSAGE =
  'This PDF appears to be a scanned image or contains no selectable digital text. OCR (Optical Character Recognition) is not supported in this version. Please upload a PDF with selectable digital text or use the sample question sets.';

/**
 * Extract text from a File object using PDF.js in the browser
 * @param {File} file - The uploaded PDF file
 * @returns {Promise<{ text: string, numPages: number, method: string }>}
 */
export async function extractTextFromPdf(file) {
  if (!file) {
    throw new Error('No PDF file provided.');
  }

  // Check 0-byte file
  if (file.size === 0) {
    throw new Error('The uploaded PDF file is empty (0 bytes). Please upload a valid PDF document.');
  }

  // Validate MIME type & file extension
  if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Invalid file type. Please upload a valid PDF document (.pdf).');
  }

  // Validate size (max 15MB)
  const MAX_SIZE_MB = 15;
  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    throw new Error(`File size exceeds ${MAX_SIZE_MB}MB limit. Please upload a smaller PDF.`);
  }

  // Attempt 1: Client-side extraction with PDF.js
  let clientParsedPages = 0;
  try {
    const arrayBuffer = await file.arrayBuffer();

    // Dynamically import pdfjs-dist to prevent SSR issues
    const pdfjs = await import('pdfjs-dist/build/pdf');

    // Set worker source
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

    let fullText = '';

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();

      let lastY, pageText = '';
      for (const item of textContent.items) {
        if (lastY !== undefined && Math.abs(item.transform[5] - lastY) > 5) {
          pageText += '\n';
        } else if (pageText && !pageText.endsWith(' ') && !item.str.startsWith(' ')) {
          pageText += ' ';
        }
        pageText += item.str;
        lastY = item.transform[5];
      }

      fullText += pageText.trim() + '\n\n';
    }

    const cleanedText = fullText.trim();

    // If PDF has pages but 0 extractable text, it is a scanned image PDF
    if (cleanedText.replace(/[\s\r\n\t]/g, '').length < 5) {
      const error = new Error(OCR_NOT_SUPPORTED_MESSAGE);
      error.isScanned = true;
      throw error;
    }

    return {
      text: cleanedText,
      numPages: pdf.numPages,
      method: 'pdf.js-client',
    };
  } catch (clientErr) {
    // If the error was explicitly a scanned/image PDF detection, rethrow directly
    if (clientErr.isScanned) {
      throw clientErr;
    }
    console.warn('Client-side PDF.js extraction issue, falling back to server route:', clientErr.message);
  }

  // Attempt 2: Server-side API route fallback
  try {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch('/api/extract-pdf', {
      method: 'POST',
      body: formData,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const error = new Error(data.error || `Server extraction failed with status ${res.status}`);
      if (data.isScanned) {
        error.isScanned = true;
      }
      throw error;
    }

    if (!data.text || data.text.replace(/[\s\r\n\t]/g, '').length < 5) {
      const error = new Error(OCR_NOT_SUPPORTED_MESSAGE);
      error.isScanned = true;
      throw error;
    }

    return {
      text: data.text,
      numPages: data.numPages || clientParsedPages || 1,
      method: 'pdf-server-api',
    };
  } catch (serverErr) {
    throw serverErr;
  }
}
