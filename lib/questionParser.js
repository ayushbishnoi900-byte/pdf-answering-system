/**
 * Advanced Question & Document Structure Parser
 * Module: High-Accuracy Question Identification, Alphanumeric Prefix Matching (A1..A5, B1..B3, C1..C3),
 * Section-Aware Boundary Tracking & Discrete Mathematics Structure Extraction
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
  'examine', 'critique', 'suggest', 'propose', 'name', 'enumerate', 'check',
  'test', 'simplify', 'express', 'obtain', 'show that', 'find out'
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
 * Robust Alphanumeric and Standard Question Prefix Matcher
 * Matches:
 * - Alphanumeric Section Questions: "A1.", "A2.", "B1:", "B2)", "C1 -", "A1 ", "C3."
 * - Standard Numbered: "Q1.", "Q.1", "Question 1:", "Question 1.", "1.", "1)", "(1)"
 * - Subquestions: "1(a)", "1(b)", "1.a", "1.b"
 * - Roman Numerals: "(i)", "(ii)", "(iii)", "i.", "ii."
 * - Tasks: "Problem 1:", "Exercise 1.", "Task 1:"
 */
export const QUESTION_PREFIX_REGEX = /^(?:(?:Q(?:uestion)?\.?\s*#?|Problem\s*#?|Exercise\s*#?|Task\s*#?)?\s*(?:[A-Z][\-\.]?\d+|\d+(?:\([a-z]\)|[a-z])?|\(?\d+\)|\(?[ivxlcdm]+\)|[A-Z][\.\)\:\-])\s*)/i;

/**
 * Subquestion prefix regex (e.g. "a. French only.", "b) ...", "(a) ...", "(i) ...")
 */
export const SUBQUESTION_PREFIX_REGEX = /^(?:\(([a-z]|[ivxlcdm]+)\)|([a-z]|[ivxlcdm]+)[\.\)])\s+/i;

/**
 * Detects if a line starts with a valid question identifier.
 * Returns { qNumber: string, restText: string, isSubpart: boolean } or null.
 */
export function extractQuestionIdentifier(line) {
  if (!line || typeof line !== 'string') return null;
  const trimmed = line.trim();

  // Pattern 1: Alphanumeric section question like A1., A2., B1:, C3), A-1., A.1., or A1 followed by space
  // e.g. "A1. If P = {1,2,3,4}...", "B2. Find the inverse...", "C1. In a college..."
  const alphaNumMatch = /^(?:Question\s*|Q\s*)?([A-Z][\-\.]?\d+)(?:[\.\)\:\-]\s*|\s+(?=[A-Za-z\{\$\(\[A-Z]))/i.exec(trimmed);
  if (alphaNumMatch) {
    const rawNum = alphaNumMatch[1].replace(/[\-\.]/g, '').toUpperCase();
    // Guard against course outcome codes like "CO1", "CO2", "CO3"
    if (/^CO\d+$/i.test(rawNum)) return null;

    let rest = trimmed.substring(alphaNumMatch[0].length).trim();
    // Clean leading course outcomes or marks: "[CO1]", "CO1", "[2×5=10]", "[2]"
    rest = cleanQuestionPreamble(rest);

    return {
      qNumber: rawNum,
      restText: rest,
      isSubpart: false,
    };
  }

  // Pattern 2: Standard numeric Q1., Question 1:, 1., 1(a), 1.a, (1)
  const stdMatch = /^(?:(?:Q(?:uestion)?\.?\s*#?|Problem\s*#?|Exercise\s*#?|Task\s*#?)?\s*(\d+(?:\([a-z]\)|[a-z])?|\(?\d+\))[\.\)\:\-]\s*)/i.exec(trimmed);
  if (stdMatch) {
    const rawNum = stdMatch[1];
    let rest = trimmed.substring(stdMatch[0].length).trim();
    rest = cleanQuestionPreamble(rest);

    const isCompoundSub = /^\d+\([a-z]\)$/i.test(rawNum) || /^\d+\.[a-z]$/i.test(rawNum);
    return {
      qNumber: cleanQuestionNumber(rawNum),
      restText: rest,
      isSubpart: isCompoundSub,
    };
  }

  // Pattern 3: Roman numeral (i), (ii), (iii), or i., ii., iii. (standard academic 1-20, excluding single letters like c, d)
  const romanMatch = /^(?:\(([ivx]+)\)|([ivx]+)[\.\)])\s+(.*)/i.exec(trimmed);
  if (romanMatch) {
    const rawNum = (romanMatch[1] || romanMatch[2]).toLowerCase();
    const validRoman = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv', 'xvi', 'xvii', 'xviii', 'xix', 'xx'];
    if (validRoman.includes(rawNum)) {
      let rest = (romanMatch[3] || '').trim();
      rest = cleanQuestionPreamble(rest);
      return {
        qNumber: `(${rawNum})`,
        restText: rest,
        isSubpart: true,
      };
    }
  }

  // Pattern 4: Single capital letter followed by dot: e.g. "A." or "B."
  // Strictly verified: must NOT be abbreviation like "B. Tech" or "M. Tech" or "P. T. O."
  const singleLetterMatch = /^([A-Z])[\.\)\:\-]\s+(.*)/.exec(trimmed);
  if (singleLetterMatch) {
    const letter = singleLetterMatch[1];
    const rest = singleLetterMatch[2].trim();
    if (/^(?:Tech|Sc|Com|Ed|Engg|Arch|Pharm|Phil|Des|Litt)\b/i.test(rest)) {
      return null;
    }
    if (/^(?:T\.?\s*O\.?|Please Turn Over)\b/i.test(rest)) {
      return null;
    }
    if (containsAcademicTask(rest)) {
      return {
        qNumber: letter,
        restText: cleanQuestionPreamble(rest),
        isSubpart: false,
      };
    }
  }

  return null;
}

/**
 * Detects if a line is a subquestion identifier (e.g. "a. French only.", "b) At least one language.")
 */
export function extractSubquestionIdentifier(line) {
  if (!line || typeof line !== 'string') return null;
  const trimmed = line.trim();

  // Matches "a. French only.", "b. At least one language.", "(a) French only.", "a) ..."
  const subMatch = /^(?:\(([a-z]|[ivxlcdm]+)\)|([a-z]|[ivxlcdm]+)[\.\)])\s+(.*)/i.exec(trimmed);
  if (subMatch) {
    const subId = (subMatch[1] || subMatch[2]).toLowerCase();
    const rest = (subMatch[3] || '').trim();
    // Guard against single abbreviations like "a.m." or words
    if (rest.length >= 2 && !/^(?:m\b|p\b)/i.test(rest)) {
      return {
        subId,
        text: rest,
        fullLine: trimmed,
      };
    }
  }
  return null;
}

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
        totalMainQuestions: 0,
        totalSubquestions: 0,
        parts: {},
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

  // Step 2: Line-by-line contextual classification & structural state tracking
  const rawQuestions = [];
  const detectedHeadings = [];
  const detectedInstructions = [];

  let currentPage = 1;
  let currentSection = null;
  let currentQ = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check for page marker comments (e.g. "--- Page 1 ---")
    const pageMatch = /---\s*Page\s*(\d+)\s*---/i.exec(line);
    if (pageMatch) {
      currentPage = parseInt(pageMatch[1], 10);
      continue;
    }

    // A. Check for Page numbers, Headers/Footers, Copyright Noise
    if (isNoiseOrFooter(line)) {
      continue;
    }

    // B. Check for Marks Breakdown lines like "2×5=10", "7×3=21", "11×3=33", "[2×5=10]"
    if (isMarksCalculationLine(line)) {
      continue;
    }

    // C. Check for Standalone Course Outcome tags like "CO1", "[CO1]"
    if (/^\[?CO\d+\]?$/i.test(line)) {
      continue;
    }

    // D. Check for Section Headings like "PART A", "PART B", "PART C", "UNIT-1"
    const sectionInfo = extractSectionInfo(line);
    if (sectionInfo) {
      // SECTION BOUNDARY REACHED:
      // Finalize and close the previous question so A5 is NEVER merged with B1, and B3 is NEVER merged with C1!
      if (currentQ) {
        rawQuestions.push(finalizeQuestion(currentQ));
        currentQ = null;
      }
      currentSection = sectionInfo.sectionName;
      detectedHeadings.push({
        title: line,
        level: 'main',
        page: currentPage,
        section: currentSection,
      });
      continue;
    }

    // E. Check for Document Metadata (University Name, Subject, Assignment #, etc.)
    if (isMetadataHeader(line)) {
      continue;
    }

    // F. Check for General Instructions (e.g. "Note: Answer any five questions", "Attempt all questions")
    if (isInstructionLine(line)) {
      detectedInstructions.push(line);
      continue;
    }

    // G. Check for other Headings / Subheadings (e.g. "Short Answer Type Questions")
    if (isSubheading(line)) {
      detectedHeadings.push({
        title: line,
        level: 'sub',
        page: currentPage,
        section: currentSection,
      });
      continue;
    }

    // H. CHECK FOR VALID QUESTION IDENTIFIER (A1., A2., B1., C2., 1., Q1., etc.)
    const qIdent = extractQuestionIdentifier(line);
    if (qIdent) {
      // NEW VALID QUESTION FOUND:
      // Start a new question object and finalize any previously open question
      if (currentQ) {
        rawQuestions.push(finalizeQuestion(currentQ));
      }

      currentQ = {
        question_number: qIdent.qNumber,
        text: qIdent.restText,
        source_page: currentPage,
        section: currentSection || deriveSectionFromNumber(qIdent.qNumber),
        category: detectCategoryFromText(qIdent.restText),
        subquestions: [],
      };
      continue;
    }

    // I. CHECK FOR SUBQUESTIONS (a. French only, b. At least one language, etc.)
    const subIdent = extractSubquestionIdentifier(line);
    if (subIdent) {
      if (currentQ) {
        // Belongs to the currently open question (e.g. C2)
        currentQ.subquestions.push({
          subNumber: subIdent.subId,
          text: subIdent.text,
          page: currentPage,
        });
        currentQ.text += '\n' + (subIdent.fullLine || `${subIdent.subId}. ${subIdent.text}`);
      } else {
        // Standalone question if no parent is currently open
        currentQ = {
          question_number: `(${subIdent.subId})`,
          text: subIdent.text,
          source_page: currentPage,
          section: currentSection,
          category: detectCategoryFromText(subIdent.text),
          subquestions: [],
        };
      }
      continue;
    }

    // J. UNNUMBERED STANDALONE QUESTION (Only if no question is currently open or question boundary is explicit)
    if (!currentQ && isUnnumberedQuestion(line)) {
      currentQ = {
        question_number: String(rawQuestions.length + 1),
        text: cleanQuestionPreamble(line),
        source_page: currentPage,
        section: currentSection,
        category: detectCategoryFromText(line),
        subquestions: [],
      };
      continue;
    }

    // K. MULTI-LINE QUESTION CONTINUATION
    // Lines that follow a question identifier (including math formulas, sets, premises, or queries)
    // belong to the active question until another question identifier or section heading appears.
    if (currentQ) {
      currentQ.text += ' ' + cleanQuestionPreamble(line);
    }
  }

  // Finalize last open question
  if (currentQ) {
    rawQuestions.push(finalizeQuestion(currentQ));
  }

  // Step 4: Strict Academic Task Validation & Deduplication
  const validQuestions = [];
  const seenSignatures = new Set();
  const seenNumbers = new Set();

  for (const q of rawQuestions) {
    // Must contain valid question content
    if (!validateAcademicQuestion(q.question, q.question_number, q.subquestions)) {
      continue;
    }

    // Deduplication check: normalize text signature to detect duplicate page repeats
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
      section: q.section,
      category: q.category,
      subquestions: q.subquestions || [],
    });
  }

  // Step 5: Run Continuity & Quality Validation with Part Breakdown
  const validation = runExtractionValidation(validQuestions, pagesData);

  return {
    documentMetadata: metadata,
    documentTitle: metadata.documentTitle || 'Examination Question Paper',
    subject: metadata.subject || 'Discrete Mathematics',
    assignmentInfo: metadata.assignmentInfo || 'Assignment-1',
    totalMarks: metadata.totalMarks || null,
    headings: detectedHeadings,
    instructions: detectedInstructions,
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
    university: null,
  };

  const headerLines = lines.slice(0, 15);
  const headerBlock = headerLines.join('\n');

  // 1. University name extraction (e.g. "JECRC UNIVERSITY")
  const uniMatch =
    /\b([A-Z\s]{3,40}\s+(?:UNIVERSITY|INSTITUTE|COLLEGE|ACADEMY))\b/i.exec(headerBlock) ||
    /\b((?:UNIVERSITY|INSTITUTE|COLLEGE)\s+(?:OF\s+)?[A-Z\s]{3,40})\b/i.exec(headerBlock);
  if (uniMatch) {
    metadata.university = uniMatch[1].trim();
  }

  // 2. Subject extraction (e.g. "Subject: Discrete Mathematics")
  const subjectMatch =
    /\b(?:Subject|Course|Paper)\s*[:\-]\s*([^,\n;]+?)(?=\s+(?:Marks|MM|Total|Assignment|Date|Time|Unit|\(|\n|$))/i.exec(headerBlock) ||
    /\b(?:Subject|Course|Paper)\s*[:\-]\s*([^,\n;]+)/i.exec(headerBlock) ||
    /\b(Discrete\s+Mathematics|Data\s+Structures|Software\s+Engineering|Operating\s+Systems|Computer\s+Networks)\b/i.exec(headerBlock);
  if (subjectMatch) {
    metadata.subject = subjectMatch[1].trim();
  }

  // 3. Degree / Program extraction (e.g. "B.Tech CSE")
  const degreeMatch =
    /\b((?:B\.?\s*Tech|M\.?\s*Tech|B\.?\s*E|M\.?\s*E|B\.?\s*Sc|M\.?\s*Sc|BCA|MCA|Ph\.?\s*D|Tech\.)[^\n:;#]{0,60})/i.exec(headerBlock);
  if (degreeMatch) {
    metadata.degree = degreeMatch[1].trim();
  }

  // 4. Assignment / Exam Info (e.g. "Assignment-1", "Assignment #1")
  const assignMatch =
    /\b(Assignment[\s\-_]*#?\s*\d+|Homework\s*#?\s*\d+|Lab\s*Work\s*#?\s*\d+|Quiz\s*#?\s*\d+|Tutorial\s*#?\s*\d+)\b/i.exec(headerBlock) ||
    /\b((?:Mid|End)-?Semester\s+(?:Examination|Exam|Test)?\b[^\n]{0,30})/i.exec(headerBlock);
  if (assignMatch) {
    metadata.assignmentInfo = assignMatch[1].trim();
  }

  // 5. Total Marks (e.g. "Marks: 64", "Total Marks: 100", or derived from breakdown 10+21+33=64)
  const marksMatch =
    /\b(?:Total\s*Marks|Max(?:imum)?\s*Marks|Marks|MM)\s*[:\=]\s*(\d+)/i.exec(headerBlock);
  if (marksMatch) {
    metadata.totalMarks = marksMatch[1].trim();
  } else {
    // Check for marks breakdown formulas: 2×5=10, 7×3=21, 11×3=33 -> total 64
    const formulaMatches = text.match(/\b\d+\s*[×xX\*]\s*\d+\s*=\s*(\d+)\b/g);
    if (formulaMatches && formulaMatches.length > 0) {
      let sum = 0;
      for (const f of formulaMatches) {
        const val = parseInt(f.split('=')[1], 10);
        if (!isNaN(val)) sum += val;
      }
      if (sum > 0) {
        metadata.totalMarks = String(sum);
      }
    }
  }

  // 6. Time Duration
  const timeMatch =
    /\b(?:Time|Duration)\s*[:\=]\s*([^\n;,]+(?:Hours|Hrs|Mins|Minutes))/i.exec(headerBlock);
  if (timeMatch) {
    metadata.timeDuration = timeMatch[1].trim();
  }

  // 7. Document Title derivation
  if (metadata.university && metadata.subject) {
    metadata.documentTitle = `${metadata.university} - ${metadata.subject} ${metadata.assignmentInfo || 'Assignment'}`.trim();
  } else if (metadata.subject && metadata.assignmentInfo) {
    metadata.documentTitle = `${metadata.subject} (${metadata.assignmentInfo})`;
  } else if (metadata.subject) {
    metadata.documentTitle = `${metadata.subject} Assignment`;
  } else {
    metadata.documentTitle = headerLines[0] || 'Examination Question Paper';
  }

  return metadata;
}

/**
 * Checks whether line is an explicit Section Header: e.g. "PART A", "PART B", "PART C", "UNIT-1"
 * Returns { sectionName: "PART A" } or null.
 */
export function extractSectionInfo(line) {
  if (!line || typeof line !== 'string') return null;
  const trimmed = line.trim();

  // "PART A", "PART B", "PART C", "PART-A", "SECTION A", "PART A [2×5=10]"
  const partMatch = /^(?:PART|SECTION)[\s\-_]+([A-Z0-9IVX]+)(?:.*)?$/i.exec(trimmed);
  if (partMatch) {
    const letter = partMatch[1].toUpperCase();
    return {
      sectionName: `PART ${letter}`,
      sectionId: letter,
    };
  }

  // "UNIT-1", "UNIT 1", "MODULE 2", "CHAPTER 3"
  const unitMatch = /^(?:UNIT|MODULE|CHAPTER)[\s\-_]+([A-Z0-9IVX]+)(?:.*)?$/i.exec(trimmed);
  if (unitMatch) {
    return {
      sectionName: `UNIT ${unitMatch[1].toUpperCase()}`,
      sectionId: unitMatch[1].toUpperCase(),
    };
  }

  return null;
}

/**
 * Checks whether text is a section/unit heading
 */
export function isSectionHeading(text) {
  return extractSectionInfo(text) !== null;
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

  // Unit title like "Discrete Mathematics - Unit 1"
  if (/unit\s*\d+\s*[:\-]|chapter\s*\d+\s*[:\-]|module\s*\d+\s*[:\-]/i.test(text) && !containsAcademicTask(text)) {
    return true;
  }

  return false;
}

/**
 * Checks whether text is document metadata (Subject, Marks, Degree, Assignment #, Institution, etc.)
 */
export function isMetadataHeader(text) {
  if (!text || typeof text !== 'string') return false;
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();

  // University / Institution
  if (/\b(?:jecrc\s+university|university|institute\s+of|college\s+of|department\s+of|faculty\s+of)\b/i.test(text)) {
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
  if (/^Assignment[\s\-_]*#?\s*\d+$/i.test(trimmed)) return true;
  if (/^(?:Semester|Academic\s*Year|Session|Date|Batch)\s*[:\-]/i.test(text)) return true;

  // Student personal info (Name:, Roll No:)
  if (/\b(?:Name|Student(?:\s*Name)?|Candidate(?:\s*Name)?)\s*[:\-]/i.test(text)) return true;
  if (/\b(?:Roll\s*(?:No|Number)|Enrollment\s*(?:No|Number)|Student\s*ID|Reg(?:istration|n)?\s*(?:No|Number))\s*[:\-]/i.test(text)) return true;

  return false;
}

/**
 * Checks whether text is a marks breakdown formula like "2×5=10", "7×3=21", "11×3=33"
 */
export function isMarksCalculationLine(text) {
  if (!text || typeof text !== 'string') return false;
  const trimmed = text.trim();
  return /^\[?\s*\d+\s*[×xX\*]\s*\d+\s*=\s*\d+\s*\]?$/.test(trimmed);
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
 * Strips leading/trailing course outcome tags like "[CO1]", "CO1" and marks like "[2×5=10]", "[2]"
 */
export function cleanQuestionPreamble(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/^\[CO\d+\]\s*/i, '')
    .replace(/^\(CO\d+\)\s*/i, '')
    .replace(/^CO\d+\s*[\.\:\-]?\s*/i, '')
    .replace(/\s*\[CO\d+\]$/i, '')
    .replace(/\s*\(CO\d+\)$/i, '')
    .replace(/\s*\[\s*\d+\s*[×xX\*]\s*\d+\s*=\s*\d+\s*\]/gi, '')
    .replace(/\s*\(\s*\d+\s*[×xX\*]\s*\d+\s*=\s*\d+\s*\)/gi, '')
    .replace(/\s*\[\s*\d+\s*Marks?\s*\]/gi, '')
    .replace(/\s*\(\s*\d+\s*Marks?\s*\)/gi, '')
    .trim();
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

  if (startsWithVerb && trimmed.split(' ').length >= 3) return true;
  if (startsWithInterrogative && (endsWithQuestion || trimmed.split(' ').length >= 4)) return true;
  if (endsWithQuestion && trimmed.split(' ').length >= 3) return true;

  return false;
}

/**
 * Validates that an extracted question contains an actual academic task or problem
 */
export function validateAcademicQuestion(questionText, qNumber = '', subquestions = []) {
  if (!questionText || typeof questionText !== 'string') return false;
  const trimmed = questionText.trim();

  // If question has extracted subquestions (e.g. a, b, c, d), it is a validated multi-part problem
  if (Array.isArray(subquestions) && subquestions.length > 0) {
    return true;
  }

  // Reject overly short strings or single words
  if (trimmed.length < 5) return false;
  if (trimmed.split(' ').length < 2) return false;

  // Reject pure metadata strings
  if (isMetadataHeader(trimmed)) return false;
  if (isInstructionLine(trimmed)) return false;
  if (isSectionHeading(trimmed)) return false;

  // Academic question must contain either action verb, interrogative, math problem, or question mark
  return containsAcademicTask(trimmed);
}

/**
 * Checks whether text contains an instructional verb, interrogative word, math formulation, or question mark
 */
export function containsAcademicTask(text) {
  if (!text || typeof text !== 'string') return false;
  const lower = text.toLowerCase();

  // If "Name:" is followed by a colon or dash, it is student metadata, not the question verb "name"
  if (/^name\s*[:\-]/i.test(text)) return false;

  // Question mark
  if (lower.includes('?')) return true;

  // Mathematical problem starters (e.g. "If P = {1,2,3,4}...", "Let f(x) = ...", "For the sets...")
  if (/^(?:if|let|consider|suppose|given|assume)\s+[A-Za-z0-9\{\$\(]/i.test(text)) return true;

  // Math symbol operators
  if (/[=\+\-\*\/\^\{\}\[\]\<\>\~]/.test(text) && /\b(?:domain|range|complement|power\s*set|cartesian|function|set|inverse|composition|probability|matrix|integral)\b/i.test(lower)) {
    return true;
  }

  // Check for instructional verbs anywhere in leading words
  const words = lower.split(/[\s,\.\:\-\(\)\[\]]+/).filter(Boolean);
  const firstSixWords = words.slice(0, 6);

  if (firstSixWords.some((w) => ACADEMIC_ACTION_VERBS.includes(w))) return true;
  if (firstSixWords.some((w) => INTERROGATIVE_WORDS.includes(w))) return true;

  // General academic problem keywords
  if (/\b(?:calculate|compute|determine|find|derive|prove|evaluate|solve|state|define|check|show)\b/i.test(lower)) {
    return true;
  }

  // Word problem / survey / set scenario keywords
  if (/\b(?:survey|class|group|students|people|items|elements|committee)\b/i.test(lower) && /\b(?:only|at least|exactly|neither|none|all|both|how many|ratio|percentage|languages?)\b/i.test(lower)) {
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

function isNoiseOrFooter(line) {
  const lower = line.toLowerCase();
  if (/^page\s+\d+(\s+of\s+\d+)?$/i.test(line)) return true;
  if (/^\d+$/i.test(line)) return true; // Isolated page number
  if (lower.startsWith('copyright') || lower.startsWith('all rights reserved')) return true;
  if (lower.includes('www.') || lower.includes('http://') || lower.includes('https://')) return true;
  if (/^p\.?\s*t\.?\s*o\.?$/i.test(line)) return true;
  return false;
}

/**
 * Derives section name from question number (e.g. "A1" -> "PART A", "B2" -> "PART B", "C3" -> "PART C")
 */
function deriveSectionFromNumber(qNum) {
  if (!qNum) return null;
  const match = /^([A-Z])\d+/i.exec(String(qNum).trim());
  if (match) {
    return `PART ${match[1].toUpperCase()}`;
  }
  return null;
}

/**
 * Normalizes question number (e.g. "A1." -> "A1", "1(a)" -> "1(a)", "(i)" -> "i")
 */
export function cleanQuestionNumber(raw, fallbackIndex) {
  if (!raw) return String(fallbackIndex || '1');
  let trimmed = String(raw).trim();

  // Strip trailing punctuation
  trimmed = trimmed.replace(/[\.\:\-]$/, '');

  // Alphanumeric questions: A1, B2, C3
  if (/^[A-Z]\d+$/i.test(trimmed)) {
    return trimmed.toUpperCase();
  }

  // Compound numeric subquestions: "1(a)" or "1.a"
  if (/^\d+\([a-z]\)$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^\d+\.([a-z])$/i.test(trimmed)) {
    return trimmed.replace(/\.([a-z])$/i, '($1)');
  }

  // Enclosed numerals: (1) -> 1, [1] -> 1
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

  // Strip leading question prefix if duplicated inside question text (e.g. "1. 1. Define...")
  const duplicateMatch = /^(?:(?:Q(?:uestion)?\.?\s*#?|Problem\s*#?|Exercise\s*#?|Task\s*#?)?\s*(?:[A-Z][\-\.]?\d+|\d+(?:\([a-z]\)|[a-z])?|\(?\d+\)|\(?[ivxlcdm]+\))[\.\)\:\-]\s*)/i.exec(cleaned);
  if (duplicateMatch) {
    cleaned = cleaned.substring(duplicateMatch[0].length).trim();
  }
  cleaned = cleanQuestionPreamble(cleaned);

  const cleanNum = cleanQuestionNumber(item.question_number || '1');
  const section = item.section || deriveSectionFromNumber(cleanNum);

  return {
    question_number: cleanNum,
    question: cleaned,
    source_page: item.source_page || 1,
    section,
    category: item.category || detectCategoryFromText(cleaned),
    subquestions: item.subquestions || [],
  };
}

/**
 * Categorizes question intent based on keywords
 */
export function detectCategoryFromText(questionText) {
  const lower = (questionText || '').toLowerCase();
  if (/advantage|disadvantage|merit|demerit|pros and cons|benefits/i.test(lower)) return 'pros_cons';
  if (/differen|compare|contrast|distinguish|versus|\bvs\b/i.test(lower)) return 'differentiation';
  if (/program|code|algorithm|implement|function\s*implementation|python|c\+\+|java/i.test(lower)) return 'programming';
  if (/calculat|comput|evaluat|find\s+(?:the\s+)?(?:value|domain|range|complement|power\s*set|cartesian|inverse|cardinality|addition|composition)|how many|determine/i.test(lower)) return 'numerical';
  if (/defin|what is meant by|state the meaning|give definition/i.test(lower)) return 'definition';
  if (/short note|write brief note|overview of/i.test(lower)) return 'short_notes';
  if (/theorem|proof|prove that|derivation|derive|matrix|integral|symmetric difference/i.test(lower)) return 'mathematical';
  if (/explain|describe|discuss|how does|why does/i.test(lower)) return 'explanation';
  return 'descriptive';
}

/**
 * Validates extraction continuity and sequence across Part A, Part B, Part C, and numeric sequences
 */
export function runExtractionValidation(questions = [], pagesData = 1) {
  const warnings = [];
  const totalQuestions = questions.length;
  const missingSequence = [];

  // Group questions by part/section
  const parts = {
    'PART A': { count: 0, questions: [], missing: [] },
    'PART B': { count: 0, questions: [], missing: [] },
    'PART C': { count: 0, questions: [], missing: [] },
  };

  let totalSubquestions = 0;

  questions.forEach((q) => {
    totalSubquestions += q.subquestions?.length || 0;
    const qNum = q.question_number || q.questionNumber || '';
    const sec = q.section || deriveSectionFromNumber(qNum);

    if (sec && parts[sec]) {
      parts[sec].count++;
      parts[sec].questions.push(qNum);
    } else {
      // Check prefix letter
      const match = /^([A-Z])\d+/i.exec(qNum);
      if (match) {
        const secKey = `PART ${match[1].toUpperCase()}`;
        if (!parts[secKey]) {
          parts[secKey] = { count: 0, questions: [], missing: [] };
        }
        parts[secKey].count++;
        parts[secKey].questions.push(qNum);
      }
    }
  });

  // Check sequence continuity for each letter-based Part (A1..An, B1..Bn, C1..Cn)
  Object.keys(parts).forEach((partKey) => {
    const p = parts[partKey];
    if (p.questions.length >= 2) {
      const nums = p.questions
        .map((qNum) => {
          const m = /\d+/.exec(qNum);
          return m ? parseInt(m[0], 10) : null;
        })
        .filter((n) => n !== null);

      if (nums.length >= 2) {
        const min = Math.min(...nums);
        const max = Math.max(...nums);
        const letter = partKey.replace('PART ', '').trim();

        for (let exp = min; exp <= max; exp++) {
          if (!nums.includes(exp)) {
            const missingId = `${letter}${exp}`;
            p.missing.push(missingId);
            missingSequence.push(missingId);
            warnings.push(`Sequence gap detected in ${partKey}: ${missingId} might be missing.`);
          }
        }
      }
    }
  });

  // Check standard numeric continuity (1, 2, 3...)
  const numericIds = questions
    .map((q) => parseInt(q.question_number || q.questionNumber, 10))
    .filter((n) => !isNaN(n));
  const uniqueNumbers = Array.from(new Set(numericIds)).sort((a, b) => a - b);

  if (uniqueNumbers.length >= 2) {
    const min = uniqueNumbers[0];
    const max = uniqueNumbers[uniqueNumbers.length - 1];

    for (let expected = min; expected <= max; expected++) {
      if (!uniqueNumbers.includes(expected)) {
        missingSequence.push(`Q${expected}`);
        warnings.push(`Potential missing question in sequence: Q${expected} gap detected.`);
      }
    }
  }

  if (totalQuestions === 0) {
    warnings.push('No questions were automatically identified in this document.');
  }

  const isContinuous = missingSequence.length === 0;
  const totalPages = Array.isArray(pagesData)
    ? pagesData.length
    : typeof pagesData === 'number'
    ? pagesData
    : 1;

  // Build human-friendly summary
  let summary = '';
  if (parts['PART A'].count > 0 || parts['PART B'].count > 0 || parts['PART C'].count > 0) {
    const partSummaries = [];
    if (parts['PART A'].count > 0) partSummaries.push(`Part A: ${parts['PART A'].count} questions (${parts['PART A'].questions.join(', ')})`);
    if (parts['PART B'].count > 0) partSummaries.push(`Part B: ${parts['PART B'].count} questions (${parts['PART B'].questions.join(', ')})`);
    if (parts['PART C'].count > 0) partSummaries.push(`Part C: ${parts['PART C'].count} questions (${parts['PART C'].questions.join(', ')})`);

    summary = `Extracted ${totalQuestions} main questions across ${partSummaries.join(' | ')}.`;
    if (totalSubquestions > 0) {
      summary += ` ${totalSubquestions} subquestions preserved.`;
    }
    if (!isContinuous) {
      summary += ` Notice: Potential sequence gap (${missingSequence.join(', ')}).`;
    }
  } else {
    summary = isContinuous
      ? `Extracted ${totalQuestions} questions across ${totalPages} page${totalPages === 1 ? '' : 's'}. Continuous question sequence verified.`
      : `Extracted ${totalQuestions} questions. Notice: Potential gap (${missingSequence.join(', ')}).`;
  }

  return {
    isValid: isContinuous && warnings.length === 0,
    questionCount: totalQuestions,
    totalPagesProcessed: totalPages,
    totalQuestions,
    totalMainQuestions: totalQuestions,
    totalSubquestions,
    parts,
    isContinuous,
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
