/**
 * Advanced PDF Text Extraction & Scanned Document OCR Engine
 * Module 1: Layout-Aware Coordinate Extraction & Preprocessed Tesseract.js OCR
 */

/**
 * Extracts selectable text from a PDF or runs OCR on scanned pages
 * @param {File} file - The uploaded PDF file
 * @param {Function} [onProgress] - Optional callback for live progress reporting
 * @returns {Promise<{
 *   text: string,
 *   numPages: number,
 *   pagesData: Array<{ pageNum: number, text: string }>,
 *   method: string,
 *   isOcr: boolean
 * }>}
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

  const MAX_SIZE_MB = 20;
  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    throw new Error(`File size exceeds ${MAX_SIZE_MB}MB limit. Please upload a smaller PDF.`);
  }

  let clientParsedPages = 0;

  // 2. Client-side layout-aware extraction with PDF.js (Digital Text First)
  try {
    onProgress?.({
      stage: 'reading',
      percent: 10,
      message: 'Reading PDF document structure & text coordinates...',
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
      percent: 25,
      message: `Analyzing spatial layout of ${pdf.numPages} page${pdf.numPages > 1 ? 's' : ''}...`,
    });

    let fullDigitalText = '';
    const pagesData = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();

      // Extract and sort items by visual spatial coordinates: Y descending (top to bottom), X ascending (left to right)
      const pageText = reconstructPageTextFromCoordinates(textContent.items);

      if (pageText.trim()) {
        fullDigitalText += `--- Page ${pageNum} ---\n` + pageText.trim() + '\n\n';
        pagesData.push({ pageNum, text: pageText.trim() });
      }
    }

    const cleanedDigitalText = fullDigitalText.trim();
    const alphanumericCount = (cleanedDigitalText.match(/[a-zA-Z0-9]/g) || []).length;

    // If substantial digital text found, return immediately
    if (alphanumericCount >= 20) {
      onProgress?.({
        stage: 'complete',
        percent: 100,
        message: 'Layout-aware text extraction complete.',
      });

      return {
        text: cleanedDigitalText,
        numPages: pdf.numPages,
        pagesData,
        method: 'pdf.js-coordinate-aware',
        isOcr: false,
      };
    }

    // 3. SCANNED PDF FALLBACK: In-Browser OCR with Canvas Image Preprocessing
    console.info('Digital text missing (<20 chars). Running Tesseract.js OCR with contrast preprocessing...');
    onProgress?.({
      stage: 'ocr_init',
      percent: 30,
      message: 'Scanned image PDF detected. Preprocessing image canvas & initializing OCR engine...',
    });

    const ocrResult = await performOcrOnPdf(pdf, onProgress);

    if (ocrResult.text && ocrResult.text.trim().length > 10) {
      return {
        text: ocrResult.text,
        numPages: pdf.numPages,
        pagesData: ocrResult.pagesData,
        method: 'tesseract-ocr-preprocessed',
        isOcr: true,
      };
    }

    throw new Error('OCR was unable to detect readable text in this scanned document. The scan may be blurry or blank.');
  } catch (err) {
    console.warn('Client extraction issue:', err.message);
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
        pagesData: [{ pageNum: 1, text: data.text }],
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
 * Reconstructs natural human reading order from raw PDF.js spatial coordinate transforms
 * Preserves mathematical notation, set symbols, subscripts, superscripts, and paragraph boundaries.
 * @param {Array} rawItems - Array of PDF text content items
 * @returns {string} - Clean, structured text preserving paragraph and line boundaries
 */
