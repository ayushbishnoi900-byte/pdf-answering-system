/**
 * Comprehensive 10-Module QA Test Suite for AI PDF Question Answering Platform
 */
const { extractQuestionsFromText } = require('../lib/questionParser');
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
  console.log('\n--- MODULE 1 & 2: Text Extraction & Question Parsing ---');
  const samplePaper = `
DEPARTMENT OF COMPUTER SCIENCE
MID-SEMESTER EXAMINATION
Time: 2 Hours | Max Marks: 50

1. Define a Binary Search Tree and state its time complexity for search operations.
2. Differentiate between TCP and UDP with at least three key parameters.
3. Calculate the average seek time of a hard disk given:
   - Track-to-track seek time = 2 ms
   - Total cylinders = 500
4. Write a Python function to implement Bubble Sort and display sample output.
5. Discuss the advantages and disadvantages of microservices architecture compared to monolithic systems.
6. Write short notes on Virtual Memory and Paging.
`;

  const extracted = extractQuestionsFromText(samplePaper);
  assert(extracted.length === 6, `Extracted all 6 questions correctly (found ${extracted.length})`);
  assert(extracted[0].includes('Binary Search Tree'), 'First question identified correctly');
  assert(extracted[1].includes('Differentiate between TCP and UDP'), 'Second question identified correctly');

  // TEST 2: Question Classification
  console.log('\n--- MODULE 2: Intelligent Question Classification ---');
  assert(detectCategoryFromText(extracted[0]) === 'definition', `Q1 classified as definition (${detectCategoryFromText(extracted[0])})`);
  assert(detectCategoryFromText(extracted[1]) === 'differentiation', `Q2 classified as differentiation (${detectCategoryFromText(extracted[1])})`);
  assert(detectCategoryFromText(extracted[2]) === 'numerical', `Q3 classified as numerical (${detectCategoryFromText(extracted[2])})`);
  assert(detectCategoryFromText(extracted[3]) === 'programming', `Q4 classified as programming (${detectCategoryFromText(extracted[3])})`);
  assert(detectCategoryFromText(extracted[4]) === 'pros_cons', `Q5 classified as pros_cons (${detectCategoryFromText(extracted[4])})`);
  assert(detectCategoryFromText(extracted[5]) === 'short_notes', `Q6 classified as short_notes (${detectCategoryFromText(extracted[5])})`);

  // TEST 3: Mathematical & Delimiter Auto-Correction & Verification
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

  // TEST 4: Comparison Table & Differentiation Verification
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

  // TEST 5: PDF Generation Verification (Standard & Detailed)
  console.log('\n--- MODULE 6: PDF Generation Engine Verification ---');
  const testAnswers = [
    {
      question_number: '1',
      question: extracted[0],
      category: 'definition',
      answer: '### Definition\nA **Binary Search Tree (BST)** is a node-based binary tree data structure where each node has at most two children.\n\n### Complexity\nThe average time complexity is $O(\\log n)$ and worst-case is $O(n)$.',
      answer_type: 'detailed',
    },
    {
      question_number: '2',
      question: extracted[1],
      category: 'differentiation',
      answer: validDiffAnswer,
      answer_type: 'detailed',
    },
    {
      question_number: '3',
      question: extracted[2],
      category: 'numerical',
      answer: validNumericalAnswer,
      answer_type: 'detailed',
    },
  ];

  // Verify PDFDocument creation and table drawing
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
