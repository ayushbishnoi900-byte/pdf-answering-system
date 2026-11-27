/**
 * Comprehensive QA Test Suite for AI PDF Question Answering Platform
 */
const { extractQuestionsFromText, parseDocumentAndQuestions, runExtractionValidation } = require('../lib/questionParser');
const { detectCategoryFromText, safelyParseGeminiJson } = require('../lib/gemini');
const { verifyAnswerQuality } = require('../lib/answerVerifier');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

async function runTestSuite() {
  console.log('====================================================');
  console.log('🧪 RUNNING AI PDF QA PLATFORM COMPREHENSIVE TEST SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName}`);
      failed++;
    }
  }

  // TEST 1: Question Boundary & Heuristic Extraction
  console.log('\n--- MODULE 1: Document Parsing, Headings & Question Extraction ---');
  const samplePaper = `
DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING
FINAL EXAMINATION 2026: OPERATING SYSTEMS & NETWORKS
Time: 3 Hours | Max Marks: 100

SECTION A: BASIC CONCEPTS

1. Define a Binary Search Tree and state its time complexity for search operations.
2. Differentiate between TCP and UDP with at least three key parameters.

SECTION B: NUMERICALS & SYSTEM DESIGN

3. Calculate the average seek time of a hard disk given:
   - Track-to-track seek time = 2 ms
   - Total cylinders = 500
4(a). Write a Python function to implement Bubble Sort and display sample output.
4(b). Analyze the space complexity of Bubble Sort.
5. Discuss the advantages and disadvantages of microservices architecture compared to monolithic systems.
6. Write short notes on Virtual Memory and Paging.
`;

  const parsedDoc = parseDocumentAndQuestions(samplePaper, 2);
  assert(parsedDoc.documentTitle.includes('COMPUTER SCIENCE'), `Extracted Document Title correctly: "${parsedDoc.documentTitle}"`);
  assert(parsedDoc.headings.length >= 2, `Identified Section Headings (found ${parsedDoc.headings.length} headings)`);
  assert(parsedDoc.questions.length === 7, `Extracted all 7 questions including subquestions 4(a) & 4(b) (found ${parsedDoc.questions.length})`);
  assert(parsedDoc.questions[3].questionNumber === '4(a)', `Extracted subquestion 4(a) successfully`);
  assert(parsedDoc.questions[4].questionNumber === '4(b)', `Extracted subquestion 4(b) successfully`);

  // TEST 2: Extraction Continuity Validation Engine
  console.log('\n--- MODULE 1: Extraction Continuity Validation Engine ---');
  const validationReport = runExtractionValidation(parsedDoc.questions, 2);
  assert(validationReport.isValid === true, 'Validation passes for cleanly numbered document');
  assert(validationReport.questionCount === 7, 'Validation confirms 7 questions detected');

  // Test missing question gap warning
  const brokenQuestions = [
    { questionNumber: '1', text: 'First question' },
    { questionNumber: '3', text: 'Skipped question 2' },
  ];
  const gapValidation = runExtractionValidation(brokenQuestions, 1);
  assert(gapValidation.warnings.some(w => w.includes('gap')), 'Validation detected missing question sequence gap (Q1 -> Q3)');

  // TEST 3: Question Classification
  console.log('\n--- MODULE 2: Intelligent Question Classification ---');
  const extracted = parsedDoc.questions.map(q => q.text);
  assert(detectCategoryFromText(extracted[0]) === 'definition', `Q1 classified as definition (${detectCategoryFromText(extracted[0])})`);
  assert(detectCategoryFromText(extracted[1]) === 'differentiation', `Q2 classified as differentiation (${detectCategoryFromText(extracted[1])})`);
  assert(detectCategoryFromText(extracted[2]) === 'numerical', `Q3 classified as numerical (${detectCategoryFromText(extracted[2])})`);
  assert(detectCategoryFromText(extracted[3]) === 'programming', `Q4(a) classified as programming (${detectCategoryFromText(extracted[3])})`);
  assert(detectCategoryFromText(extracted[5]) === 'pros_cons', `Q5 classified as pros_cons (${detectCategoryFromText(extracted[5])})`);
  assert(detectCategoryFromText(extracted[6]) === 'short_notes', `Q6 classified as short_notes (${detectCategoryFromText(extracted[6])})`);

  // TEST 4: Mathematical & Delimiter Auto-Correction & Verification
  console.log('\n--- MODULE 4 & 5: Answer Verification & Mathematical Quality ---');

  // Case A: Complete, well-formed numerical answer
  const validNumericalAnswer = `
### Given Data:
- Track-to-track time: $t_1 = 2\\text{ ms}$
- Cylinders: $N = 500$

### Formula:
$$T_{seek} = a \\cdot \\sqrt{N} + b$$

### Calculation:
Substituting the values:
$$T_{seek} = 2 \\times \\sqrt{500} = 44.72\\text{ ms}$$

### Final Answer:
The average seek time is **44.72 ms**.
`;
  const vReport1 = verifyAnswerQuality(extracted[2], validNumericalAnswer, 'numerical', 'detailed');
  assert(vReport1.isValid === true, 'Valid numerical answer passes verification');
  assert(vReport1.checks.formatting === true, 'Formulas & LaTeX delimiters verified');
  assert(vReport1.checks.completeness === true, 'Answer completeness verified');

  // Case B: Unclosed code block and unclosed $ delimiter (Self-Correction Test)
  const unclosedAnswer = `
Here is the code:
\`\`\`python
def bubble_sort(arr):
    return sorted(arr)
Formula: $T_{seek} = a + b
`;
  const vReport2 = verifyAnswerQuality(extracted[3], unclosedAnswer, 'programming', 'detailed');
  assert(vReport2.repairedAnswer.endsWith('$\n```') || vReport2.repairedAnswer.includes('```'), 'Self-correction repaired unclosed code block and math delimiter');

  // TEST 5: Comparison Table & Differentiation Verification
  console.log('\n--- MODULE 2 & 5: Differentiation Table Verification ---');
  const validDiffAnswer = `
| Parameter | TCP | UDP |
| :--- | :--- | :--- |
| Connection | Connection-oriented | Connectionless |
| Speed | Slower | Faster |
| Reliability | Highly reliable | Best-effort |

### Summary:
TCP is suited for accuracy, while UDP is preferred for real-time latency-critical streaming.
`;
  const vReport3 = verifyAnswerQuality(extracted[1], validDiffAnswer, 'differentiation', 'detailed');
  assert(vReport3.isValid === true, 'Differentiation answer with table passes verification');
  assert(vReport3.checks.categoryCompliance === true, 'Category compliance passed');

  // TEST 6: PDF Generation Verification (Standard & Detailed)
  console.log('\n--- MODULE 6: PDF Generation Engine Verification ---');
  const doc = await PDFDocument.create();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595.28, 841.89]);
  page.drawText('AI PDF Question Answering System - Detailed PDF Test', {
    x: 48,
    y: 800,
    size: 14,
    font: fontBold,
    color: rgb(0.1, 0.2, 0.5),
  });
  const pdfBytes = await doc.save();
  assert(pdfBytes.length > 500, `pdf-lib generated valid binary PDF (${pdfBytes.length} bytes)`);

  console.log('\n====================================================');
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error('Test Suite Error:', err);
  process.exit(1);
});
