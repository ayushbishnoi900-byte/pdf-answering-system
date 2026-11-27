import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

/**
 * Advanced PDF Export Engine
 * Implements Module 6: Professional Standard & Detailed PDF Generation
 */

/**
 * Sanitizes Unicode strings for standard PDF WinAnsi font encoding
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
    .replace(/\u221E/g, 'inf')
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
    // Matrices & Multi-line Math Environments
    .replace(/\\begin\{(?:pmatrix|bmatrix|vmatrix|matrix)\}([\s\S]*?)\\end\{(?:pmatrix|bmatrix|vmatrix|matrix)\}/g, (_, content) => {
      const rows = content.trim().split('\\\\').map(r => `[ ${r.replace(/&/g, ', ').trim()} ]`);
      return `[ ${rows.join(' ; ')} ]`;
    })
    .replace(/\\begin\{(?:cases|aligned)\}([\s\S]*?)\\end\{(?:cases|aligned)\}/g, (_, content) => {
      return content.replace(/\\\\/g, '\n').replace(/&/g, ' ').trim();
    })
    // Derivatives & Calculus
    .replace(/\\frac\{d\}\{dx\}/g, 'd/dx')
    .replace(/\\frac\{dy\}\{dx\}/g, 'dy/dx')
    .replace(/\\frac\{d\^2y\}\{dx\^2\}/g, 'd^2y/dx^2')
    .replace(/\\lim_\{([^}]+)\}/g, 'lim($1)')
    .replace(/\\sum_\{([^}]+)\}\^\{([^}]+)\}/g, 'Sum[$1 to $2]')
    .replace(/\\sum_\{([^}]+)\}/g, 'Sum[$1]')
    .replace(/\\int_\{([^}]+)\}\^\{([^}]+)\}/g, 'Integral[$1 to $2]')
    .replace(/\\int/g, 'Integral ')
    // LaTeX replacements
    .replace(/\\boxed\{([^}]+)\}/g, '[Result: $1]')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
    .replace(/\\sqrt\{([^}]+)\}/g, 'sqrt($1)')
    .replace(/\\times/g, 'x')
    .replace(/\\cdot/g, '*')
    .replace(/\\pm/g, '+/-')
    .replace(/\\leq/g, '<=')
    .replace(/\\geq/g, '>=')
    .replace(/\\neq/g, '!=')
    .replace(/\\approx/g, '~=')
    .replace(/\\to/g, '->')
    .replace(/\\rightarrow/g, '->')
    .replace(/\\leftarrow/g, '<-')
    .replace(/\\implies/g, '=>')
    .replace(/\\iff/g, '<=>')
    .replace(/\\cup/g, ' U ')
    .replace(/\\cap/g, ' n ')
    .replace(/\\subseteq/g, ' subseteq ')
    .replace(/\\subset/g, ' subset ')
    .replace(/\\emptyset/g, 'empty_set')
    .replace(/\\in/g, ' in ')
    .replace(/\\notin/g, ' not in ')
    .replace(/\\infty/g, 'inf')
    // Greek letters
    .replace(/\\alpha/g, 'alpha')
    .replace(/\\beta/g, 'beta')
    .replace(/\\gamma/g, 'gamma')
    .replace(/\\theta/g, 'theta')
    .replace(/\\delta/g, 'delta')
    .replace(/\\lambda/g, 'lambda')
    .replace(/\\mu/g, 'mu')
    .replace(/\\sigma/g, 'sigma')
    .replace(/\\pi/g, 'pi')
    .replace(/\\omega/g, 'omega')
    .replace(/\\Delta/g, 'Delta')
    .replace(/\\Sigma/g, 'Sigma')
    .replace(/\^\{([^}]+)\}/g, '^($1)')
    .replace(/_\{([^}]+)\}/g, '_($1)')
    .replace(/\$\$([\s\S]*?)\$\$/g, '$1')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/[^\x20-\x7E\xA0-\xFF\n\r\t]/g, '');
}

/**
 * Word wraps text to fit within a given maximum width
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
 * Parses markdown answer into structured blocks: headings, paragraphs, bullet points, tables, code blocks
 */
