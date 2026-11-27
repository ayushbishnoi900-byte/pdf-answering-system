/**
 * Robust question parser to extract individual questions from raw PDF text.
 * Handles diverse question formats:
 * - Numbered questions: "1. What is...", "1)", "Q1.", "Q1:", "Question 1:"
 * - Section/Part questions: "Problem 1:", "Exercise 1:", "Item 1."
 * - Sentences ending with "?"
 * - Prompts starting with question words: "Explain...", "Describe...", "Compare...", "Calculate..."
 * - Multi-line context problems with lead-ins ("Consider an array...", "A company needs...")
 * - Flattened lines from PDF.js getTextContent
 */
export function extractQuestionsFromText(text) {
  if (!text || typeof text !== 'string') return [];

  // Normalize line endings and whitespace
  let cleanText = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\t ]+/g, ' ')
    .trim();

  if (!cleanText) return [];

  // Pre-normalize question boundaries after punctuation (handles single-line joined PDF text)
  cleanText = cleanText.replace(
    /(?<=[.?!;:\n]|^)\s*(?=(?:(?:Q(?:uestion)?|Problem|Exercise|Task|Prompt)\.?\s*#?\s*\d+[\.\)\:\-]?|\d+[\.\)\:\-]\s+|\(?\d+\)\s+))/gi,
    '\n'
  );

  // Split into lines
  const rawLines = cleanText.split('\n').map((l) => l.trim()).filter(Boolean);

  const questionNumberPattern = /^(?:(?:Q(?:uestion)?\.?\s*#?|Problem\s*#?|Exercise\s*#?|Task\s*#?|Prompt\s*#?)?\s*(\d+|[A-Z]|[ivxlcdm]+)[\.\)\:\-]\s*|^\(?\d+\)\s+)/i;

  const questions = [];
  let currentQuestion = null;

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];

    // Check if line looks like header/footer noise (e.g. "Page 1 of 5", copyright, etc.)
    if (isNoiseLine(line)) {
      continue;
    }

    const isNumberedStart = questionNumberPattern.test(line);
    const endsWithQuestion = line.endsWith('?');
    const isQuestionVerbStart = startsWithQuestionVerb(line);

    if (isNumberedStart) {
      if (currentQuestion) {
        questions.push(finalizeQuestion(currentQuestion));
      }
      currentQuestion = line;
    } else if (
      (isQuestionVerbStart || endsWithQuestion) &&
      currentQuestion &&
      (currentQuestion.endsWith('?') || (currentQuestion.endsWith('.') && !isContextLeadIn(currentQuestion))) &&
      currentQuestion.length > 15 &&
      line.length > 15
    ) {
      // Split when previous question was closed with punctuation and was not just a context lead-in
      questions.push(finalizeQuestion(currentQuestion));
      currentQuestion = line;
    } else if (currentQuestion) {
      // Append context to current question
      currentQuestion += ' ' + line;
    } else if (endsWithQuestion || isQuestionVerbStart) {
      currentQuestion = line;
    }
  }

  if (currentQuestion) {
    questions.push(finalizeQuestion(currentQuestion));
  }

  // Strategy 2: If strategy 1 found fewer than 2 questions and there are question marks in the text,
  // do sentence-level question extraction
  if (questions.length < 2 && cleanText.includes('?')) {
    const sentences = cleanText
      .split(/(?<=\?)\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 10 && (s.endsWith('?') || questionNumberPattern.test(s)));

    if (sentences.length > questions.length) {
      return sentences.map((s) => finalizeQuestion(s)).filter(isValidQuestion);
    }
  }

  // Filter out any very short or invalid strings
  const validQuestions = questions.filter(isValidQuestion);

  // If still empty but text exists, split by paragraphs or double newlines
  if (validQuestions.length === 0 && cleanText.length > 15) {
    const paragraphs = cleanText
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter((p) => p.length > 15 && !isNoiseLine(p));

    if (paragraphs.length > 0) {
      return paragraphs.slice(0, 30).map((p) => finalizeQuestion(p));
    }
  }

  return validQuestions;
}

function isContextLeadIn(line) {
  const stripped = line
    .replace(/^(?:(?:Q(?:uestion)?\.?\s*#?|Problem\s*#?|Exercise\s*#?|Task\s*#?|Prompt\s*#?)?\s*(\d+|[A-Z]|[ivxlcdm]+)[\.\)\:\-]\s*|^\(?\d+\)\s+)/i, '')
    .trim()
    .toLowerCase();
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
    'can', 'could', 'is', 'are', 'was', 'were', 'do', 'does', 'did', 'should', 'would', 'will'
  ];
  const firstWord = line.split(/[\s,\.\:\-\?]/)[0].toLowerCase();
  return verbs.includes(firstWord);
}

function isNoiseLine(line) {
  const lower = line.toLowerCase();
  if (/^page\s+\d+(\s+of\s+\d+)?$/i.test(line)) return true;
  if (/^\d+$/i.test(line)) return true;
  if (lower.startsWith('copyright') || lower.startsWith('all rights reserved')) return true;
  if (lower.includes('www.') || lower.includes('http://') || lower.includes('https://')) return true;

  // University / Exam header metadata lines
  if (/^(?:department|faculty|school|college|university|institute)\b/i.test(line)) return true;
  if (/^(?:mid-?semester|end-?semester|annual|final|preliminary|periodic|unit\s*test)?\s*exam(?:ination)?/i.test(line)) return true;
  if (/^(?:time\s*[:=]|duration\s*[:=]|maximum\s*marks|max\s*marks|total\s*marks|instructions?\s*[:=])/i.test(line)) return true;
  if (/^time\s*:\s*\d+.*(?:marks|mins|hours)/i.test(line)) return true;

  return false;
}

function finalizeQuestion(str) {
  return str
    .replace(/^[\s\-\*\•\–]+/, '') // strip leading bullet points
    .replace(/\s+/g, ' ')
    .trim();
}

function isValidQuestion(q) {
  if (!q || q.length < 5) return false;
  // Ignore single words or numbers
  if (q.split(' ').length < 2) return false;
  return true;
}
