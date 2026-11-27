import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

/**
 * SolveSphere Chat with Your Notes - Conversation Exporter
 * Module 10: Formatted Plain Text & Professional Academic PDF Generation
 */

/**
 * Sanitizes Unicode strings for standard PDF WinAnsi font encoding
 */
function sanitizeForPdf(str) {
  if (!str) return '';
  return String(str)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2194/g, '<->')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u2260/g, '!=')
    .replace(/\u2248/g, '~=')
    .replace(/\u00D7/g, 'x')
    .replace(/\u00F7/g, '/')
    .replace(/\u00B1/g, '+/-')
    .replace(/\u221E/g, 'inf')
    .replace(/\u03C0/g, 'pi')
    .replace(/\u03B1/g, 'alpha')
    .replace(/\u03B2/g, 'beta')
    .replace(/\u03B8/g, 'theta')
    .replace(/\u221A/g, 'sqrt')
    .replace(/\u2026/g, '...')
    // Math LaTeX conversions
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
    .replace(/\\sqrt\{([^}]+)\}/g, 'sqrt($1)')
    .replace(/\\times/g, 'x')
    .replace(/\\cdot/g, '*')
    .replace(/\\pm/g, '+/-')
    .replace(/\\leq/g, '<=')
    .replace(/\\geq/g, '>=')
    .replace(/\\neq/g, '!=')
    .replace(/\\infty/g, 'inf')
    .replace(/\\in/g, 'in')
    .replace(/\\subseteq/g, 'subset of')
    .replace(/\\cup/g, 'union')
    .replace(/\\cap/g, 'intersect')
    .replace(/\\int/g, 'Integral ')
    .replace(/\$\$/g, '')
    .replace(/\$/g, '')
    .replace(/\\boxed\{([^}]+)\}/g, '[Result: $1]')
    .replace(/\\mathbf\{([^}]+)\}/g, '$1')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/[^\x00-\x7F]/g, ' ') // Strip non-ASCII
    .replace(/[ \t]+/g, ' ');
}

/**
 * Splits a text into lines that fit within a maximum width
 */
function wrapText(text, font, fontSize, maxWidth) {
  if (!text) return [''];
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let currentLine = '';

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    const width = font.widthOfTextAtSize(candidate, fontSize);

    if (width <= maxWidth) {
      currentLine = candidate;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }

  if (currentLine) lines.push(currentLine);
  return lines.length > 0 ? lines : [''];
}

/**
 * Exports full conversation as formatted plain text
 * @param {Array<Object>} messages - Array of message objects { role, content, sources, timestamp }
 * @param {Array<Object>} documents - Array of uploaded document info { name, numPages }
 * @returns {string} - Formatted plain text transcript
 */
export function exportConversationAsTxt(messages = [], documents = []) {
  const dateStr = new Date().toLocaleString();
  const docList = documents.map(d => `${d.name} (${d.numPages || '?'} pages)`).join('\n  • ');

  let txt = `======================================================================\n`;
  txt += ` SOLVESPHERE - CHAT WITH YOUR NOTES TRANSCRIPT\n`;
  txt += ` Generated on: ${dateStr}\n`;
  txt += ` Reference Study Materials:\n  • ${docList || 'None'}\n`;
  txt += `======================================================================\n\n`;

  messages.forEach((msg, idx) => {
    const isUser = msg.role === 'user';
    const speaker = isUser ? 'STUDENT' : 'SOLVESPHERE AI TUTOR';
    const time = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : '';

    txt += `----------------------------------------------------------------------\n`;
    txt += `[#${idx + 1}] ${speaker} ${time ? `(${time})` : ''}\n`;
    txt += `----------------------------------------------------------------------\n`;
    txt += `${msg.content.trim()}\n\n`;

    if (!isUser && Array.isArray(msg.sources) && msg.sources.length > 0) {
      txt += `Supporting Sources:\n`;
      msg.sources.forEach(src => {
        txt += `  • Document: ${src.docName} | Page: ${src.pageNum}\n`;
        if (src.heading) txt += `    Section: ${src.heading}\n`;
      });
      txt += `\n`;
    }
  });

  txt += `======================================================================\n`;
  txt += ` End of Transcript • Powered by SolveSphere & Google Gemini\n`;
  txt += `======================================================================\n`;

  return txt;
}