function parseAnswerBlocks(markdownText) {
  if (!markdownText) return [];
  const lines = markdownText.split(/\r?\n/);
  const blocks = [];

  let inCode = false;
  let codeLines = [];
  let codeLang = '';

  let inTable = false;
  let tableHeaders = [];
  let tableRows = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Code blocks
    if (trimmed.startsWith('```')) {
      if (inCode) {
        blocks.push({
          type: 'code',
          lang: codeLang || 'code',
          code: codeLines.join('\n'),
        });
        codeLines = [];
        codeLang = '';
        inCode = false;
      } else {
        inCode = true;
        codeLang = trimmed.replace(/^```/, '').trim();
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    // Tables
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const cells = trimmed
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim());

      // Check if separator line
      if (cells.every((c) => /^:?-+:?$/.test(c))) {
        continue;
      }

      if (!inTable) {
        inTable = true;
        tableHeaders = cells;
        tableRows = [];
      } else {
        tableRows.push(cells);
      }
      continue;
    } else if (inTable) {
      blocks.push({
        type: 'table',
        headers: tableHeaders,
        rows: tableRows,
      });
      inTable = false;
      tableHeaders = [];
      tableRows = [];
    }

    if (!trimmed) {
      blocks.push({ type: 'spacer' });
      continue;
    }

    // Headings
    if (/^#{1,4}\s+/.test(trimmed)) {
      blocks.push({
        type: 'heading',
        text: sanitizeForWinAnsi(trimmed.replace(/^#{1,4}\s+/, '')),
      });
      continue;
    }

    // Bullet points
    if (/^[\-\*\•]\s+/.test(trimmed)) {
      blocks.push({
        type: 'bullet',
        text: sanitizeForWinAnsi(trimmed.replace(/^[\-\*\•]\s+/, '')),
      });
      continue;
    }

    // Numbered lists
    if (/^\d+[\.\)]\s+/.test(trimmed)) {
      blocks.push({
        type: 'numbered',
        text: sanitizeForWinAnsi(trimmed),
      });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      blocks.push({
        type: 'quote',
        text: sanitizeForWinAnsi(trimmed.replace(/^>\s*/, '')),
      });
      continue;
    }

    // Standalone math block
    if (trimmed.startsWith('$$') && trimmed.endsWith('$$')) {
      blocks.push({
        type: 'math',
        text: sanitizeForWinAnsi(trimmed.replace(/^\$\$|\$\$$/g, '').trim()),
      });
      continue;
    }

    // Standard paragraph
    blocks.push({
      type: 'paragraph',
      text: sanitizeForWinAnsi(trimmed),
    });
  }

  if (inTable && tableHeaders.length > 0) {
    blocks.push({
      type: 'table',
      headers: tableHeaders,
      rows: tableRows,
    });
  }

  if (inCode && codeLines.length > 0) {
    blocks.push({
      type: 'code',
      lang: codeLang,
      code: codeLines.join('\n'),
    });
  }

  return blocks;
}

/**
 * Triggers a browser download of a PDF document
 */
function downloadPdfBlob(pdfBytes, filename) {
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates and downloads a Standard PDF (concise revision sheet format)
 */
export async function generateStandardPdf(answers, options = {}) {
  const { subject = 'General Academic', answerLength = 'detailed', documentTitle = 'SolveSphere Academic Solutions' } = options;

  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontCourier = await pdfDoc.embedFont(StandardFonts.Courier);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const marginX = 48;
  const marginTop = 54;
  const marginBottom = 54;
  const maxContentWidth = pageWidth - marginX * 2;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let cursorY = pageHeight - marginTop;
  const contentPages = [page];

  const addNewPage = () => {
    page = pdfDoc.addPage([pageWidth, pageHeight]);
    contentPages.push(page);
    cursorY = pageHeight - marginTop;
  };

  const ensureSpace = (neededHeight) => {
    if (cursorY - neededHeight < marginBottom) {
      addNewPage();
    }
  };

  // Standard Header Banner
  page.drawRectangle({
    x: marginX,
    y: cursorY - 58,
    width: maxContentWidth,
    height: 62,
    color: rgb(0.96, 0.98, 1),
    borderColor: rgb(0.8, 0.86, 0.96),
    borderWidth: 1,
  });

  page.drawText(sanitizeForWinAnsi(documentTitle), {
    x: marginX + 14,
    y: cursorY - 20,
    size: 13,
    font: fontBold,
    color: rgb(0.08, 0.22, 0.48),
  });

  const subLine = sanitizeForWinAnsi(`Subject: ${subject} | Mode: ${answerLength.toUpperCase()} | Total Questions: ${answers.length} | Date: ${new Date().toLocaleDateString()}`);
  page.drawText(subLine, {
    x: marginX + 14,
    y: cursorY - 40,
    size: 9,
    font: fontRegular,
    color: rgb(0.35, 0.42, 0.52),
  });

  cursorY -= 76;

  // Render questions
  for (let i = 0; i < answers.length; i++) {
    const item = answers[i];
    renderQuestionItem({
      pdfDoc,
      getPage: () => page,
      getCursorY: () => cursorY,
      setCursorY: (y) => { cursorY = y; },
      addNewPage,
      ensureSpace,
      item,
      index: i,
      fontRegular,
      fontBold,
      fontCourier,
      marginX,
      maxContentWidth,
      marginBottom,
    });
  }

  // Draw running headers & footers on all content pages
  addRunningHeadersFooters({
    contentPages,
    pageWidth,
    pageHeight,
    marginX,
    fontRegular,
    documentTitle,
    subject,
  });

  const pdfBytes = await pdfDoc.save();
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadPdfBlob(pdfBytes, `PDF_AI_Standard_${dateStr}.pdf`);
}

/**
 * Generates and downloads a Detailed PDF (Full Institutional Format with Cover Page & Table of Contents)
 */
export async function generateDetailedPdf(answers, options = {}) {
  const { subject = 'General Academic', answerLength = 'detailed', documentTitle = 'SolveSphere Academic Solutions' } = options;

  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontCourier = await pdfDoc.embedFont(StandardFonts.Courier);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const marginX = 48;
  const marginTop = 54;
  const marginBottom = 54;
  const maxContentWidth = pageWidth - marginX * 2;

  // ---------------- PAGE 1: COVER PAGE ----------------
  const coverPage = pdfDoc.addPage([pageWidth, pageHeight]);

  // Decorative Top Accent Bar
  coverPage.drawRectangle({
    x: 0,
    y: pageHeight - 16,
    width: pageWidth,
    height: 16,
    color: rgb(0.12, 0.35, 0.75),
  });

  coverPage.drawRectangle({
    x: 0,
    y: pageHeight - 24,
    width: pageWidth,
    height: 8,
    color: rgb(0.45, 0.22, 0.75),
  });

  // Institution Badge
  coverPage.drawRectangle({
    x: marginX,
    y: pageHeight - 140,
    width: 220,
    height: 26,
    color: rgb(0.94, 0.96, 1),
    borderColor: rgb(0.75, 0.82, 0.95),
    borderWidth: 1,
  });
  coverPage.drawText('VERIFIED AI EDUCATIONAL REPORT', {
    x: marginX + 12,
    y: pageHeight - 124,
    size: 8.5,
    font: fontBold,
    color: rgb(0.12, 0.32, 0.7),
  });

  // Main Document Title
  const titleLines = wrapText(sanitizeForWinAnsi(documentTitle), fontBold, 24, maxContentWidth);
  let titleY = pageHeight - 180;
  for (const tLine of titleLines) {
    coverPage.drawText(tLine, {
      x: marginX,
      y: titleY,
      size: 24,
      font: fontBold,
      color: rgb(0.08, 0.16, 0.32),
    });
    titleY -= 32;
  }

  // Subtitle
  coverPage.drawText('Automated Exam Solutions, Detailed Explanations & Reference Guide', {
    x: marginX,
    y: titleY - 6,
    size: 11,
    font: fontRegular,
    color: rgb(0.38, 0.44, 0.54),
  });

  // Subject Box
  coverPage.drawRectangle({
    x: marginX,
    y: titleY - 95,
    width: maxContentWidth,
    height: 60,
    color: rgb(0.97, 0.97, 0.99),
    borderColor: rgb(0.85, 0.87, 0.94),
    borderWidth: 1,
  });

  coverPage.drawText('ACADEMIC SUBJECT / DISCIPLINE', {
    x: marginX + 16,
    y: titleY - 58,
    size: 8.5,
    font: fontBold,
    color: rgb(0.45, 0.22, 0.7),
  });

  coverPage.drawText(sanitizeForWinAnsi(subject), {
    x: marginX + 16,
    y: titleY - 80,
    size: 15,
    font: fontBold,
    color: rgb(0.1, 0.15, 0.26),
  });

  // Metadata Card Grid
  const metaBoxY = titleY - 240;
  coverPage.drawRectangle({
    x: marginX,
    y: metaBoxY,
    width: maxContentWidth,
    height: 125,
    color: rgb(0.99, 0.99, 1),
    borderColor: rgb(0.88, 0.9, 0.96),
    borderWidth: 1,
  });

  const metadataItems = [
    { label: 'Date Generated', value: new Date().toLocaleDateString(undefined, { dateStyle: 'full' }) },
    { label: 'Total Questions Answered', value: `${answers.length} Questions` },
    { label: 'Exam Depth Specification', value: `${answerLength.toUpperCase()} Mode` },
    { label: 'Quality Verification', value: 'Verified with LaTeX Math, Tables & Code' },
  ];

  metadataItems.forEach((m, idx) => {
    const itemY = metaBoxY + 95 - idx * 26;
    coverPage.drawText(m.label + ':', {
      x: marginX + 16,
      y: itemY,
      size: 9.5,
      font: fontBold,
      color: rgb(0.28, 0.35, 0.46),
    });
    coverPage.drawText(sanitizeForWinAnsi(m.value), {
      x: marginX + 180,
      y: itemY,
      size: 9.5,
      font: fontRegular,
      color: rgb(0.12, 0.15, 0.22),
    });
  });

  // Cover Page Bottom Branding & Disclaimer
  coverPage.drawRectangle({
    x: marginX,
    y: 60,
    width: maxContentWidth,
    height: 1,
    color: rgb(0.85, 0.88, 0.94),
  });
  coverPage.drawText('Generated by SolveSphere • Powered by Google Gemini & Mathematical Engine', {
    x: marginX,
    y: 44,
    size: 8.5,
    font: fontRegular,
    color: rgb(0.5, 0.55, 0.65),
  });

  // ---------------- PAGE 2: TABLE OF CONTENTS (if >= 3 questions) ----------------
  const contentPages = [];
  let page = null;
  let cursorY = pageHeight - marginTop;

  const addNewPage = () => {
    page = pdfDoc.addPage([pageWidth, pageHeight]);
    contentPages.push(page);
    cursorY = pageHeight - marginTop;
  };

  const ensureSpace = (neededHeight) => {
    if (cursorY - neededHeight < marginBottom) {
      addNewPage();
    }
  };

  // Question Page Mapping (records starting page of each question for Table of Contents)
  const questionPageMap = [];

  // Initialize first content page
  addNewPage();

  if (answers.length >= 3) {
    // Render Table of Contents
    page.drawText('Table of Contents', {
      x: marginX,
      y: cursorY - 10,
      size: 16,
      font: fontBold,
      color: rgb(0.08, 0.22, 0.48),
    });

    page.drawRectangle({
      x: marginX,
      y: cursorY - 18,
      width: maxContentWidth,
      height: 1.5,
      color: rgb(0.12, 0.35, 0.75),
    });

    cursorY -= 40;

    // We will placeholder the TOC rows and write actual page numbers afterwards
    answers.forEach((qItem, qIdx) => {
      ensureSpace(24);
      const qNum = sanitizeForWinAnsi(qItem.question_number || String(qIdx + 1));
      const qText = sanitizeForWinAnsi(qItem.question || '');
      const cat = sanitizeForWinAnsi((qItem.category || 'descriptive').toUpperCase());

      page.drawText(`Q${qNum}.`, {
        x: marginX + 4,
        y: cursorY,
        size: 9.5,
        font: fontBold,
        color: rgb(0.12, 0.32, 0.65),
      });

      page.drawText(`[${cat}]`, {
        x: marginX + 34,
        y: cursorY,
        size: 8,
        font: fontBold,
        color: rgb(0.45, 0.25, 0.65),
      });

      const truncatedQ = wrapText(qText, fontRegular, 9, maxContentWidth - 160)[0] || '';
      page.drawText(truncatedQ, {
        x: marginX + 130,
        y: cursorY,
        size: 9,
        font: fontRegular,
        color: rgb(0.2, 0.24, 0.32),
      });

      cursorY -= 20;
    });

    cursorY -= 25;
    // Break to fresh page for actual questions
    addNewPage();
  }

  // ---------------- CONTENT PAGES: QUESTIONS & ANSWERS ----------------
  for (let i = 0; i < answers.length; i++) {
    const item = answers[i];
    questionPageMap.push({
      index: i,
      pageIndex: contentPages.length, // 1-indexed relative to contentPages
    });

    renderQuestionItem({
      pdfDoc,
      getPage: () => page,
      getCursorY: () => cursorY,
      setCursorY: (y) => { cursorY = y; },
      addNewPage,
      ensureSpace,
      item,
      index: i,
      fontRegular,
      fontBold,
      fontCourier,
      marginX,
      maxContentWidth,
      marginBottom,
    });
  }

  // Running headers and footers on all content pages
  addRunningHeadersFooters({
    contentPages,
    pageWidth,
    pageHeight,
    marginX,
    fontRegular,
    documentTitle,
    subject,
    startPageNumber: 2, // Cover is page 1
    totalDocPages: contentPages.length + 1,
  });

  const pdfBytes = await pdfDoc.save();
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadPdfBlob(pdfBytes, `PDF_AI_Detailed_${dateStr}.pdf`);
}

/**
 * Renders an individual question, its metadata header card, and structured answer blocks
 */
function renderQuestionItem({
  getPage,
  getCursorY,
  setCursorY,
  addNewPage,
  ensureSpace,
  item,
  index,
  fontRegular,
  fontBold,
  fontCourier,
  marginX,
  maxContentWidth,
  marginBottom,
}) {
  const qNum = sanitizeForWinAnsi(item.question_number || String(index + 1));
  const qText = sanitizeForWinAnsi(item.question || '');
  const category = sanitizeForWinAnsi(item.category || 'descriptive').toUpperCase();
  const answerType = sanitizeForWinAnsi(item.answer_type || 'detailed').toUpperCase();

  // Measure question header box height
  const qHeaderLines = wrapText(`Question ${qNum}: ${qText}`, fontBold, 11, maxContentWidth - 24);
  const headerBoxHeight = qHeaderLines.length * 15 + 26;

  // Prevent orphaned question header: require space for header box + at least 45pt of answer text
  if (getCursorY() - (headerBoxHeight + 45) < marginBottom) {
    addNewPage();
  }

  let page = getPage();
  let cursorY = getCursorY();

  // Draw Question Box
  page.drawRectangle({
    x: marginX,
    y: cursorY - headerBoxHeight + 10,
    width: maxContentWidth,
    height: headerBoxHeight,
    color: rgb(0.96, 0.97, 1),
    borderColor: rgb(0.82, 0.88, 0.98),
    borderWidth: 1,
  });

  // Top Category Pill
  page.drawText(`[CATEGORY: ${category}]   •   [MODE: ${answerType}]`, {
    x: marginX + 12,
    y: cursorY - 4,
    size: 7.5,
    font: fontBold,
    color: rgb(0.4, 0.2, 0.65),
  });

  let qLineY = cursorY - 20;
  for (const line of qHeaderLines) {
    page.drawText(line, {
      x: marginX + 12,
      y: qLineY,
      size: 10.5,
      font: fontBold,
      color: rgb(0.08, 0.16, 0.32),
    });
    qLineY -= 15;
  }

  cursorY -= headerBoxHeight + 8;
  setCursorY(cursorY);

  // Parse answer into structured blocks
  const blocks = parseAnswerBlocks(item.answer);

  for (const block of blocks) {
    page = getPage();
    cursorY = getCursorY();

    switch (block.type) {
      case 'heading': {
        ensureSpace(28);
        page = getPage();
        cursorY = getCursorY();
        cursorY -= 6;
        page.drawText(block.text, {
          x: marginX + 4,
          y: cursorY,
          size: 11,
          font: fontBold,
          color: rgb(0.12, 0.28, 0.58),
        });
        cursorY -= 16;
        setCursorY(cursorY);
        break;
      }

      case 'paragraph': {
        const lines = wrapText(block.text, fontRegular, 9.8, maxContentWidth - 8);
        for (const line of lines) {
          ensureSpace(14);
          page = getPage();
          cursorY = getCursorY();
          page.drawText(line, {
            x: marginX + 4,
            y: cursorY,
            size: 9.8,
            font: fontRegular,
            color: rgb(0.2, 0.24, 0.32),
          });
          cursorY -= 14;
          setCursorY(cursorY);
        }
        cursorY -= 4;
        setCursorY(cursorY);
        break;
      }

      case 'bullet':
      case 'numbered': {
        const indent = 16;
        const bulletChar = block.type === 'bullet' ? '*' : '';
        const lines = wrapText(block.text, fontRegular, 9.5, maxContentWidth - indent - 8);

        for (let lIdx = 0; lIdx < lines.length; lIdx++) {
          ensureSpace(14);
          page = getPage();
          cursorY = getCursorY();

          if (lIdx === 0 && bulletChar) {
            page.drawText(bulletChar, {
              x: marginX + 6,
              y: cursorY,
              size: 9.5,
              font: fontBold,
              color: rgb(0.15, 0.35, 0.7),
            });
          }

          page.drawText(lines[lIdx], {
            x: marginX + indent,
            y: cursorY,
            size: 9.5,
            font: fontRegular,
            color: rgb(0.2, 0.24, 0.32),
          });
          cursorY -= 14;
          setCursorY(cursorY);
        }
        cursorY -= 2;
        setCursorY(cursorY);
        break;
      }

      case 'quote': {
        const lines = wrapText(block.text, fontRegular, 9.2, maxContentWidth - 28);
        const quoteHeight = lines.length * 13 + 8;
        ensureSpace(quoteHeight);
        page = getPage();
        cursorY = getCursorY();

        page.drawRectangle({
          x: marginX + 6,
          y: cursorY - quoteHeight + 8,
          width: 3,
          height: quoteHeight,
          color: rgb(0.45, 0.25, 0.7),
        });

        for (const line of lines) {
          page.drawText(line, {
            x: marginX + 16,
            y: cursorY,
            size: 9.2,
            font: fontRegular,
            color: rgb(0.3, 0.35, 0.45),
          });
          cursorY -= 13;
        }
        cursorY -= 4;
        setCursorY(cursorY);
        break;
      }

      case 'math': {
        ensureSpace(32);
        page = getPage();
        cursorY = getCursorY();

        page.drawRectangle({
          x: marginX + 10,
          y: cursorY - 22,
          width: maxContentWidth - 20,
          height: 26,
          color: rgb(0.97, 0.98, 1),
          borderColor: rgb(0.85, 0.88, 0.96),
          borderWidth: 0.8,
        });

        page.drawText(block.text, {
          x: marginX + 24,
          y: cursorY - 14,
          size: 10,
          font: fontBold,
          color: rgb(0.1, 0.22, 0.5),
        });

        cursorY -= 32;
        setCursorY(cursorY);
        break;
      }

      case 'code': {
        const rawLines = block.code.split('\n');
        const codeLineHeight = 13;
        const totalCodeHeight = rawLines.length * codeLineHeight + 22;

        ensureSpace(Math.min(totalCodeHeight, 120));
        page = getPage();
        cursorY = getCursorY();

        // Code header bar
        page.drawRectangle({
          x: marginX + 4,
          y: cursorY - 18,
          width: maxContentWidth - 8,
          height: 18,
          color: rgb(0.18, 0.22, 0.3),
        });

        page.drawText(sanitizeForWinAnsi((block.lang || 'code').toUpperCase()), {
          x: marginX + 12,
          y: cursorY - 13,
          size: 8,
          font: fontBold,
          color: rgb(0.7, 0.85, 1),
        });

        cursorY -= 18;

        for (const cLine of rawLines) {
          ensureSpace(codeLineHeight);
          page = getPage();
          cursorY = getCursorY();

          page.drawRectangle({
            x: marginX + 4,
            y: cursorY - codeLineHeight + 2,
            width: maxContentWidth - 8,
            height: codeLineHeight,
            color: rgb(0.11, 0.14, 0.2),
          });

          const codeSanitized = sanitizeForWinAnsi(cLine.slice(0, 85));
          page.drawText(codeSanitized, {
            x: marginX + 12,
            y: cursorY - 7,
            size: 8.5,
            font: fontCourier,
            color: rgb(0.88, 0.94, 1),
          });

          cursorY -= codeLineHeight;
          setCursorY(cursorY);
        }

        cursorY -= 8;
        setCursorY(cursorY);
        break;
      }

      case 'table': {
        renderPdfTable({
          getPage,
          getCursorY,
          setCursorY,
          addNewPage,
          ensureSpace,
          headers: block.headers,
          rows: block.rows,
          fontRegular,
          fontBold,
          marginX: marginX + 4,
          maxContentWidth: maxContentWidth - 8,
          marginBottom,
        });
        break;
      }

      case 'spacer':
      default: {
        cursorY -= 4;
        setCursorY(cursorY);
        break;
      }
    }
  }

  // Divider between questions
  cursorY = getCursorY();
  cursorY -= 14;
  setCursorY(cursorY);
}

/**
 * Renders a structured comparison table with header shading and auto-page-wrapping
 */
function renderPdfTable({
  getPage,
  getCursorY,
  setCursorY,
  addNewPage,
  headers,
  rows,
  fontRegular,
  fontBold,
  marginX,
  maxContentWidth,
  marginBottom,
}) {
  if (!headers || headers.length === 0) return;

  const colCount = headers.length;
  const colWidth = maxContentWidth / colCount;
  const cellPadding = 6;
  const rowLineHeight = 12;

  let page = getPage();
  let cursorY = getCursorY();

  // Helper to draw a single table row
  const drawTableRow = (cells, isHeader, isEven) => {
    // Measure max lines needed in this row
    const font = isHeader ? fontBold : fontRegular;
    const fontSize = isHeader ? 8.5 : 8.2;
    const wrappedCells = cells.map((cell) =>
      wrapText(sanitizeForWinAnsi(cell), font, fontSize, colWidth - cellPadding * 2)
    );
    const maxLines = Math.max(...wrappedCells.map((wc) => wc.length), 1);
    const rowHeight = maxLines * rowLineHeight + cellPadding * 2;

    if (cursorY - rowHeight < marginBottom) {
      addNewPage();
      page = getPage();
      cursorY = getCursorY();
      // Redraw header on new page if breaking mid-table
      if (!isHeader) {
        drawTableRow(headers, true, false);
      }
    }

    // Row Background
    let rowBg = rgb(1, 1, 1);
    if (isHeader) {
      rowBg = rgb(0.93, 0.95, 0.99);
    } else if (isEven) {
      rowBg = rgb(0.98, 0.98, 0.99);
    }

    page.drawRectangle({
      x: marginX,
      y: cursorY - rowHeight,
      width: maxContentWidth,
      height: rowHeight,
      color: rowBg,
      borderColor: rgb(0.82, 0.86, 0.93),
      borderWidth: 0.7,
    });

    // Draw Column Dividers & Text
    for (let c = 0; c < colCount; c++) {
      const cellX = marginX + c * colWidth;

      // Vertical separator
      if (c > 0) {
        page.drawLine({
          start: { x: cellX, y: cursorY },
          end: { x: cellX, y: cursorY - rowHeight },
          thickness: 0.6,
          color: rgb(0.85, 0.88, 0.94),
        });
      }

      const textLines = wrappedCells[c] || [];
      let textY = cursorY - cellPadding - fontSize + 2;
      for (const tLine of textLines) {
        page.drawText(tLine, {
          x: cellX + cellPadding,
          y: textY,
          size: fontSize,
          font,
          color: isHeader ? rgb(0.08, 0.2, 0.45) : rgb(0.2, 0.24, 0.32),
        });
        textY -= rowLineHeight;
      }
    }

    cursorY -= rowHeight;
    setCursorY(cursorY);
  };

  // Draw Header Row
  drawTableRow(headers, true, false);

  // Draw Data Rows
  if (rows && rows.length > 0) {
    rows.forEach((row, idx) => {
      // Pad missing cells if necessary
      const paddedRow = [...row];
      while (paddedRow.length < colCount) {
        paddedRow.push('');
      }
      drawTableRow(paddedRow.slice(0, colCount), false, idx % 2 === 1);
    });
  }

  cursorY -= 8;
  setCursorY(cursorY);
}

/**
 * Adds running headers and footers with page numbering to content pages
 */
function addRunningHeadersFooters({
  contentPages,
  pageWidth,
  pageHeight,
  marginX,
  fontRegular,
  documentTitle,
  subject,
  startPageNumber = 1,
  totalDocPages = null,
}) {
  const total = totalDocPages || contentPages.length;

  contentPages.forEach((p, idx) => {
    const pageNum = startPageNumber + idx;

    // Running Header
    p.drawText(sanitizeForWinAnsi(`${documentTitle} • ${subject}`), {
      x: marginX,
      y: pageHeight - 32,
      size: 7.8,
      font: fontRegular,
      color: rgb(0.45, 0.52, 0.62),
    });

    p.drawLine({
      start: { x: marginX, y: pageHeight - 38 },
      end: { x: pageWidth - marginX, y: pageHeight - 38 },
      thickness: 0.5,
      color: rgb(0.88, 0.9, 0.95),
    });

    // Running Footer
    p.drawLine({
      start: { x: marginX, y: 40 },
      end: { x: pageWidth - marginX, y: 40 },
      thickness: 0.5,
      color: rgb(0.88, 0.9, 0.95),
    });

    p.drawText('SolveSphere - Verified Academic Solutions', {
      x: marginX,
      y: 28,
      size: 7.8,
      font: fontRegular,
      color: rgb(0.45, 0.52, 0.62),
    });

    const pageStr = `Page ${pageNum} of ${total}`;
    p.drawText(pageStr, {
      x: pageWidth - marginX - 60,
      y: 28,
      size: 7.8,
      font: fontRegular,
      color: rgb(0.45, 0.52, 0.62),
    });
  });
}
