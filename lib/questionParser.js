/**
 * Advanced Question & Document Structure Parser
 * Module: High-Accuracy Question Identification, Context-Aware Classification & Metadata Extraction
 *
 * Implements strict classification into:
 * 1. DOCUMENT_METADATA (Subject, Degree, Assignment #, Total Marks, Institution, Date)
 * 2. DOCUMENT_TITLE (Main exam/course header)
 * 3. HEADING (Section A, Unit 1, Module 2, Chapter 3)
 * 4. SUBHEADING (Topic titles, question section types)
 * 5. INSTRUCTION (General exam/paper guidelines, "Answer any 5...")
 * 6. QUESTION (Actual academic problems with tasks/inquiries)
 * 7. SUBQUESTION (Child questions: 1(a), (b), (i), (ii))
 * 8. OTHER (Page numbers, headers/footers, scanning artifacts)
 */

/**
 * Standard instructional and action verbs that signal an academic question task
 */
export const ACADEMIC_ACTION_VERBS = [
  'define', 'explain', 'describe', 'differentiate', 'compare', 'contrast',
  'discuss', 'calculate', 'compute', 'find', 'derive', 'prove', 'write',
  'state', 'illustrate', 'analyze', 'analyse', 'evaluate', 'solve', 'determine',
  'show', 'identify', 'list', 'summarize', 'summarise', 'justify', 'construct',
  'implement', 'demonstrate', 'classify', 'outline', 'give', 'mention',
  'design', 'formulate', 'verify', 'elucidate', 'distinguish', 'elaborate',
  'clarify', 'sketch', 'draw', 'estimate', 'predict', 'trace', 'highlight',
  'examine', 'critique', 'suggest', 'propose', 'name', 'enumerate'
];

/**
 * Interrogative starter words
 */
export const INTERROGATIVE_WORDS = [
  'what', 'why', 'how', 'which', 'whose', 'whom', 'where', 'when',
  'can', 'could', 'is', 'are', 'was', 'were', 'do', 'does', 'did',
  'should', 'would', 'will'
];

/**
 * Numbered question prefix pattern supporting:
 * - "Q1.", "Q.1", "Q1:", "Question 1:", "Question 1."
 * - "1.", "1)", "1:", "(1)"
 * - "1(a)", "1(b)", "1.a", "1.b"
 * - "(i)", "(ii)", "(iii)", "(iv)", "(v)"
 * - "Problem 1:", "Exercise 1.", "Task 1:"
 * Note: Single standalone capital letters like "B." or "M." are strictly verified
 * against academic action verbs to prevent false-positives on "B. Tech", "M. Tech", etc.
 */
