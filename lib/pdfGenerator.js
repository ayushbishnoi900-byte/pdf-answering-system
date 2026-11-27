import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

/**
 * Sanitizes text for WinAnsi PDF font encoding, replacing common Unicode math/punctuation
 * with clean ASCII equivalents and removing unsupported characters so pdf-lib never throws.
 */
function sanitizeForWinAnsi(str) {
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
    .replace(/\u221E/g, 'infinity')
    .replace(/\u03BC/g, 'mu')
    .replace(/\u03C0/g, 'pi')
    .replace(/\u03B1/g, 'alpha')
    .replace(/\u03B2/g, 'beta')
    .replace(/\u03B3/g, 'gamma')
    .replace(/\u03B8/g, 'theta')
    .replace(/\u03BB/g, 'lambda')
    .replace(/\u03A3/g, 'Sigma')
    .replace(/\u0394/g, 'Delta')
    .replace(/\u2211/g, 'Sum')
    .replace(/\u222B/g, 'Integral')
    .replace(/\u221A/g, 'sqrt')
    .replace(/\u2026/g, '...')
    // Replace any remaining non-WinAnsi characters safely
    .replace(/[^\x20-\x7E\xA0-\xFF\n\r\t]/g, '');
}

/**
 * Strips basic markdown symbols for clean plain-text PDF layout while preserving structure
 */
function formatMarkdownForPdf(markdownText) {
  if (!markdownText) return [];
  const rawLines = markdownText.split(/\r?\n/);
  const formatted = [];

  for (const rawLine of rawLines) {
    let line = rawLine;
    let style = 'normal';

    if (/^#{1,4}\s+/.test(line)) {
      line = line.replace(/^#{1,4}\s+/, '').trim();
      style = 'heading';
    } else if (/^\s*[\-\*\•]\s+/.test(line)) {
      line = '  * ' + line.replace(/^\s*[\-\*\•]\s+/, '').trim();
      style = 'bullet';
    } else if (/^\s*\d+[\.\)]\s+/.test(line)) {
      line = '  ' + line.trim();
      style = 'bullet';
    } else if (/^\s*```/.test(line)) {
      continue;
    }

    // Clean inline markdown and LaTeX delimiters
    line = line
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\$\$([\s\S]*?)\$\$/g, '$1')
      .replace(/\$([^$]+)\$/g, '$1')
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
      .replace(/\\sqrt\{([^}]+)\}/g, 'sqrt($1)')
      .replace(/\\times/g, 'x')
      .replace(/\\cdot/g, '*')
      .replace(/\\leq/g, '<=')
      .replace(/\\geq/g, '>=')
      .replace(/\\neq/g, '!=')
      .replace(/\\approx/g, '~=');

    formatted.push({
      text: sanitizeForWinAnsi(line),
      style,
    });
  }

  return formatted;
}

/**
 * Word-wraps a line of text to fit within maxWidth using the given font and fontSize
 */
function wrapText(text, font, fontSize, maxWidth) {
  if (!text) return [''];
  const words = text.split(/\s+/);
  const lines = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const width = font.widthOfTextAtSize(testLine, fontSize);
    if (width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }
  return lines;
}

/**
 * Generates a formatted PDF document from AI answers and triggers browser download.
 */
export async function generateAnswersPdf(answers, answerLength = 'detailed') {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const marginX = 48;
  const marginTop = 52;
  const marginBottom = 52;
  const maxContentWidth = pageWidth - marginX * 2;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let cursorY = pageHeight - marginTop;

  const addNewPage = () => {
    page = pdfDoc.addPage([pageWidth, pageHeight]);
    cursorY = pageHeight - marginTop;
  };

  const ensureSpace = (neededHeight) => {
    if (cursorY - neededHeight < marginBottom) {
      addNewPage();
    }
  };

  // Document Header Banner
  page.drawRectangle({
    x: marginX,
    y: cursorY - 62,
    width: maxContentWidth,
    height: 66,
    color: rgb(0.95, 0.97, 1),
    borderColor: rgb(0.82, 0.87, 0.96),
    borderWidth: 1,
  });

  page.drawText('AI PDF Question Answering System (PDF AI)', {
    x: marginX + 14,
    y: cursorY - 22,
    size: 14,
    font: fontBold,
    color: rgb(0.08, 0.25, 0.55),
  });

  const metaLine = sanitizeForWinAnsi(
    `Generated: ${new Date().toLocaleDateString()} | Depth: ${answerLength.toUpperCase()} | Questions: ${answers.length}`
  );
  page.drawText(metaLine, {
    x: marginX + 14,
    y: cursorY - 42,
    size: 9.5,
    font: fontRegular,
    color: rgb(0.35, 0.42, 0.52),
  });

  cursorY -= 84;

  // Render each Q&A item
  for (let i = 0; i < answers.length; i++) {
    const item = answers[i];
    const qNum = sanitizeForWinAnsi(item.question_number || String(i + 1));
    const qText = sanitizeForWinAnsi(item.question || '');

    ensureSpace(50);

    // Question Header
    const qHeaderLines = wrapText(`Q${qNum}. ${qText}`, fontBold, 11, maxContentWidth - 16);
    const headerBoxHeight = qHeaderLines.length * 15 + 14;

    ensureSpace(headerBoxHeight + 16);

    page.drawRectangle({
      x: marginX,
      y: cursorY - headerBoxHeight + 10,
      width: maxContentWidth,
      height: headerBoxHeight,
      color: rgb(0.96, 0.96, 0.99),
      borderColor: rgb(0.85, 0.85, 0.95),
      borderWidth: 0.8,
    });

    let qLineY = cursorY - 4;
    for (const line of qHeaderLines) {
      page.drawText(line, {
        x: marginX + 10,
        y: qLineY,
        size: 11,
        font: fontBold,
        color: rgb(0.12, 0.16, 0.26),
      });
      qLineY -= 15;
    }

    cursorY -= headerBoxHeight + 6;

    // Answer Lines
    const parsedLines = formatMarkdownForPdf(item.answer);
    for (const entry of parsedLines) {
      if (!entry.text.trim()) {
        cursorY -= 6;
        continue;
      }

      const isHeading = entry.style === 'heading';
      const font = isHeading ? fontBold : fontRegular;
      const fontSize = isHeading ? 10.5 : 9.8;
      const lineHeight = isHeading ? 16 : 14;
      const textColor = isHeading ? rgb(0.15, 0.28, 0.55) : rgb(0.2, 0.24, 0.31);
      const indent = entry.style === 'bullet' ? 8 : 0;

      const wrapped = wrapText(entry.text, font, fontSize, maxContentWidth - indent);
      for (const wLine of wrapped) {
        ensureSpace(lineHeight + 4);
        page.drawText(wLine, {
          x: marginX + indent,
          y: cursorY,
          size: fontSize,
          font,
          color: textColor,
        });
        cursorY -= lineHeight;
      }
    }

    cursorY -= 16;
  }

  // Add page numbers to all pages
  const pages = pdfDoc.getPages();
  const totalPages = pages.length;
  pages.forEach((p, idx) => {
    p.drawText(`PDF AI - Page ${idx + 1} of ${totalPages}`, {
      x: pageWidth / 2 - 40,
      y: 24,
      size: 8.5,
      font: fontRegular,
      color: rgb(0.5, 0.55, 0.62),
    });
  });

  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `PDF_AI_Answers_${new Date().toISOString().slice(0, 10)}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
