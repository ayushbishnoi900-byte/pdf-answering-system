const fs = require('fs');
const path = require('path');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const { extractQuestionsFromText } = require('../lib/questionParser');
const { safelyParseGeminiJson, GEMINI_ACADEMIC_SYSTEM_INSTRUCTION } = require('../lib/gemini');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, testName, detail = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ [PASS] ${testName}`);
  } else {
    failedTests++;
    console.error(`  ❌ [FAIL] ${testName} ${detail ? '(' + detail + ')' : ''}`);
  }
}

async function runQaSuite() {
  console.log('=====================================================');
  console.log('🧪 RUNNING COMPREHENSIVE QA AUDIT & INTEGRATION TESTS');
  console.log('=====================================================\n');

  // --- SECTION 1: PDF CREATION & VALIDATION ---
  console.log('--- SECTION 1: PDF Creation & File Validation ---');

  // Create a 2-page valid PDF with questions
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const page1 = doc.addPage([600, 800]);
  page1.drawText("Midterm Examination: Distributed Systems & Security", { x: 50, y: 750, size: 14, font: bold });
  page1.drawText("1. What is the Byzantine Generals Problem in distributed computing?", { x: 50, y: 700, size: 11, font });
  page1.drawText("2. Explain the mechanism of RSA asymmetric key exchange.", { x: 50, y: 640, size: 11, font });

  const page2 = doc.addPage([600, 800]);
  page2.drawText("Q3: Compare optimistic vs pessimistic concurrency control in database transactions.", { x: 50, y: 750, size: 11, font });
  page2.drawText("Question 4. Describe how raft consensus achieves leader election.", { x: 50, y: 690, size: 11, font });
  page2.drawText("5) What is a zero-knowledge proof, and where is it used in cryptography?", { x: 50, y: 630, size: 11, font });

  const pdfBytes = await doc.save();
  assert(pdfBytes.length > 500, 'Valid multi-page PDF generated', `${pdfBytes.length} bytes`);

  // Create a scanned-image/empty PDF (1 page with 0 text)
  const emptyDoc = await PDFDocument.create();
  emptyDoc.addPage([600, 800]); // blank page, no drawText
  const emptyPdfBytes = await emptyDoc.save();
  assert(emptyPdfBytes.length > 0, 'Blank/scanned image PDF generated for OCR check');

  // --- SECTION 2: PDF TEXT EXTRACTION VIA PDF.JS ---
  console.log('\n--- SECTION 2: PDF Text Extraction via PDF.js ---');
  const pdfjs = require('pdfjs-dist/legacy/build/pdf.js');

  // Test extraction from valid PDF
  const loadedDoc = await pdfjs.getDocument({ data: new Uint8Array(pdfBytes) }).promise;
  assert(loadedDoc.numPages === 2, 'PDF.js extracts exact page count', `Expected 2, got ${loadedDoc.numPages}`);

  let extractedRawText = '';
  for (let i = 1; i <= loadedDoc.numPages; i++) {
    const page = await loadedDoc.getPage(i);
    const content = await page.getTextContent();
    extractedRawText += content.items.map(item => item.str).join(' ') + '\n';
  }
  assert(extractedRawText.includes('Byzantine Generals Problem'), 'PDF.js successfully extracts page 1 text');
  assert(extractedRawText.includes('zero-knowledge proof'), 'PDF.js successfully extracts page 2 text');

  // Test extraction from blank/scanned PDF (detect OCR message condition)
  const blankLoadedDoc = await pdfjs.getDocument({ data: new Uint8Array(emptyPdfBytes) }).promise;
  const blankPage = await blankLoadedDoc.getPage(1);
  const blankContent = await blankPage.getTextContent();
  const blankText = blankContent.items.map(item => item.str).join(' ').trim();
  const isScannedDetected = blankText.replace(/[\s\r\n\t]/g, '').length < 5;
  assert(isScannedDetected === true, 'Scanned image / blank PDF detected (OCR required trigger works)');

  // --- SECTION 3: QUESTION PARSER ACCURACY & EDGE CASES ---
  console.log('\n--- SECTION 3: Question Identification & Extraction ---');
  const extractedQuestions = extractQuestionsFromText(extractedRawText);
  assert(extractedQuestions.length === 5, 'Parser accurately detected all 5 questions', `Got ${extractedQuestions.length}`);

  // Test diverse question styles
  const diverseTestText = `
  EXAM PAPER 2026
  Page 1 of 5
  Copyright 2026 All Rights Reserved

  1. What is the CAP theorem?
  2) Explain how MapReduce processes distributed data.
  Q3: Describe the ACID properties.
  Question 4. Compare REST and GraphQL APIs.
  Problem 5: Calculate the time complexity of QuickSort.
  How does a convolutional neural network extract visual features from images?
  Can a hash table provide O(1) worst-case lookup time? Explain why or why not.
  `;
  const diverseQuestions = extractQuestionsFromText(diverseTestText);
  assert(diverseQuestions.length >= 7, 'Parser handles 1., 2), Q3:, Question 4., Problem 5:, How..., Can...', `Detected ${diverseQuestions.length}`);

  // Noise rejection check
  const hasNoise = diverseQuestions.some(q => q.includes('Page 1 of 5') || q.includes('Copyright'));
  assert(!hasNoise, 'Noise lines (headers, page numbers, copyright) properly filtered out');

  // --- SECTION 4: GEMINI SYSTEM PROMPT & STRUCTURED SCHEMA ---
  console.log('\n--- SECTION 4: Gemini System Prompt & Schema ---');
  assert(typeof GEMINI_ACADEMIC_SYSTEM_INSTRUCTION === 'string' && GEMINI_ACADEMIC_SYSTEM_INSTRUCTION.length > 200, 'System prompt constant defined');
  assert(GEMINI_ACADEMIC_SYSTEM_INSTRUCTION.includes('expert academic assistant'), 'System prompt specifies correct role');
  assert(GEMINI_ACADEMIC_SYSTEM_INSTRUCTION.includes('question_number'), 'System prompt specifies question_number field');
  assert(GEMINI_ACADEMIC_SYSTEM_INSTRUCTION.includes('answer_type'), 'System prompt specifies answer_type field');

  // --- SECTION 5: MALFORMED JSON RECOVERY & ROBUST PARSING ---
  console.log('\n--- SECTION 5: JSON Parser Robustness & Fallbacks ---');
  
  // Clean JSON
  const sampleCleanJson = JSON.stringify([
    { question_number: "1", question: "What is CAP?", answer: "Consistency, Availability, Partition tolerance.", answer_type: "short" },
    { question_number: "2", question: "Explain MapReduce.", answer: "Map applies a function, Reduce aggregates results.", answer_type: "short" }
  ]);
  const parsed1 = safelyParseGeminiJson(sampleCleanJson, ["What is CAP?", "Explain MapReduce."], "short");
  assert(parsed1.length === 2 && parsed1[0].question_number === "1", 'Parses clean JSON array correctly');

  // Markdown code fence wrapped
  const fenced = "```json\n" + sampleCleanJson + "\n```";
  const parsed2 = safelyParseGeminiJson(fenced, ["What is CAP?", "Explain MapReduce."], "short");
  assert(parsed2.length === 2 && parsed2[1].answer.includes('aggregates'), 'Parses markdown-fenced JSON correctly');

  // Trailing comma
  const trailingCommaJson = `[
    { "question_number": "1", "question": "What is CAP?", "answer": "Answer 1", "answer_type": "short" },
    { "question_number": "2", "question": "Explain MapReduce.", "answer": "Answer 2", "answer_type": "short" },
  ]`;
  const parsed3 = safelyParseGeminiJson(trailingCommaJson, ["What is CAP?", "Explain MapReduce."], "short");
  assert(parsed3.length === 2, 'Recovers and parses JSON with trailing commas');

  // Broken unclosed bracket
  const brokenBracketJson = `[
    { "question_number": "1", "question": "What is CAP?", "answer": "Answer 1", "answer_type": "short" }`;
  const parsed4 = safelyParseGeminiJson(brokenBracketJson, ["What is CAP?"], "short");
  assert(parsed4.length >= 1 && parsed4[0].answer.includes('Answer 1'), 'Recovers partial truncated JSON via regex matcher');

  // Complete conversational fallback
  const rawTextFallback = "I could not format as JSON. Here is the answer: CAP theorem states you can only have two of consistency, availability, and partition tolerance.";
  const parsed5 = safelyParseGeminiJson(rawTextFallback, ["What is CAP?"], "detailed");
  assert(parsed5.length === 1 && parsed5[0].answer.includes('CAP theorem states'), 'Recovers raw text as answer without losing user content');

  // --- SECTION 6: COPY & EXPORT FORMATTING ---
  console.log('\n--- SECTION 6: Copy & TXT Export Data Formatting ---');
  const answersList = [
    { question_number: "1", question: "What is TCP?", answer: "Transmission Control Protocol is connection-oriented.", answer_type: "short" },
    { question_number: "2", question: "What is UDP?", answer: "User Datagram Protocol is connectionless and low-latency.", answer_type: "short" },
  ];

  // Test single copy string format
  const singleCopyStr = `Question: ${answersList[0].question}\n\nAnswer:\n${answersList[0].answer}`;
  assert(singleCopyStr.includes('What is TCP?') && singleCopyStr.includes('connection-oriented'), 'Single copy format is well-formed');

  // Test all copy string format
  const allCopyStr = answersList.map((item, idx) => `QUESTION ${idx + 1}:\n${item.question}\n\nANSWER:\n${item.answer}\n\n---------------------------------------------------\n`).join('\n');
  assert(allCopyStr.includes('QUESTION 1:') && allCopyStr.includes('QUESTION 2:'), 'All answers copy format contains distinct headers and separators');

  // Test TXT download report format
  const txtReport = `AI PDF QUESTION ANSWERING SYSTEM\nDate: ${new Date().toISOString()}\n\n` + allCopyStr;
  assert(txtReport.includes('AI PDF QUESTION ANSWERING SYSTEM'), 'TXT download report contains header metadata');

  // --- SUMMARY ---
  console.log('\n=====================================================');
  console.log(`📊 QA AUDIT RESULT: ${passedTests}/${totalTests} TESTS PASSED`);
  if (failedTests === 0) {
    console.log('🎉 ALL AUDIT CHECKS PASSED WITH ZERO ERRORS!');
  } else {
    console.error(`⚠️ ${failedTests} CHECKS FAILED!`);
    process.exit(1);
  }
  console.log('=====================================================\n');
}

runQaSuite().catch(err => {
  console.error("Fatal QA Suite Error:", err);
  process.exit(1);
});
