/**
 * Advanced Question & Document Structure Parser
 * Module 1: High-Accuracy Question Identification, Heading Detection & Extraction Validation
 */

/**
 * Question number prefix pattern supporting:
 * - "Q1.", "Q.1", "Q1:", "Question 1:", "Question 1."
 * - "1.", "1)", "1:", "(1)"
 * - "1(a)", "1(b)", "1.a", "1.b"
 * - "(i)", "(ii)", "(iii)", "(iv)", "(v)"
 * - "A.", "B.", "C." (when capitalized and followed by a dot/parenthesis)
 * - "Problem 1:", "Exercise 1."
 */
export const QUESTION_PREFIX_REGEX = /^(?:(?:Q(?:uestion)?\.?\s*#?|Problem\s*#?|Exercise\s*#?|Task\s*#?)?\s*(\d+(?:\([a-z]\)|[a-z])?|\(?\d+\)|\(?[ivxlcdm]+\)|[A-Z])[\.\)\:\-]\s*)/i;

/**
 * Identifies document title, main headings, subheadings, and individual questions
 * @param {string} text - Full raw extracted text
 * @param {Array<{ pageNum: number, text: string }>} [pagesData] - Optional per-page text chunks
 * @returns {{
 *   documentTitle: string,
 *   headings: Array<{ title: string, level: 'title'|'main'|'sub', page: number }>,
 *   questions: Array<{
 *     id: number,
 *     question_number: string,
 *     question: string,
 *     source_page: number,
 *     sub_part?: string,
 *     category?: string
 *   }>,
 *   validation: {
 *     totalPagesProcessed: number,
 *     totalQuestions: number,
 *     isContinuous: boolean,
 *     missingSequence: string[],
 *     warnings: string[],
 *     summary: string
 *   }
 * }}
 */
export function parseDocumentAndQuestions(text, pagesData = []) {
  if (!text || typeof text !== 'string') {
    return {
      documentTitle: 'Extracted Document',
      headings: [],
      questions: [],
      validation: {
        totalPagesProcessed: 0,
        totalQuestions: 0,
        isContinuous: true,
        missingSequence: [],
        warnings: ['No text provided for analysis.'],
        summary: 'Empty document',
      },
    };
  }

  // Pre-normalize text while strictly preserving mathematical symbols (+, -, *, /, ^, _, =, etc.)
  let normalized = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\t ]+/g, ' ')
    .trim();

  // Normalize page-marker comments if present (e.g. "--- Page 1 ---")
  const pageRegex = /---\s*Page\s*(\d+)\s*---/gi;

  // Split into lines
  const lines = normalized.split('\n').map((l) => l.trim()).filter(Boolean);

  let detectedTitle = '';
  const detectedHeadings = [];
  const rawQuestions = [];

  let currentPage = 1;
  let currentQ = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check for page marker
    const pageMatch = /---\s*Page\s*(\d+)\s*---/i.exec(line);
    if (pageMatch) {
      currentPage = parseInt(pageMatch[1], 10);
      continue;
    }

    // Check for noise lines (copyright, page 1 of 5, etc.)
    if (isNoiseLine(line)) {
      continue;
    }

    // 1. Heading & Document Title Detection (top of page or uppercase/section patterns)
    if (isHeadingCandidate(line, i, lines)) {
      if (!detectedTitle && i < 5 && line.length > 5 && line.length < 80) {
        detectedTitle = line;
      }
      detectedHeadings.push({
        title: line,
        level: isSubheading(line) ? 'sub' : 'main',
        page: currentPage,
      });
      // Don't treat a pure heading as a question
      if (!line.includes('?') && !QUESTION_PREFIX_REGEX.test(line)) {
        continue;
      }
    }

    // 2. Question Boundary Detection
    const qMatch = QUESTION_PREFIX_REGEX.exec(line);
    const endsWithQuestion = line.endsWith('?');
    const isVerbStart = startsWithQuestionVerb(line);

    if (qMatch) {
      // New numbered question start (e.g. "1.", "Q1.", "1(a)", "(i)")
      if (currentQ) {
        rawQuestions.push(finalizeParsedQuestion(currentQ));
      }

      const qNumberRaw = qMatch[1] || '';
      const questionText = line.substring(qMatch[0].length).trim() || line;

      currentQ = {
        question_number: cleanQuestionNumber(qNumberRaw, rawQuestions.length + 1),
        text: questionText,
        source_page: currentPage,
      };
    } else if (currentQ) {
      // Check if line is a subquestion continuation like "(b) Explain..." or "(ii)..."
      const subMatch = /^\(([a-z]|[ivxlcdm]+)\)\s+/i.exec(line);

      if (subMatch) {
        // Subpart of current question - append cleanly
        currentQ.text += '\n' + line;
      } else if (
        (isVerbStart || endsWithQuestion) &&
        (currentQ.text.endsWith('?') || currentQ.text.endsWith('.')) &&
        currentQ.text.length > 25 &&
        line.length > 20 &&
        !isContextLeadIn(currentQ.text)
      ) {
        // Distinct unnumbered question following a completed question
        rawQuestions.push(finalizeParsedQuestion(currentQ));
        currentQ = {
          question_number: String(rawQuestions.length + 1),
          text: line,
          source_page: currentPage,
        };
      } else {
        // Multi-line question continuation (mathematical formulas, context, or wrapped sentence)
        currentQ.text += ' ' + line;
      }
    } else if (endsWithQuestion || isVerbStart) {
      // Unnumbered standalone question
      currentQ = {
        question_number: String(rawQuestions.length + 1),
        text: line,
        source_page: currentPage,
      };
    }
  }

  if (currentQ) {
    rawQuestions.push(finalizeParsedQuestion(currentQ));
  }

  // Filter valid questions
  const validQuestions = rawQuestions.filter((q) => isValidQuestionText(q.question));

  // Determine fallback document title if none detected
  if (!detectedTitle) {
    detectedTitle = detectedHeadings[0]?.title || 'Examination Question Paper';
  }

  // Run Extraction Validation
  const validation = runExtractionValidation(validQuestions, pagesData);

  return {
    documentTitle: detectedTitle,
    headings: detectedHeadings,
    questions: validQuestions.map((q, idx) => ({
      ...q,
      id: idx + 1,
      question_number: q.question_number,
      questionNumber: q.question_number,
      question: q.question,
      text: q.question,
      source_page: q.source_page,
      sourcePage: q.source_page,
    })),
    validation,
  };
}

