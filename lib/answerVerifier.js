import { verifyMathematicalAnswer, identifyMathTopic, MATH_TOPICS } from './mathEngine.js';

/**
 * Academic Answer Quality Verification Engine
 * Implements Module 5: Automated pre-display verification & self-correction.
 *
 * Performs real structural, mathematical, and semantic checks:
 * 1. Question coverage & relevance
 * 2. Completeness (no truncated sentences, unclosed code blocks, unclosed math delimiters)
 * 3. Formula & LaTeX delimiter integrity
 * 4. Category-specific format compliance (tables for differentiation, code for programming, steps for numerical)
 * 5. Length appropriateness
 * 6. Repetition detection
 */

/**
 * Validates an individual answer against academic quality criteria.
 * @param {string} question - Original question text
 * @param {string} answer - Generated answer text
 * @param {string} category - Detected category (differentiation, numerical, programming, etc.)
 * @param {'short'|'medium'|'detailed'|'smart'} mode - Selected answer length mode
 * @returns {{
 *   isValid: boolean,
 *   needsRegeneration: boolean,
 *   repairedAnswer: string,
 *   checks: {
 *     coverage: boolean,
 *     completeness: boolean,
 *     formatting: boolean,
 *     categoryCompliance: boolean,
 *     lengthCompliance: boolean,
 *     repetitionFree: boolean
 *   },
 *   issues: string[],
 *   statusNote: string
 * }}
 */