export function reconstructPageTextFromCoordinates(rawItems) {
  if (!rawItems || rawItems.length === 0) return '';

  // Map to lightweight items with coordinates
  const items = rawItems
    .map((item) => ({
      str: item.str,
      x: item.transform[4],
      y: item.transform[5],
      width: item.width || 0,
      height: item.height || Math.abs(item.transform[0]) || 12,
    }))
    .filter((it) => it.str && it.str.trim().length > 0);

  if (items.length === 0) return '';

  // Sort top-to-bottom (Y descending in standard PDF coordinate space)
  items.sort((a, b) => b.y - a.y);

  // Group items into lines based on vertical proximity threshold
  // Set threshold to 0.55 * lineHeight (min 6px) to keep math subscripts, superscripts, and set braces on the same line
  const lines = [];
  let currentLine = [items[0]];
  let lineY = items[0].y;
  let lineHeight = items[0].height;

  for (let i = 1; i < items.length; i++) {
    const item = items[i];
    const yDiff = Math.abs(item.y - lineY);

    if (yDiff <= Math.max(lineHeight * 0.55, 6)) {
      currentLine.push(item);
    } else {
      lines.push({ items: currentLine, y: lineY, height: lineHeight });
      currentLine = [item];
      lineY = item.y;
      lineHeight = item.height;
    }
  }
  if (currentLine.length > 0) {
    lines.push({ items: currentLine, y: lineY, height: lineHeight });
  }

  // Sort each line horizontally (X ascending) and build line text with correct spacing
  let result = '';
  let prevLineY = null;

  for (let lIdx = 0; lIdx < lines.length; lIdx++) {
    const lineObj = lines[lIdx];
    lineObj.items.sort((a, b) => a.x - b.x);

    let lineStr = '';
    let prevItem = null;

    for (const it of lineObj.items) {
      if (prevItem) {
        const gap = it.x - (prevItem.x + prevItem.width);
        const yDiff = it.y - prevItem.y;
        const isSmaller = it.height < prevItem.height * 0.82;

        // Mathematical Superscript: smaller font elevated relative to previous character (x² -> x^2)
        if (isSmaller && yDiff >= 1.8 && /^[0-9a-zA-Z\+\-]$/.test(it.str.trim()) && !lineStr.endsWith('^')) {
          lineStr += '^' + it.str.trim();
        }
        // Mathematical Subscript: smaller font depressed relative to previous character (x₁ -> x_1)
        else if (isSmaller && yDiff <= -1.8 && /^[0-9a-zA-Z\+\-]$/.test(it.str.trim()) && !lineStr.endsWith('_')) {
          lineStr += '_' + it.str.trim();
        } else {
          // If there's an observable gap between characters, insert space
          if (gap > 2.5 && !lineStr.endsWith(' ') && !it.str.startsWith(' ')) {
            lineStr += ' ';
          }
          lineStr += it.str;
        }
      } else {
        lineStr += it.str;
      }
      prevItem = it;
    }

    const trimmedLine = normalizeMathematicalNotation(lineStr.trim());
    if (!trimmedLine) continue;

    if (prevLineY !== null) {
      const vGap = Math.abs(prevLineY - lineObj.y);
      // Large vertical gap indicates paragraph break
      if (vGap > lineObj.height * 1.6) {
        result += '\n\n';
      } else {
        result += '\n';
      }
    }

    result += trimmedLine;
    prevLineY = lineObj.y;
  }

  return normalizeMathematicalNotation(result);
}

/**
 * Normalizes mathematical Unicode characters, fractions, roots, and operators
 * Prevents x² from becoming x2, √25 from becoming 25, and 1/2 from becoming 12.
 */
export function normalizeMathematicalNotation(text) {
  if (!text || typeof text !== 'string') return '';

  return text
    // Fractions (½, ⅓, ¼, etc.) - must not merge into 12!
    .replace(/½/g, '1/2')
    .replace(/⅓/g, '1/3')
    .replace(/¼/g, '1/4')
    .replace(/⅔/g, '2/3')
    .replace(/¾/g, '3/4')
    .replace(/⅛/g, '1/8')
    .replace(/⅜/g, '3/8')
    .replace(/⅝/g, '5/8')
    .replace(/⅞/g, '7/8')
    // Superscripts (x² -> x^2) - x² must not become x2!
    .replace(/⁰/g, '^0')
    .replace(/¹/g, '^1')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/⁵/g, '^5')
    .replace(/⁶/g, '^6')
    .replace(/⁷/g, '^7')
    .replace(/⁸/g, '^8')
    .replace(/⁹/g, '^9')
    .replace(/⁺/g, '^+')
    .replace(/⁻/g, '^-')
    .replace(/ⁿ/g, '^n')
    .replace(/ˣ/g, '^x')
    // Subscripts (x₁ -> x_1)
    .replace(/₀/g, '_0')
    .replace(/₁/g, '_1')
    .replace(/₂/g, '_2')
    .replace(/₃/g, '_3')
    .replace(/₄/g, '_4')
    .replace(/₅/g, '_5')
    .replace(/₆/g, '_6')
    .replace(/₇/g, '_7')
    .replace(/₈/g, '_8')
    .replace(/₉/g, '_9')
    .replace(/ᵢ/g, '_i')
    .replace(/ⱼ/g, '_j')
    .replace(/ₙ/g, '_n')
    .replace(/ₖ/g, '_k')
    // Square roots: √25 must not become 25!
    .replace(/√\s*(\d+|[a-zA-Z])/g, '√($1)')
    // Mathematical inequalities & operators
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≠/g, '!=')
    .replace(/±/g, '+/-');
}