/**
 * Exports conversation as a professional academic PDF using pdf-lib
 * @param {Array<Object>} messages - Array of conversation messages
 * @param {Array<Object>} documents - Array of document metadata
 * @param {string} [title='Study Notes Consultation'] - Document title
 * @returns {Promise<Uint8Array>} - Generated PDF bytes
 */
export async function exportConversationAsPdf(messages = [], documents = [], title = 'Study Notes Consultation') {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  // Palette: SolveSphere Navy, Indigo, Slate
  const colorNavy = rgb(0.06, 0.09, 0.16);       // #0f172a
  const colorIndigo = rgb(0.28, 0.35, 0.88);     // #4758e0
  const colorSlateDark = rgb(0.2, 0.25, 0.33);   // #334155
  const colorSlateLight = rgb(0.45, 0.52, 0.62); // #73849f
  const colorBorder = rgb(0.88, 0.91, 0.95);     // #e2e8f0
  const colorUserBg = rgb(0.96, 0.98, 1.0);      // #f5f8ff
  const colorAiBg = rgb(0.98, 0.99, 1.0);        // #fcfdff
  const colorSourceBg = rgb(0.94, 0.97, 1.0);    // #f0f7ff

  const PAGE_WIDTH = 595.28; // A4
  const PAGE_HEIGHT = 841.89;
  const MARGIN = 42;
  const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

  let currentPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let cursorY = PAGE_HEIGHT - MARGIN;

  // Function to ensure vertical space on page, adding a new page if necessary
  function ensureSpace(neededHeight) {
    if (cursorY - neededHeight < MARGIN + 40) {
      currentPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      cursorY = PAGE_HEIGHT - MARGIN;
      drawRunningHeader();
    }
  }

  function drawRunningHeader() {
    currentPage.drawText('SolveSphere • Chat with Your Notes', {
      x: MARGIN,
      y: PAGE_HEIGHT - 26,
      size: 8,
      font: fontBold,
      color: colorSlateLight,
    });
    currentPage.drawLine({
      start: { x: MARGIN, y: PAGE_HEIGHT - 32 },
      end: { x: PAGE_WIDTH - MARGIN, y: PAGE_HEIGHT - 32 },
      thickness: 0.5,
      color: colorBorder,
    });
  }

  // Draw Cover / Document Header
  currentPage.drawText('SolveSphere', {
    x: MARGIN,
    y: cursorY,
    size: 22,
    font: fontBold,
    color: colorIndigo,
  });
  cursorY -= 20;

  currentPage.drawText(sanitizeForPdf(title), {
    x: MARGIN,
    y: cursorY,
    size: 14,
    font: fontBold,
    color: colorNavy,
  });
  cursorY -= 16;

  const dateStr = `Generated: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`;
  currentPage.drawText(dateStr, {
    x: MARGIN,
    y: cursorY,
    size: 9,
    font: fontRegular,
    color: colorSlateLight,
  });
  cursorY -= 14;

  // Documents Reference Box
  if (documents && documents.length > 0) {
    const docNames = documents.map(d => `${d.name} (${d.numPages || '?'} pgs)`).join(' • ');
    currentPage.drawRectangle({
      x: MARGIN,
      y: cursorY - 18,
      width: CONTENT_WIDTH,
      height: 22,
      color: colorSourceBg,
      borderColor: colorBorder,
      borderWidth: 0.5,
    });

    currentPage.drawText(`Study Materials: ${sanitizeForPdf(docNames)}`, {
      x: MARGIN + 8,
      y: cursorY - 12,
      size: 8.5,
      font: fontBold,
      color: colorIndigo,
    });
    cursorY -= 30;
  } else {
    cursorY -= 10;
  }

  // Draw Conversation Entries
  messages.forEach((msg, idx) => {
    const isUser = msg.role === 'user';
    const speakerLabel = isUser ? `Student Question #${Math.floor(idx / 2) + 1}` : 'SolveSphere Academic Tutor';
    const cleanContent = sanitizeForPdf(msg.content);

    // Compute text lines
    const textLines = [];
    const paragraphs = cleanContent.split('\n');
    paragraphs.forEach(p => {
      if (!p.trim()) {
        textLines.push('');
      } else {
        const wrapped = wrapText(p, fontRegular, 9.5, CONTENT_WIDTH - 24);
        textLines.push(...wrapped);
      }
    });

    const lineHeight = 13;
    const sourcesHeight = (!isUser && msg.sources && msg.sources.length > 0)
      ? 18 + (msg.sources.length * 12)
      : 0;

    const blockHeight = 22 + (textLines.length * lineHeight) + sourcesHeight + 14;

    ensureSpace(Math.min(blockHeight, 200));

    // Entry Box Background
    const boxY = cursorY - blockHeight;
    currentPage.drawRectangle({
      x: MARGIN,
      y: boxY,
      width: CONTENT_WIDTH,
      height: blockHeight,
      color: isUser ? colorUserBg : colorAiBg,
      borderColor: isUser ? rgb(0.8, 0.88, 1.0) : colorBorder,
      borderWidth: 0.75,
    });

    // Speaker Title
    currentPage.drawText(speakerLabel, {
      x: MARGIN + 12,
      y: cursorY - 16,
      size: 10,
      font: fontBold,
      color: isUser ? colorIndigo : colorNavy,
    });

    let textY = cursorY - 32;

    // Draw message lines
    for (const line of textLines) {
      if (line) {
        currentPage.drawText(line, {
          x: MARGIN + 12,
          y: textY,
          size: 9.5,
          font: fontRegular,
          color: colorSlateDark,
        });
      }
      textY -= lineHeight;
    }

    // Draw Sources section if AI message
    if (!isUser && msg.sources && msg.sources.length > 0) {
      textY -= 4;
      currentPage.drawText('Document Citations & References:', {
        x: MARGIN + 12,
        y: textY,
        size: 8.5,
        font: fontBold,
        color: colorIndigo,
      });
      textY -= 12;

      msg.sources.forEach(src => {
        const srcText = `* ${src.docName} (Page ${src.pageNum}) ${src.heading ? `- ${src.heading}` : ''}`;
        currentPage.drawText(sanitizeForPdf(srcText), {
          x: MARGIN + 16,
          y: textY,
          size: 8,
          font: fontOblique,
          color: colorSlateLight,
        });
        textY -= 11;
      });
    }

    cursorY = boxY - 14;
  });

  // Number all pages
  const totalPages = pdfDoc.getPageCount();
  for (let i = 0; i < totalPages; i++) {
    const page = pdfDoc.getPage(i);
    page.drawLine({
      start: { x: MARGIN, y: 32 },
      end: { x: PAGE_WIDTH - MARGIN, y: 32 },
      thickness: 0.5,
      color: colorBorder,
    });

    page.drawText(`SolveSphere • Verified Academic Solutions`, {
      x: MARGIN,
      y: 20,
      size: 8,
      font: fontRegular,
      color: colorSlateLight,
    });

    const pageStr = `Page ${i + 1} of ${totalPages}`;
    const pageStrWidth = fontRegular.widthOfTextAtSize(pageStr, 8);
    page.drawText(pageStr, {
      x: PAGE_WIDTH - MARGIN - pageStrWidth,
      y: 20,
      size: 8,
      font: fontRegular,
      color: colorSlateLight,
    });
  }

  return await pdfDoc.save();
}