export function verifyAnswerQuality(question, answer, category = 'descriptive', mode = 'detailed') {
  const issues = [];
  let repairedAnswer = answer ? String(answer).trim() : '';

  if (!repairedAnswer || repairedAnswer.length < 15) {
    return {
      isValid: false,
      needsRegeneration: true,
      repairedAnswer: repairedAnswer || 'No answer generated.',
      checks: {
        coverage: false,
        completeness: false,
        formatting: false,
        categoryCompliance: false,
        lengthCompliance: false,
        repetitionFree: true,
      },
      issues: ['Answer is empty or excessively short.'],
      statusNote: 'Empty answer detected.',
    };
  }

  // 1. Completeness & Delimiter Repairs
  let completeness = true;
  let formatting = true;

  // Check code block fences
  const codeFenceCount = (repairedAnswer.match(/```/g) || []).length;
  if (codeFenceCount % 2 !== 0) {
    // Unclosed code block - auto repair by appending closing fence
    repairedAnswer += '\n```';
    issues.push('Auto-repaired unclosed code block.');
  }

  // Check display math $$ delimiters
  const displayMathCount = (repairedAnswer.match(/\$\$/g) || []).length;
  if (displayMathCount % 2 !== 0) {
    repairedAnswer += '\n$$';
    issues.push('Auto-repaired unclosed display math delimiter ($$).');
  }

  // Check inline math $ delimiters outside of display math
  const withoutDisplayMath = repairedAnswer.replace(/\$\$[\s\S]*?\$\$/g, '');
  const inlineMathCount = (withoutDisplayMath.match(/(?<!\\)\$/g) || []).length;
  if (inlineMathCount % 2 !== 0) {
    repairedAnswer += '$';
    issues.push('Auto-repaired unclosed inline math delimiter ($).');
  }

  // Check if answer ends abruptly (e.g. ends on a comma, colon, hyphen, or incomplete word)
  const trimmedEnd = repairedAnswer.trim();
  const endsAbruptly = /[,;:\-]\s*$/.test(trimmedEnd) || /\b(?:and|or|the|with|to|in|of|for)\s*$/i.test(trimmedEnd);
  if (endsAbruptly) {
    completeness = false;
    issues.push('Answer appears truncated at the end.');
  }

  // 2. Question Coverage & Relevance
  // Extract key non-stop words from question (including 2-3 letter technical acronyms like TCP, UDP, OS, AI, ML)
  const stopWords = new Set([
    'what', 'when', 'where', 'which', 'explain', 'describe', 'define', 'write', 'give',
    'and', 'the', 'for', 'are', 'can', 'with', 'from', 'this', 'that', 'between', 'into',
    'least', 'three', 'four', 'five', 'each', 'some', 'about', 'more', 'less', 'also',
    'such', 'does', 'state', 'briefly', 'following', 'using'
  ]);

  const questionWords = (question || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stopWords.has(w));

  const answerLower = repairedAnswer.toLowerCase();
  const matchedWords = questionWords.filter((w) => answerLower.includes(w));
  const coverageRatio = questionWords.length > 0 ? matchedWords.length / questionWords.length : 1;
  const coverage = coverageRatio >= 0.2 || questionWords.length === 0;

  if (!coverage) {
    issues.push('Low keyword overlap with question.');
  }

  // 3. Category Compliance
  let categoryCompliance = true;
  const cat = String(category || '').toLowerCase();

  if (cat.includes('diff') || cat.includes('compare')) {
    // Differentiation should include a Markdown table '|' or clear comparative sections
    const hasTable = repairedAnswer.includes('|') && repairedAnswer.includes('---');
    const hasVsSections = /###\s*(?:difference|comparison|vs)/i.test(repairedAnswer);
    if (!hasTable && !hasVsSections) {
      categoryCompliance = false;
      issues.push('Differentiation answer lacks comparison table or structured comparison.');
    }
  } else if (cat.includes('program') || cat.includes('code') || cat.includes('algorithm')) {
    // Programming question should contain a code block
    const hasCode = repairedAnswer.includes('```');
    if (!hasCode) {
      categoryCompliance = false;
      issues.push('Programming answer lacks code block.');
    }
  } else if (cat.includes('numeric') || cat.includes('math') || cat.includes('calculat')) {
    // Numerical question should contain math symbols or calculated steps
    const hasMath = /[\$\=\+\-\*\/\^\\]/.test(repairedAnswer) || /\d+/.test(repairedAnswer);
    if (!hasMath) {
      categoryCompliance = false;
      issues.push('Numerical answer lacks mathematical formula or calculated values.');
    }
  }

  // 4. Repetition Detection
  const paragraphs = repairedAnswer.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  let repetitionFree = true;
  const seenParagraphs = new Set();
  for (const p of paragraphs) {
    const normalized = p.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (normalized.length > 40 && seenParagraphs.has(normalized)) {
      repetitionFree = false;
      issues.push('Repetitive paragraphs detected.');
      break;
    }
    seenParagraphs.add(normalized);
  }

  // 5. Length Appropriateness
  const wordCount = repairedAnswer.split(/\s+/).length;
  let lengthCompliance = true;

  if (mode === 'short' && wordCount > 250) {
    // Excessively long for 2-mark answer, but acceptable
    issues.push(`Answer is longer than typical 2-mark length (${wordCount} words).`);
  } else if (mode === 'detailed' && wordCount < 40 && !cat.includes('definition')) {
    lengthCompliance = false;
    issues.push(`Detailed answer is too brief (${wordCount} words).`);
  }

  // 6. Mathematical Computation Verification (Module 4 & 5)
  const mathTopic = identifyMathTopic(question);
  let mathVerification = null;
  const isMathRelated = cat.includes('math') || cat.includes('numeric') || mathTopic !== MATH_TOPICS.GENERAL_MATH;

  if (isMathRelated) {
    mathVerification = verifyMathematicalAnswer(question, repairedAnswer, category);
    if (mathVerification.mathVerified) {
      statusNote = `Verified by Mathematical Computation Engine: ${mathVerification.note}`;
    } else if (mathVerification.note && mathVerification.note.toLowerCase().includes('failed')) {
      issues.push(mathVerification.note);
    }
  }

  // Determine if regeneration is strictly required
  // Strict regeneration triggers: abrupt ending, empty, severe category mismatch, or math verification failure
  const mathFailed = mathVerification && !mathVerification.mathVerified && mathVerification.note && mathVerification.note.toLowerCase().includes('failed');
  const needsRegeneration = !completeness || (cat.includes('program') && !categoryCompliance) || (!coverage && wordCount < 30) || mathFailed;

  const isValid = issues.length === 0 || (completeness && coverage && repetitionFree && !mathFailed);

  let statusNote = 'Verified by Academic Rule Engine';
  if (needsRegeneration) {
    statusNote = 'Quality threshold failed; regeneration recommended.';
  } else if (mathVerification && mathVerification.mathVerified) {
    statusNote = mathVerification.note;
  } else if (issues.length > 0) {
    statusNote = `Verified with auto-adjustments: ${issues[0]}`;
  }

  return {
    isValid,
    mathVerified: Boolean(mathVerification?.mathVerified),
    mathTopic,
    mathVerification,
    needsRegeneration,
    repairedAnswer,
    checks: {
      coverage,
      completeness,
      formatting,
      categoryCompliance,
      lengthCompliance,
      repetitionFree,
      mathComputation: Boolean(mathVerification?.mathVerified),
    },
    issues,
    statusNote,
  };
}

/**
 * Runs verification across a batch of answers and applies auto-repairs.
 * @param {Array<{ question: string, answer: string, category?: string }>} answers
 * @param {'short'|'medium'|'detailed'|'smart'} mode
 */
export function verifyAnswersBatch(answers, mode = 'detailed') {
  if (!Array.isArray(answers)) return [];

  return answers.map((item) => {
    const report = verifyAnswerQuality(item.question, item.answer, item.category, mode);

    return {
      ...item,
      answer: report.repairedAnswer,
      verified: report.isValid,
      mathVerified: report.mathVerified,
      mathTopic: report.mathTopic,
      mathVerification: report.mathVerification,
      needsRegeneration: report.needsRegeneration,
      verificationDetails: {
        status: report.isValid ? 'passed' : 'warning',
        mathVerified: report.mathVerified,
        mathTopic: report.mathTopic,
        checks: report.checks,
        issues: report.issues,
        note: report.statusNote,
      },
    };
  });
}