export const QUESTION_PREFIX_REGEX = /^(?:(?:Q(?:uestion)?\.?\s*#?|Problem\s*#?|Exercise\s*#?|Task\s*#?)?\s*(\d+(?:\([a-z]\)|[a-z])?|\(?\d+\)|\(?[ivxlcdm]+\)|[A-Z])[\.\)\:\-]\s*)/i;

/**
 * Subquestion indicator pattern (e.g. "(a)", "(b)", "(i)", "(ii)", "a.", "b.")
 */
export const SUBQUESTION_PREFIX_REGEX = /^(?:\(([a-z]|[ivxlcdm]+)\)|([a-z]|[ivxlcdm]+)[\.\)])\s+/i;

/**
 * Main parser entry point
 * Extracts metadata, classifies content, identifies true questions and validates sequence.
 *
 * @param {string} text - Full raw extracted text
 * @param {Array<{ pageNum: number, text: string }>} [pagesData] - Optional per-page text chunks
 */
export function parseDocumentAndQuestions(text, pagesData = []) {
  if (!text || typeof text !== 'string' || !text.trim()) {
    return {
      documentMetadata: {
        documentTitle: 'Empty Document',
        subject: null,
        degree: null,
        assignmentInfo: null,
        totalMarks: null,
        timeDuration: null,
      },
      documentTitle: 'Empty Document',
      subject: 'General Academic',
      assignmentInfo: null,
      totalMarks: null,
      headings: [],
      instructions: [],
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

  // Pre-normalize text while strictly preserving math symbols (+, -, *, /, ^, _, =, etc.)
  const normalized = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\t ]+/g, ' ')
    .trim();

  const lines = normalized.split('\n').map((l) => l.trim()).filter(Boolean);

  // Step 1: Extract Document Metadata (Subject, Degree, Assignment #, Total Marks, Title)
  const metadata = extractDocumentMetadata(normalized, lines);

  // Step 2: Line-by-line contextual classification
  const classifiedItems = [];
  let currentPage = 1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check for page marker comments (e.g. "--- Page 1 ---")
    const pageMatch = /---\s*Page\s*(\d+)\s*---/i.exec(line);
    if (pageMatch) {
      currentPage = parseInt(pageMatch[1], 10);
      continue;
    }

    const classification = classifyLine(line, i, lines, currentPage, metadata);
    classifiedItems.push({
      lineIndex: i,
      text: line,
      page: currentPage,
      ...classification,
    });
  }

  // Step 3: Question Boundary Assembler
  // Collect only items classified as QUESTION or SUBQUESTION.
  // Group subquestions under parent questions where appropriate.
  const rawQuestions = [];
  let currentQ = null;

  for (let i = 0; i < classifiedItems.length; i++) {
    const item = classifiedItems[i];

    if (item.category === 'QUESTION') {
      if (currentQ) {
        rawQuestions.push(finalizeQuestion(currentQ));
      }

      currentQ = {
        question_number: item.questionNumber || String(rawQuestions.length + 1),
        text: item.questionText || item.text,
        source_page: item.page,
        category: item.questionCategory || 'descriptive',
        subquestions: [],
      };
    } else if (item.category === 'SUBQUESTION') {
      if (currentQ) {
        // Append as a structured subquestion to the active parent question
        currentQ.subquestions.push({
          subNumber: item.questionNumber || `(${currentQ.subquestions.length + 1})`,
          text: item.questionText || item.text,
          page: item.page,
        });
        currentQ.text += '\n' + (item.questionText || item.text);
      } else {
        // Standalone subquestion at the start of a section
        currentQ = {
          question_number: item.questionNumber || String(rawQuestions.length + 1),
          text: item.questionText || item.text,
          source_page: item.page,
          category: item.questionCategory || 'descriptive',
          subquestions: [],
        };
      }
    } else if (item.category === 'CONTINUATION' && currentQ) {
      // Append multi-line question continuation (mathematical formulas, context, wrapped text)
      currentQ.text += ' ' + item.text;
    }
  }

  if (currentQ) {
    rawQuestions.push(finalizeQuestion(currentQ));
  }

  // Step 4: Strict Academic Task Validation & Deduplication
  const validQuestions = [];
  const seenSignatures = new Set();
  const seenNumbers = new Set();

  for (const q of rawQuestions) {
    // Academic validation: must contain a meaningful academic task or question
    if (!validateAcademicQuestion(q.question, q.question_number)) {
      continue;
    }

    // Deduplication check: normalize text to detect repeated headers or multi-page repeats
    const cleanSig = q.question.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);
    if (seenSignatures.has(cleanSig)) {
      continue;
    }
    seenSignatures.add(cleanSig);

    // Adjust duplicate question numbering if two separate questions had the same number
    let finalNumber = q.question_number;
    if (seenNumbers.has(finalNumber)) {
      finalNumber = `${finalNumber} (cont.)`;
    }
    seenNumbers.add(finalNumber);

    validQuestions.push({
      id: validQuestions.length + 1,
      question_number: finalNumber,
      questionNumber: finalNumber,
      question: q.question,
      text: q.question,
      source_page: q.source_page,
      sourcePage: q.source_page,
      category: q.category,
      subquestions: q.subquestions || [],
    });
  }

  // Step 5: Gather Headings & Instructions for Review UI
  const headings = classifiedItems
    .filter((item) => item.category === 'HEADING' || item.category === 'SUBHEADING')
    .map((item) => ({
      title: item.text,
      level: item.category === 'SUBHEADING' ? 'sub' : 'main',
      page: item.page,
    }));

  const instructions = classifiedItems
    .filter((item) => item.category === 'INSTRUCTION')
    .map((item) => item.text);

  // Step 6: Run Continuity & Quality Validation
  const validation = runExtractionValidation(validQuestions, pagesData);

  return {
    documentMetadata: metadata,
    documentTitle: metadata.documentTitle || 'Examination Question Paper',
    subject: metadata.subject || 'General Academic',
    assignmentInfo: metadata.assignmentInfo || null,
    totalMarks: metadata.totalMarks || null,
    headings,
    instructions,
    questions: validQuestions,
    count: validQuestions.length,
    validation,
  };
}