/**
 * Detects if mathematical text contains potential OCR noise or unclear notation
 */
export function detectUnclearMathematicalNotation(text) {
  if (!text) return { isUnclear: false, issues: [] };
  const issues = [];

  // Check for unmatched parentheses, brackets, or braces in math formulas
  const openParen = (text.match(/\(/g) || []).length;
  const closeParen = (text.match(/\)/g) || []).length;
  if (openParen !== closeParen) {
    issues.push(`Mismatched parentheses (open: ${openParen}, close: ${closeParen}).`);
  }

  const openBrace = (text.match(/\{/g) || []).length;
  const closeBrace = (text.match(/\}/g) || []).length;
  if (openBrace !== closeBrace) {
    issues.push(`Mismatched set braces (open: ${openBrace}, close: ${closeBrace}).`);
  }

  // Dangling square root symbol without operand
  if (/√\s*(?:$|[,\.\?\:\;])/.test(text)) {
    issues.push('Dangling square root symbol (√) detected without operand.');
  }

  return {
    isUnclear: issues.length > 0,
    issues,
  };
}

/**
 * Preprocesses canvas image (contrast enhancement & binarization) and runs Tesseract.js OCR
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
            percent: Math.min(95, 30 + Math.round(pageProgress * 0.65)),
            message: `Optical Character Recognition: ${m.status} (${pageProgress}%)...`,
          });
        }
      },
    });

    let fullOcrText = '';
    const pagesData = [];
    const totalPages = pdf.numPages;

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      onProgress?.({
        stage: 'ocr_page',
        percent: 30 + Math.round(((pageNum - 1) / totalPages) * 65),
        message: `Running OCR on page ${pageNum} of ${totalPages}...`,
      });

      const page = await pdf.getPage(pageNum);
      // High-DPI 2.0x scale
      const viewport = page.getViewport({ scale: 2.0 });

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      // Render PDF page to canvas
      await page.render({
        canvasContext: ctx,
        viewport,
      }).promise;

      // Image preprocessing: Grayscale + contrast stretch + thresholding
      preprocessCanvasForOcr(ctx, canvas.width, canvas.height);

      // Recognize text from preprocessed canvas
      const { data } = await worker.recognize(canvas);
      const pageText = postCleanOcrText(data.text || '');

      if (pageText) {
        fullOcrText += `--- Page ${pageNum} ---\n` + pageText + '\n\n';
        pagesData.push({ pageNum, text: pageText });
      }

      // Free canvas memory
      canvas.width = 0;
      canvas.height = 0;
    }

    onProgress?.({
      stage: 'ocr_complete',
      percent: 98,
      message: 'OCR extraction & preprocessing complete!',
    });

    return {
      text: fullOcrText.trim(),
      pagesData,
    };
  } finally {
    if (worker) {
      await worker.terminate().catch(() => {});
    }
  }
}

/**
 * Applies contrast enhancement filter on canvas pixel data to make faint scanned text dark & legible
 */
function preprocessCanvasForOcr(ctx, width, height) {
  try {
    const imgData = ctx.getImageData(0, 0, width, height);
    const d = imgData.data;

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];

      // Convert to luminance (grayscale)
      let gray = 0.299 * r + 0.587 * g + 0.114 * b;

      // Contrast stretch: make faint blacks darker and light backgrounds brighter
      gray = (gray - 128) * 1.35 + 128;

      // Clamp
      if (gray < 0) gray = 0;
      if (gray > 255) gray = 255;

      d[i] = gray;
      d[i + 1] = gray;
      d[i + 2] = gray;
    }

    ctx.putImageData(imgData, 0, 0);
  } catch (_) {
    // If CORS or getImageData fails, proceed with original canvas
  }
}

/**
 * Post-processes OCR text fixing broken hyphenations and standardizing mathematical symbols
 */
function postCleanOcrText(rawText) {
  if (!rawText) return '';

  const cleaned = rawText
    // Rejoin hyphenated line wraps (e.g. "com- \n puter" -> "computer")
    .replace(/(\w+)-\s*\n\s*(\w+)/g, '$1$2')
    // Standardize stray pipes to 'I' or '1'
    .replace(/(?<=\s)\|(?=\s)/g, 'I')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return normalizeMathematicalNotation(cleaned);
}