/**
 * Validates extraction continuity and flags missing questions or suspicious gaps
 */
export function runExtractionValidation(questions = [], pagesData = 1) {
  const warnings = [];
  const totalQuestions = questions.length;
  const missingSequence = [];

  // Check numerical continuity for sequentially numbered questions (1, 2, 3...)
  const numericIds = questions
    .map((q) => parseInt(q.question_number || q.questionNumber, 10))
    .filter((n) => !isNaN(n));

  // Deduplicate for subquestions like 4(a), 4(b) which share number 4
  const uniqueNumbers = Array.from(new Set(numericIds)).sort((a, b) => a - b);

  let isContinuous = true;

  if (uniqueNumbers.length >= 2) {
    const min = uniqueNumbers[0];
    const max = uniqueNumbers[uniqueNumbers.length - 1];

    for (let expected = min; expected <= max; expected++) {
      if (!uniqueNumbers.includes(expected)) {
        isContinuous = false;
        missingSequence.push(`Q${expected}`);
      }
    }

    if (!isContinuous && missingSequence.length > 0) {
      warnings.push(`Potential missing question in sequence: gap detected (${missingSequence.join(', ')}).`);
    }
  }

  if (totalQuestions === 0) {
    warnings.push('No questions were automatically identified in this document.');
  }

  const totalPages = Array.isArray(pagesData)
    ? pagesData.length
    : typeof pagesData === 'number'
    ? pagesData
    : 1;

  const summary = isContinuous
    ? `Successfully extracted ${totalQuestions} question${totalQuestions === 1 ? '' : 's'} across ${totalPages} page${totalPages === 1 ? '' : 's'}. Continuous question sequence verified.`
    : `Extracted ${totalQuestions} questions across ${totalPages} pages. Notice: some numbers may have been skipped or formatted differently (${missingSequence.join(', ')}).`;

  return {
    totalPagesProcessed: totalPages,
    totalQuestions,
    questionCount: totalQuestions,
    isContinuous,
    isValid: isContinuous && totalQuestions > 0,
    missingSequence,
    warnings,
    summary,
  };
}

/**
 * Normalizes question number (e.g. "1(a)" -> "1(a)", "(i)" -> "i", "(1)" -> "1")
 */
