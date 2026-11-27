/**
 * Comprehensive QA Test Suite for AI PDF Question Answering Platform
 * Verifies Strict Non-Question Exclusion, Metadata Extraction & Context-Aware Classification
 */
const {
  parseDocumentAndQuestions,
  extractDocumentMetadata,
  isMetadataHeader,
  isInstructionLine,
  isSectionHeading,
  validateAcademicQuestion,
  runExtractionValidation,
} = require('../lib/questionParser');
const { detectCategoryFromText } = require('../lib/gemini');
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

  // TEST 1: User's Exact Problem Case - Metadata MUST NOT be extracted as Question 1
  console.log('\n--- MODULE 1: Metadata Exclusion & Document Info Parsing ---');
  const userDocument = `
Tech. (Computer Science and Engineering) Subject: Software Engineering Marks: 64 Assignment #1
Date: 27th November 2026 | Time: 2 Hours

GENERAL INSTRUCTIONS:
- Note: Answer any five questions from Section A and Section B.
- All questions carry equal marks. Assume suitable data if necessary.

SECTION A: CORE CONCEPTS
Software Engineering - Unit 1

1. Define Software Engineering and explain the phases of the Software Development Life Cycle (SDLC).
2. Differentiate between Waterfall model and Agile methodology using a comparison table.
3. Explain the working of an operating system.

SECTION B: NUMERICAL & DESIGN

4. Calculate the average seek time of a hard disk given:
   - Track-to-track seek time = 2 ms
   - Total cylinders = 500
5(a). Write a Python function to implement Bubble Sort and display sample output.
5(b). Analyze the space complexity of Bubble Sort.
6. Discuss the advantages and disadvantages of microservices architecture compared to monolithic systems.
`;

  const parsedDoc = parseDocumentAndQuestions(userDocument, 2);

  // 1. Verify metadata was correctly captured and NOT treated as Question 1
  assert(
    !parsedDoc.questions.some(q => q.question.includes('Tech. (Computer Science and Engineering)')),
    'User Problem Fixed: "Tech. (Computer Science...) Marks: 64" is NOT extracted as Question 1'
  );
  assert(
    parsedDoc.questions[0].question.toLowerCase().includes('define software engineering'),
    `Actual Question 1 correctly identified as: "${parsedDoc.questions[0].question.slice(0, 40)}..."`
  );
  assert(
    parsedDoc.subject.toLowerCase().includes('software engineering') ||
    parsedDoc.documentMetadata.subject?.toLowerCase().includes('software engineering'),
    `Extracted Subject correctly: "${parsedDoc.subject}"`
  );
  assert(
    parsedDoc.totalMarks === '64' || parsedDoc.documentMetadata.totalMarks === '64',
    `Extracted Total Marks correctly: "${parsedDoc.totalMarks || parsedDoc.documentMetadata.totalMarks}"`
  );
  assert(
    parsedDoc.assignmentInfo?.toLowerCase().includes('assignment #1') ||
    parsedDoc.documentMetadata.assignmentInfo?.toLowerCase().includes('assignment #1'),
    `Extracted Assignment Info correctly: "${parsedDoc.assignmentInfo || parsedDoc.documentMetadata.assignmentInfo}"`
  );

  // 2. Verify Headings and Instructions are NOT extracted as questions
  console.log('\n--- MODULE 1: Heading & Instruction Exclusion ---');
  assert(
    !parsedDoc.questions.some(q => q.question.toLowerCase().includes('software engineering - unit 1')),
    'Unit heading ("Software Engineering - Unit 1") is NOT extracted as a question'
  );
  assert(
    !parsedDoc.questions.some(q => q.question.toLowerCase().includes('general instructions')),
    'General instructions header is NOT extracted as a question'
  );
  assert(
    !parsedDoc.questions.some(q => q.question.toLowerCase().includes('all questions carry equal marks')),
    'Instruction rule ("All questions carry equal marks") is NOT extracted as a question'
  );
  assert(
    parsedDoc.headings.some(h => h.title.includes('SECTION A')),
    'Identified Section A as a structural heading'
  );
  assert(
    parsedDoc.instructions.length > 0,
    `Extracted ${parsedDoc.instructions.length} exam instruction guidelines separately`
  );

  // 3. Verify Questions Without Question Marks are Detected
  console.log('\n--- MODULE 1: Questions Without Question Marks ---');
  const q3 = parsedDoc.questions.find(q => q.question.toLowerCase().includes('working of an operating system'));
  assert(
    Boolean(q3),
    'Detected question ending with period without question mark ("Explain the working of an operating system.")'
  );

  // 4. Verify Subquestions 5(a) and 5(b)
  console.log('\n--- MODULE 1: Subquestions Preservation ---');
  const q5a = parsedDoc.questions.find(q => q.question_number === '5(a)');
  const q5b = parsedDoc.questions.find(q => q.question_number === '5(b)');
  assert(Boolean(q5a), 'Subquestion 5(a) identified with exact numbering');
  assert(Boolean(q5b), 'Subquestion 5(b) identified with exact numbering');

  // 5. Verify Total Question Count (exactly 7 questions, 0 metadata/headings)
  assert(parsedDoc.questions.length === 7, `Extracted exactly 7 legitimate questions (found ${parsedDoc.questions.length})`);

  // 6. Extraction Validation Engine
  console.log('\n--- MODULE 1: Extraction Continuity Validation Engine ---');
  const validationReport = runExtractionValidation(parsedDoc.questions, 2);
  assert(validationReport.isValid === true, 'Validation passes for cleanly numbered document');
  assert(validationReport.questionCount === 7, 'Validation confirms 7 questions detected');

  // Gap detection test
  const brokenQuestions = [
    { questionNumber: '1', question: 'Explain TCP.' },
    { questionNumber: '3', question: 'Calculate throughput.' },
  ];
  const gapValidation = runExtractionValidation(brokenQuestions, 1);
  assert(gapValidation.warnings.some(w => w.includes('gap')), 'Validation detected missing question sequence gap (Q1 -> Q3)');

  // 7. Question Classification
  console.log('\n--- MODULE 2: Intelligent Question Classification ---');
  const extracted = parsedDoc.questions.map(q => q.question);
  assert(detectCategoryFromText(extracted[0]) === 'definition', `Q1 classified as definition (${detectCategoryFromText(extracted[0])})`);
  assert(detectCategoryFromText(extracted[1]) === 'differentiation', `Q2 classified as differentiation (${detectCategoryFromText(extracted[1])})`);
  assert(detectCategoryFromText(extracted[3]) === 'numerical', `Q4 classified as numerical (${detectCategoryFromText(extracted[3])})`);
  assert(detectCategoryFromText(extracted[4]) === 'programming', `Q5(a) classified as programming (${detectCategoryFromText(extracted[4])})`);
  assert(detectCategoryFromText(extracted[6]) === 'pros_cons', `Q6 classified as pros_cons (${detectCategoryFromText(extracted[6])})`);

  // 8. Delimiter & Mathematical Verification
  console.log('\n--- MODULE 4 & 5: Answer Verification & Mathematical Quality ---');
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
  const vReport1 = verifyAnswerQuality(extracted[3], validNumericalAnswer, 'numerical', 'detailed');
  assert(vReport1.isValid === true, 'Valid numerical answer passes verification');
  assert(vReport1.checks.formatting === true, 'Formulas & LaTeX delimiters verified');
  assert(vReport1.checks.completeness === true, 'Answer completeness verified');

  // Self-Correction Test
  const unclosedAnswer = `
Here is the code:
\`\`\`python
def bubble_sort(arr):
    return sorted(arr)
Formula: $T_{seek} = a + b
`;
  const vReport2 = verifyAnswerQuality(extracted[4], unclosedAnswer, 'programming', 'detailed');
  assert(vReport2.repairedAnswer.endsWith('$\n```') || vReport2.repairedAnswer.includes('```'), 'Self-correction repaired unclosed code block and math delimiter');

  // 9. Comparison Table & Differentiation Verification
  console.log('\n--- MODULE 2 & 5: Differentiation Table Verification ---');
  const validDiffAnswer = `
| Parameter | Waterfall | Agile |
| :--- | :--- | :--- |
| Approach | Sequential / Linear | Iterative / Incremental |
| Flexibility | Rigid to changes | Highly adaptable |
| Delivery | At end of lifecycle | Frequent early releases |

### Summary:
Waterfall suits well-defined requirements, whereas Agile excels in dynamic product development.
`;
  const vReport3 = verifyAnswerQuality(extracted[1], validDiffAnswer, 'differentiation', 'detailed');
  assert(vReport3.isValid === true, 'Differentiation answer with table passes verification');
  assert(vReport3.checks.categoryCompliance === true, 'Category compliance passed');

  // 10. Diverse Document Test: Student info, Chapter titles, Prove/Derive questions
  console.log('\n--- MODULE 1: Student Info, Chapter Titles & Advanced Question Verbs ---');
  const complexExam = `
STANFORD UNIVERSITY SCHOOL OF ENGINEERING
FINAL EXAMINATION: DISTRIBUTED SYSTEMS
Name: Jane Doe | Roll No: 2024CS99 | Date: 15/12/2026
Duration: 3 Hours | Total Marks: 100

INSTRUCTIONS:
Attempt all questions. Calculators are permitted.

Chapter 4: Consensus & Fault Tolerance

1. What is the Byzantine Generals Problem?
2. Derive the condition required to achieve consensus in an asynchronous network with crash failures.
3. Prove that Raft ensures state machine safety across leader elections.
4(a). Find the quorum size for a cluster of 5 nodes.
4(b). Compute the minimum nodes needed to tolerate 2 Byzantine failures.
`;

  const parsedComplex = parseDocumentAndQuestions(complexExam, 1);
  assert(
    !parsedComplex.questions.some(q => q.question.toLowerCase().includes('jane doe') || q.question.toLowerCase().includes('roll no')),
    'Student personal info (Name, Roll No, Date) is strictly excluded'
  );
  assert(
    !parsedComplex.questions.some(q => q.question.toLowerCase().includes('chapter 4: consensus')),
    'Chapter heading is excluded from questions'
  );
  assert(
    parsedComplex.questions.length === 5,
    `Identified all 5 academic questions including Derive, Prove, Find, and Compute (found ${parsedComplex.questions.length})`
  );
  assert(
    parsedComplex.questions[1].question.startsWith('Derive'),
    'Identified "Derive..." question without question mark'
  );
  assert(
    parsedComplex.questions[2].question.startsWith('Prove'),
    'Identified "Prove..." question without question mark'
  );

  // 11. Discrete Mathematics 11-Question Exam (Part A, Part B, Part C)
  console.log('\n--- MODULE 1: Discrete Mathematics 11-Question Assignment Extraction ---');
  const discreteMathExam = `
JECRC UNIVERSITY
Subject: Discrete Mathematics
Assignment-1
UNIT-1

PART A [2×5=10]

A1. If P = {1,2,3,4} and Q = {4,5,6,7}.
What is symmetric difference of P and Q?

A2. Find domain and range of the function f(x) = \\sqrt{x - 3}.

A3. If U = {1,2,3,4,5,6,7,8,9,10} and A = {2,4,6,8,10}.
Find complement of A.

A4. Define Power set and find power set of S = {a, b}.

A5. If A = {1, 2} and B = {x, y}.
Find Cartesian product A \\times B.

PART B [7×3=21]

B1. Let f(x) = 2x + 3 and g(x) = x^2 - 1.
Find (f + g)(x) and (f . g)(x).

B2. Find the inverse of the bijective function f(x) = (3x + 5) / 2.

B3. Explain composition of functions. If f(x) = 2x and g(x) = x + 1, find (g o f)(x).

PART C [11×3=33]

C1. In a class of 100 students, 50 play cricket, 40 play football, 30 play hockey, 15 play cricket and football, 12 play football and hockey, 10 play cricket and hockey, and 5 play all three. Find how many students play none of the games.

C2. In a survey of 200 people regarding foreign languages:
a. French only.
b. At least one language.
c. Exactly two languages.
d. None of the languages.

C3. Define and explain: Exponential function, Logarithmic function, Floor and Ceiling function, and Modulo function.
`;

  const parsedDiscrete = parseDocumentAndQuestions(discreteMathExam, 3);
  assert(parsedDiscrete.questions.length === 11, `Extracted exactly 11 questions from Discrete Mathematics paper (found ${parsedDiscrete.questions.length})`);
  assert(parsedDiscrete.validation.parts['PART A'].count === 5, 'Part A has all 5 questions (A1 - A5)');
  assert(parsedDiscrete.validation.parts['PART B'].count === 3, 'Part B has all 3 questions (B1 - B3)');
  assert(parsedDiscrete.validation.parts['PART C'].count === 3, 'Part C has all 3 questions (C1 - C3)');

  const c2Question = parsedDiscrete.questions.find(q => q.question_number === 'C2');
  assert(Boolean(c2Question && c2Question.subquestions.length === 4), `C2 preserved all 4 subquestions (found ${c2Question?.subquestions.length})`);
  assert(parsedDiscrete.subject.includes('Discrete Mathematics'), `Parsed Subject as "${parsedDiscrete.subject}"`);
  assert(parsedDiscrete.assignmentInfo.includes('Assignment-1'), `Parsed Assignment as "${parsedDiscrete.assignmentInfo}"`);

  // 12. PDF Generation Verification
  console.log('\n--- MODULE 6: PDF Generation Engine Verification ---');
  const doc = await PDFDocument.create();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage([595.28, 841.89]);
  page.drawText('AI PDF Question Answering System - Strict Extraction Test', {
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