/**
 * Extracts rich Document Metadata: Title, Subject, Degree, Assignment #, Total Marks
 */
export function extractDocumentMetadata(text, lines) {
  const metadata = {
    documentTitle: null,
    subject: null,
    degree: null,
    assignmentInfo: null,
    totalMarks: null,
    timeDuration: null,
  };

  const headerLines = lines.slice(0, 15);
  const headerBlock = headerLines.join('\n');

  // 1. Subject extraction
  const subjectMatch =
    /\b(?:Subject|Course|Paper)\s*[:\-]\s*([^,\n;]+?)(?=\s+(?:Marks|MM|Total|Assignment|Date|Time|\(|\n|$))/i.exec(headerBlock) ||
    /\b(?:Subject|Course|Paper)\s*[:\-]\s*([^,\n;]+)/i.exec(headerBlock) ||
    /\b(?:Tech\.|B\.?E\.?|Engineering)\s+(?:in\s+)?([^,\n;\(\)]+)/i.exec(headerBlock);
  if (subjectMatch) {
    metadata.subject = subjectMatch[1].trim();
  }

  // 2. Degree / Program extraction (e.g. "Tech. (Computer Science and Engineering)", "B.Tech CSE")
  const degreeMatch =
    /\b((?:B\.?\s*Tech|M\.?\s*Tech|B\.?\s*E|M\.?\s*E|B\.?\s*Sc|M\.?\s*Sc|BCA|MCA|Ph\.?\s*D|Tech\.)[^\n:;#]{0,60})/i.exec(headerBlock);
  if (degreeMatch) {
    metadata.degree = degreeMatch[1].trim();
    if (!metadata.subject && degreeMatch[1].includes('(')) {
      const insideParens = degreeMatch[1].match(/\(([^)]+)\)/);
      if (insideParens) {
        metadata.subject = insideParens[1].trim();
      }
    }
  }

  // 3. Assignment / Exam Info (e.g. "Assignment #1", "Assignment 2", "Mid-Semester Examination")
  const assignMatch =
    /\b(Assignment\s*#?\s*\d+|Homework\s*#?\s*\d+|Lab\s*Work\s*#?\s*\d+|Quiz\s*#?\s*\d+|Tutorial\s*#?\s*\d+)\b/i.exec(headerBlock) ||
    /\b((?:Mid|End)-?Semester\s+(?:Examination|Exam|Test)?\b[^\n]{0,30})/i.exec(headerBlock);
  if (assignMatch) {
    metadata.assignmentInfo = assignMatch[1].trim();
  }

  // 4. Total Marks (e.g. "Marks: 64", "Max Marks: 100", "Total Marks: 50")
  const marksMatch =
    /\b(?:Total\s*Marks|Max(?:imum)?\s*Marks|Marks|MM)\s*[:\=]\s*(\d+)/i.exec(headerBlock);
  if (marksMatch) {
    metadata.totalMarks = marksMatch[1].trim();
  }

  // 5. Time Duration (e.g. "Time: 3 Hours", "Duration: 2 Hours")
  const timeMatch =
    /\b(?:Time|Duration)\s*[:\=]\s*([^\n;,]+(?:Hours|Hrs|Mins|Minutes))/i.exec(headerBlock);
  if (timeMatch) {
    metadata.timeDuration = timeMatch[1].trim();
  }

  // 6. Document Title derivation
  // Prioritize institution name, exam title, or assignment info
  const titleCandidate = headerLines.find((l, idx) => {
    if (idx > 5) return false;
    if (isMetadataHeader(l)) return false;
    if (isInstructionLine(l)) return false;
    if (l.length < 5 || l.length > 90) return false;
    return (
      /examination|question paper|semester|test|assignment/i.test(l) ||
      /^(?:department|faculty|school|college|university|institute)\b/i.test(l) ||
      (l === l.toUpperCase() && /[A-Z]/.test(l) && l.length < 70)
    );
  });

  if (titleCandidate) {
    metadata.documentTitle = titleCandidate;
  } else if (metadata.assignmentInfo && metadata.subject) {
    metadata.documentTitle = `${metadata.assignmentInfo} - ${metadata.subject}`;
  } else if (metadata.subject) {
    metadata.documentTitle = `${metadata.subject} Question Paper`;
  } else {
    metadata.documentTitle = headerLines[0] || 'Examination Question Paper';
  }

  return metadata;
}

/**
 * Classifies an individual line within its document context
 * @returns {{ category: 'DOCUMENT_METADATA'|'DOCUMENT_TITLE'|'HEADING'|'SUBHEADING'|'INSTRUCTION'|'QUESTION'|'SUBQUESTION'|'CONTINUATION'|'OTHER', questionNumber?: string, questionText?: string, questionCategory?: string }}
 */
export function classifyLine(line, index, allLines, page = 1, metadata = {}) {
  const trimmed = line.trim();
  if (!trimmed) {
    return { category: 'OTHER' };
  }

  // 1. Check for Page numbers, Headers/Footers, Copyright Noise
  if (isNoiseOrFooter(trimmed)) {
    return { category: 'OTHER' };
  }

  // 2. Check for Document Metadata
  // E.g.: "Tech. (Computer Science and Engineering) Subject: Software Engineering Marks: 64 Assignment #1"
  if (isMetadataHeader(trimmed)) {
    return { category: 'DOCUMENT_METADATA' };
  }

  // 3. Check for General Instructions
  // E.g.: "Note: Answer any five questions", "All questions carry equal marks"
  if (isInstructionLine(trimmed)) {
    return { category: 'INSTRUCTION' };
  }

  // 4. Check for Section Headings
  // E.g.: "SECTION A", "UNIT 1", "MODULE II", "PART B", "CHAPTER 3"
  if (isSectionHeading(trimmed)) {
    return { category: 'HEADING' };
  }

  // 5. Check for Subheadings / Topic Labels
  // E.g.: "Short Answer Type Questions", "Descriptive Questions", "Objective Questions"
  if (isSubheading(trimmed)) {
    return { category: 'SUBHEADING' };
  }

  // 6. Check for Subquestions: e.g. "1(a)", "1(b)", "(a)", "(b)", "(i)", "(ii)", "a."
  const subMatch = SUBQUESTION_PREFIX_REGEX.exec(trimmed);
  if (subMatch) {
    const subNumber = subMatch[1] || subMatch[2];
    const subText = trimmed.substring(subMatch[0].length).trim();
    // Subquestions are valid if they have text or start an academic task
    if (subText.length > 3) {
      return {
        category: 'SUBQUESTION',
        questionNumber: `(${subNumber.toLowerCase()})`,
        questionText: subText,
        questionCategory: detectCategoryFromText(subText),
      };
    }
  }

  // 7. Check for Explicitly Numbered Question Start
  // e.g. "Q1.", "Question 1.", "1.", "1(a)", "Problem 1:"
  const qMatch = QUESTION_PREFIX_REGEX.exec(trimmed);
  if (qMatch) {
    const qNumRaw = qMatch[1];
    const restText = trimmed.substring(qMatch[0].length).trim();

    // Guard against single uppercase letters in abbreviations:
    // E.g. "B. Tech", "M. Tech", "P. T. O."
    if (/^[A-Z]$/.test(qNumRaw)) {
      if (/^(?:Tech|Sc|Com|Ed|Engg|Arch|Pharm|Phil|Des|Litt)\b/i.test(restText)) {
        return { category: 'DOCUMENT_METADATA' };
      }
      if (/^(?:T\.?\s*O\.?|Please Turn Over)\b/i.test(restText)) {
        return { category: 'OTHER' };
      }
      // Single capital letter like "A." is only a question if restText contains an actual academic task
      if (!containsAcademicTask(restText)) {
        return { category: 'SUBHEADING' };
      }
    }

    // Guard against numbered metadata like "1. Marks: 50" or "1. Date: 12/04/2026"
    if (isMetadataHeader(restText)) {
      return { category: 'DOCUMENT_METADATA' };
    }

    // Guard against numbered section like "1. INTRODUCTION"
    if (isSectionHeading(restText)) {
      return { category: 'HEADING' };
    }

    // Numbered subquestion format: "1(a)", "1(b)", "1.a"
    const isCompoundSub = /^\d+\([a-z]\)$/i.test(qNumRaw) || /^\d+\.[a-z]$/i.test(qNumRaw);

    return {
      category: 'QUESTION',
      isSubpart: isCompoundSub,
      questionNumber: cleanQuestionNumber(qNumRaw, index + 1),
      questionText: restText || trimmed,
      questionCategory: detectCategoryFromText(restText),
    };
  }

  // 8. Check for Unnumbered Standalone Question
  // Must satisfy:
  // - Starts with an instructional action verb (Define, Explain, Calculate, Find, Compare, Discuss, etc.)
  //   OR starts with an interrogative word (What, Why, How, Which, etc.)
  //   OR ends with a question mark ('?')
  // - AND is NOT metadata, NOT instruction, NOT a heading
  if (isUnnumberedQuestion(trimmed)) {
    return {
      category: 'QUESTION',
      questionNumber: null, // Will be assigned sequentially
      questionText: trimmed,
      questionCategory: detectCategoryFromText(trimmed),
    };
  }

  // 9. Multi-line continuation of a question
  // If line contains mathematical symbols, clauses, or continuation of previous text
  if (isContinuationLine(trimmed)) {
    return { category: 'CONTINUATION' };
  }

  return { category: 'OTHER' };
}

/**
 * Checks whether text is document metadata (Subject, Marks, Degree, Assignment #, Institution, etc.)
 */
export function isMetadataHeader(text) {
  if (!text || typeof text !== 'string') return false;
  const lower = text.toLowerCase();

  // User's specific scenario: "Tech. (Computer Science and Engineering) Subject: Software Engineering Marks: 64 Assignment #1"
  if (
    /tech\./i.test(text) &&
    /subject\s*:/i.test(text) &&
    /marks\s*:/i.test(text)
  ) {
    return true;
  }

  // Degree & Program indicators
  if (/^(?:B\.?\s*Tech|M\.?\s*Tech|B\.?\s*E|M\.?\s*E|B\.?\s*Sc|M\.?\s*Sc|BCA|MCA|MBA|Ph\.?\s*D)\b/i.test(text)) {
    return true;
  }

  // Explicit metadata field labels
  if (/^(?:Subject|Course|Paper|Branch|Discipline)\s*[:\-]/i.test(text)) return true;
  if (/^(?:Total\s*Marks|Max(?:imum)?\s*Marks|Marks|MM)\s*[:\=]/i.test(text)) return true;
  if (/^(?:Time\s*Allowed|Time|Duration)\s*[:\=]/i.test(text)) return true;
  if (/^(?:Assignment|Homework|Quiz|Tutorial)\s*#?\s*\d+/i.test(text)) return true;
  if (/^(?:Semester|Academic\s*Year|Session|Date|Batch)\s*[:\-]/i.test(text)) return true;
  // Student info & personal details
  if (/\b(?:Name|Student(?:\s*Name)?|Candidate(?:\s*Name)?)\s*[:\-]/i.test(text)) return true;
  if (/\b(?:Roll\s*(?:No|Number)|Enrollment\s*(?:No|Number)|Student\s*ID|Reg(?:istration|n)?\s*(?:No|Number))\s*[:\-]/i.test(text)) return true;

  // Multiple metadata tokens on one line
  let metaTokens = 0;
  if (/subject\s*[:\-]/i.test(lower)) metaTokens++;
  if (/marks\s*[:\=]/i.test(lower)) metaTokens++;
  if (/assignment\s*#?\s*\d+/i.test(lower)) metaTokens++;
  if (/time\s*[:\=]/i.test(lower)) metaTokens++;
  if (/semester\b/i.test(lower)) metaTokens++;
  if (/engineering|computer science/i.test(lower)) metaTokens++;
  if (/\b(?:name|roll\s*no|date)\s*[:\-]/i.test(lower)) metaTokens++;

  if (metaTokens >= 2) return true;

  return false;
}

/**
 * Checks whether text is a general exam or assignment instruction
 */
export function isInstructionLine(text) {
  if (!text || typeof text !== 'string') return false;
  const lower = text.toLowerCase();

  if (/^(?:note|instructions?|important|general\s*instructions?)\s*[:\-]/i.test(text)) return true;
  if (/answer\s+(?:any|all)\s+\d*\s*questions?/i.test(lower)) return true;
  if (/all\s+questions?\s+(?:are\s+compulsory|carry\s+equal\s+marks)/i.test(lower)) return true;
  if (/each\s+question\s+carries\s+\d+\s+marks/i.test(lower)) return true;
  if (/attempt\s+(?:any|all)\s+\d*\s*(?:questions?|problems?)/i.test(lower)) return true;
  if (/draw\s+neat\s+diagrams?\s+wherever\s+necessary/i.test(lower)) return true;
  if (/assume\s+suitable\s+data\s+if\s+(?:necessary|required)/i.test(lower)) return true;
  if (/use\s+of\s+(?:programmable\s+)?calculators?\s+is/i.test(lower)) return true;
  if (/figures\s+to\s+the\s+right\s+indicate\s+full\s+marks/i.test(lower)) return true;
  if (/read\s+(?:all\s+)?instructions?\s+carefully/i.test(lower)) return true;

  return false;
}

/**
 * Checks whether text is a section/unit heading (e.g. "SECTION A", "UNIT 1")
 */
export function isSectionHeading(text) {
  if (!text || typeof text !== 'string') return false;
  const trimmed = text.trim();

  // Markdown heading
  if (/^#{1,3}\s+/.test(trimmed)) return true;

  // Academic section markers
  if (/^(?:Section|Part|Unit|Module|Chapter|Group)\s+([A-Z0-9IVX]+)(?:\s*[:\-].*)?$/i.test(trimmed)) {
    return true;
  }

  // Short all-caps line without question verb: e.g. "DATA STRUCTURES", "SOFTWARE PROCESS MODELS"
  if (
    trimmed === trimmed.toUpperCase() &&
    /[A-Z]/.test(trimmed) &&
    trimmed.length < 50 &&
    !containsAcademicTask(trimmed)
  ) {
    return true;
  }

  return false;
}

/**
 * Checks whether text is a subheading (e.g. "Short Answer Type Questions")
 */
export function isSubheading(text) {
  if (!text || typeof text !== 'string') return false;
  const lower = text.toLowerCase();

  if (/^(?:short|long|descriptive|objective|multiple\s*choice|very\s*short)\s*(?:answer\s*type\s*)?questions?$/i.test(text)) return true;
  if (/^part\s+[a-z0-9]\s*[:\-]\s*[^\n]{3,40}$/i.test(text)) return true;
  if (/^#{3,4}\s+/.test(text)) return true;

  // Unit title like "Software Engineering - Unit 1"
  if (/unit\s*\d+\s*[:\-]|chapter\s*\d+\s*[:\-]|module\s*\d+\s*[:\-]/i.test(text) && !containsAcademicTask(text)) {
    return true;
  }

  return false;
}

/**
 * Checks whether an unnumbered line is a valid academic question
 */
export function isUnnumberedQuestion(text) {
  if (!text || typeof text !== 'string') return false;
  const trimmed = text.trim();
  if (trimmed.length < 8) return false;

  // Must not be metadata, instruction, or heading
  if (isMetadataHeader(trimmed) || isInstructionLine(trimmed) || isSectionHeading(trimmed)) {
    return false;
  }

  const endsWithQuestion = trimmed.endsWith('?');
  const startsWithVerb = startsWithAcademicVerb(trimmed);
  const startsWithInterrogative = startsWithInterrogativeWord(trimmed);

  // Valid if starts with academic action verb (e.g. "Explain the working of an operating system.")
  if (startsWithVerb && trimmed.split(' ').length >= 3) {
    return true;
  }

  // Valid if starts with interrogative word (e.g. "What is a deadlock and how to prevent it?")
  if (startsWithInterrogative && (endsWithQuestion || trimmed.split(' ').length >= 4)) {
    return true;
  }

  // Ends with question mark and has substantive academic content
  if (endsWithQuestion && trimmed.split(' ').length >= 3) {
    return true;
  }

  return false;
}

/**
 * Validates that an extracted question contains an actual academic task or problem
 */
export function validateAcademicQuestion(questionText, qNumber = '') {
  if (!questionText || typeof questionText !== 'string') return false;
  const trimmed = questionText.trim();

  // Reject overly short strings or single words
  if (trimmed.length < 8) return false;
  if (trimmed.split(' ').length < 2) return false;

  // Reject pure metadata strings that somehow got past boundary detection
  if (isMetadataHeader(trimmed)) return false;
  if (isInstructionLine(trimmed)) return false;
  if (isSectionHeading(trimmed)) return false;

  // Reject standalone headings like "Software Engineering - Unit 1"
  if (/^(?:software engineering|operating systems|computer networks|data structures)\s*[\-:]\s*unit\s*\d+/i.test(trimmed)) {
    return false;
  }

  // Must have an academic task, interrogative phrase, or question mark
  return containsAcademicTask(trimmed);
}

/**
 * Checks whether text contains an instructional verb, interrogative word, or question mark
 */
export function containsAcademicTask(text) {
  if (!text || typeof text !== 'string') return false;
  const lower = text.toLowerCase();

  // If "Name:" is followed by a colon or dash, it is student metadata, not the question verb "name"
  if (/^name\s*[:\-]/i.test(text)) return false;

  // Question mark
  if (lower.includes('?')) return true;

  // Check for instructional verbs anywhere in the leading sentence or prompt
  const words = lower.split(/[\s,\.\:\-\(\)\[\]]+/).filter(Boolean);
  const firstFiveWords = words.slice(0, 6);

  const hasActionVerb = firstFiveWords.some((w) => ACADEMIC_ACTION_VERBS.includes(w));
  if (hasActionVerb) return true;

  const hasInterrogative = firstFiveWords.some((w) => INTERROGATIVE_WORDS.includes(w));
  if (hasInterrogative) return true;

  // Numerical/mathematical task indicators (e.g. "Given that... calculate...", "For a hard disk with...")
  if (
    /calculate|compute|determine|find\s+the|derive|prove\s+that|evaluate/i.test(lower) ||
    /(?:given|assume|consider|suppose)\s+.*(?:calculate|find|what|determine)/i.test(lower)
  ) {
    return true;
  }

  return false;
}

function startsWithAcademicVerb(text) {
  const firstWord = text.trim().split(/[\s,\.\:\-\?]/)[0].toLowerCase();
  return ACADEMIC_ACTION_VERBS.includes(firstWord);
}

function startsWithInterrogativeWord(text) {
  const firstWord = text.trim().split(/[\s,\.\:\-\?]/)[0].toLowerCase();
  return INTERROGATIVE_WORDS.includes(firstWord);
}

function isContinuationLine(text) {
  if (!text) return false;
  // If line starts with lower case letter, mathematical operators, or list bullets
  if (/^[a-z0-9\+\-\*\/\=\$\(]/.test(text)) return true;
  if (/^[\-\•\*\–]\s+/.test(text)) return true;
  return false;
}

function isNoiseOrFooter(line) {
  const lower = line.toLowerCase();
  if (/^page\s+\d+(\s+of\s+\d+)?$/i.test(line)) return true;
  if (/^\d+$/i.test(line)) return true; // Isolated page number
  if (lower.startsWith('copyright') || lower.startsWith('all rights reserved')) return true;
  if (lower.includes('www.') || lower.includes('http://') || lower.includes('https://')) return true;
  if (/^p\.?\s*t\.?\s*o\.?$/i.test(line)) return true; // Please Turn Over
  return false;
}

/**
 * Normalizes question number (e.g. "1(a)" -> "1(a)", "(i)" -> "i", "(1)" -> "1")
 */
export function cleanQuestionNumber(raw, fallbackIndex) {
  if (!raw) return String(fallbackIndex);
  const trimmed = String(raw).trim();

  // If compound like "5(a)" or "5.a" or "5(b)"
  if (/^\d+\([a-z]\)$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^\d+\.([a-z])$/i.test(trimmed)) {
    return trimmed.replace(/\.([a-z])$/i, '($1)');
  }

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
function finalizeQuestion(item) {
  let cleaned = item.text
    .replace(/\s+/g, ' ')
    .replace(/\s+([,;:\.\?])/g, '$1')
    .trim();

  // Strip leading question number if it was duplicated inside the text
  cleaned = cleaned.replace(QUESTION_PREFIX_REGEX, '').trim();

  return {
    question_number: String(item.question_number || '1'),
    question: cleaned,
    source_page: item.source_page || 1,
    category: item.category || detectCategoryFromText(cleaned),
    subquestions: item.subquestions || [],
  };
}

/**
 * Intelligent question categorization fallback
 */
export function detectCategoryFromText(questionText) {
  const lower = (questionText || '').toLowerCase();
  if (/advantage|disadvantage|merit|demerit|pros and cons|benefits/i.test(lower)) return 'pros_cons';
  if (/differen|compare|contrast|distinguish|versus|\bvs\b/i.test(lower)) return 'differentiation';
  if (/program|code|algorithm|implement|function|class|write a script|c\+\+|java|python/i.test(lower)) return 'programming';
  if (/calculat|comput|evaluat|find the value|how many|determine the value|formula|numerical/i.test(lower)) return 'numerical';
  if (/defin|what is meant by|state the meaning|give definition/i.test(lower)) return 'definition';
  if (/short note|write brief note|overview of/i.test(lower)) return 'short_notes';
  if (/theorem|proof|prove that|derivation|derive|matrix|integral/i.test(lower)) return 'mathematical';
  if (/explain|describe|discuss|how does|why does/i.test(lower)) return 'explanation';
  return 'descriptive';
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
    warnings.push('No questions were automatically identified in this document. Please check the review workspace to add questions manually.');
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
 * Backwards compatibility helper for existing callers
 */
export function extractQuestionsFromText(text) {
  const res = parseDocumentAndQuestions(text);
  return res.questions.map((q) => q.question);
}