function cleanQuestionNumber(raw, fallbackIndex) {
  if (!raw) return String(fallbackIndex);
  const trimmed = raw.trim();

  // If outer parens or brackets enclose a standalone number or roman numeral: (1) -> 1, [1] -> 1
  const matchEnclosed = /^\(([a-zA-Z0-9]+)\)$/.exec(trimmed) || /^\[([a-zA-Z0-9]+)\]$/.exec(trimmed);
  if (matchEnclosed && !/^\d+\([a-z]\)$/i.test(trimmed)) {
    return matchEnclosed[1].trim();
  }

  return trimmed;
}

/**
 * Finalizes question item text and properties
 */
function finalizeParsedQuestion(item) {
  let cleaned = item.text
    .replace(/\s+/g, ' ')
    .replace(/\s+([,;:\.\?])/g, '$1')
    .trim();

  // If question prefix was left inside text, trim it
  cleaned = cleaned.replace(QUESTION_PREFIX_REGEX, '').trim();

  return {
    question_number: String(item.question_number),
    question: cleaned,
    source_page: item.source_page || 1,
  };
}

/**
 * Checks if line is a potential document or chapter heading
 */
function isHeadingCandidate(line, index, allLines) {
  if (!line || line.length < 3 || line.length > 120) return false;

  // Explicit markdown heading
  if (/^#{1,3}\s+/.test(line)) return true;

  // Title or department heading at the top of the document
  if (index < 4) {
    if (/^(?:department|faculty|school|college|university|institute)\b/i.test(line)) return true;
    if (/examination|question paper|semester|test|assignment|final exam|mid exam/i.test(line)) return true;
  }

  // All uppercase short line (e.g. "SECTION A - CORE CONCEPTS", "PART II", "DEPARTMENT OF COMPUTER SCIENCE")
  const isAllUpper = line === line.toUpperCase() && /[A-Z]/.test(line);
  if (isAllUpper && line.length < 75) return true;

  // Common academic section starters
  if (/^(?:Section|Part|Chapter|Unit|Module|Group)\s+[A-Z0-9]/i.test(line)) return true;

  return false;
}

function isSubheading(line) {
  return /^(?:Section|Part|Sub-part|Question\s+Set|Group)\s+/i.test(line) || /^#{3,4}\s+/.test(line);
}

/**
 * Filters noise lines: page numbers, copyrights, website URLs, exam duration headers
 */
function isNoiseLine(line, index = 0) {
  const lower = line.toLowerCase();
  if (/^page\s+\d+(\s+of\s+\d+)?$/i.test(line)) return true;
  if (/^\d+$/i.test(line)) return true;
  if (lower.startsWith('copyright') || lower.startsWith('all rights reserved')) return true;
  if (lower.includes('www.') || lower.includes('http://') || lower.includes('https://')) return true;

  // Header duration and marks lines (not title)
  if (/^(?:time\s*[:=]|duration\s*[:=]|maximum\s*marks|max\s*marks|total\s*marks|instructions?\s*[:=])/i.test(line)) return true;
  if (/^time\s*:\s*\d+.*(?:marks|mins|hours)/i.test(line)) return true;

  return false;
}

function isContextLeadIn(line) {
  const stripped = line.toLowerCase().trim();
  const contextStarters = [
    'a ', 'an ', 'the ', 'consider ', 'suppose ', 'assume ', 'given ', 'let ',
    'in a ', 'in the ', 'for a ', 'for the '
  ];
  return contextStarters.some((s) => stripped.startsWith(s));
}

function startsWithQuestionVerb(line) {
  const verbs = [
    'what', 'why', 'how', 'when', 'where', 'who', 'whom', 'which', 'whose',
    'explain', 'describe', 'define', 'compare', 'contrast', 'discuss', 'list',
    'state', 'summarize', 'evaluate', 'analyze', 'calculate', 'prove', 'determine',
    'identify', 'differentiate', 'illustrate', 'write', 'give', 'name', 'justify',
    'solve', 'derive', 'show', 'can', 'could', 'is', 'are', 'was', 'were', 'do',
    'does', 'did', 'should', 'would', 'will'
  ];
  const firstWord = line.split(/[\s,\.\:\-\?]/)[0].toLowerCase();
  return verbs.includes(firstWord);
}

function isValidQuestionText(q) {
  if (!q || typeof q !== 'string') return false;
  const trimmed = q.trim();
  if (trimmed.length < 5) return false;
  if (trimmed.split(' ').length < 2) return false;
  return true;
}

/**
 * Backwards compatibility helper for existing callers
 */
export function extractQuestionsFromText(text) {
  const res = parseDocumentAndQuestions(text);
  return res.questions.map((q) => q.question);
}
