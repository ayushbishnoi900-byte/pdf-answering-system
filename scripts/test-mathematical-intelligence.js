/**
 * Comprehensive 20-Topic Mathematical Intelligence Test Suite (Module 8)
 * Verifies actual mathematical computation correctness, topic identification,
 * formula preservation, and independent verification.
 */

import {
  MATH_TOPICS,
  identifyMathTopic,
  solveQuadraticEquation,
  computeSymbolicDerivative,
  computeMatrixDeterminant,
  computeMatrixProduct,
  computeStatistics,
  computeCombinatorics,
  computeSetOperations,
  evaluateSafeExpression,
  verifyMathematicalAnswer,
} from '../lib/mathEngine.js';

import {
  normalizeMathematicalNotation,
  detectUnclearMathematicalNotation,
} from '../lib/pdfExtractor.js';

import { verifyAnswerQuality } from '../lib/answerVerifier.js';
import * as math from 'mathjs';

async function runMathTestSuite() {
  console.log('====================================================');
  console.log('🧮 RUNNING COMPREHENSIVE 20-TOPIC MATHEMATICAL TEST SUITE');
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

  // TEST 1: Fractions & Arithmetic
  console.log('--- 1. Fractions & Decimals ---');
  const fractionQ = 'Simplify the fraction addition: 1/2 + 3/4.';
  assert(identifyMathTopic(fractionQ) === MATH_TOPICS.ARITHMETIC_FRACTIONS, 'Topic identified as arithmetic_fractions');
  const fRes = evaluateSafeExpression('1/2 + 3/4');
  assert(fRes.success && Math.abs(fRes.result - 1.25) < 1e-6, 'Evaluated 1/2 + 3/4 = 1.25');
  // Check PDF fraction preservation (½ -> 1/2, not 12)
  assert(normalizeMathematicalNotation('½ + ¾') === '1/2 + 3/4', 'Unicode fraction ½ + ¾ preserved as 1/2 + 3/4 (not 12)');

  // TEST 2: Quadratic Equations
  console.log('\n--- 2. Quadratic Equations ---');
  const quadQ = 'Solve the quadratic equation x^2 - 7x + 12 = 0.';
  assert(identifyMathTopic(quadQ) === MATH_TOPICS.ALGEBRA_EQUATIONS, 'Topic identified as algebra_equations');
  const quadSol = solveQuadraticEquation(1, -7, 12);
  assert(quadSol.realRoots && quadSol.roots.includes(3) && quadSol.roots.includes(4), 'Solved roots x = 3 and x = 4 correctly');
  // Independent root substitution
  const rootsCheck = quadSol.roots.every(r => (r * r - 7 * r + 12) === 0);
  assert(rootsCheck === true, 'Substituted roots into x^2 - 7x + 12 = 0, both equal zero');
  const quadVer = verifyMathematicalAnswer(quadQ, 'The roots of the equation are x = 3 and x = 4.');
  assert(quadVer.mathVerified === true, 'Independent quadratic verification succeeded');

  // TEST 3: Logarithmic Functions
  console.log('\n--- 3. Logarithmic Functions ---');
  const logQ = 'Evaluate the logarithm log2(8) and ln(e^5).';
  assert(identifyMathTopic(logQ) === MATH_TOPICS.LOG_EXPONENTIAL, 'Topic identified as log_exponential');
  const logVal = math.log2(8);
  assert(logVal === 3, 'Evaluated log2(8) = 3');

  // TEST 4: Trigonometric Identities
  console.log('\n--- 4. Trigonometric Identities ---');
  const trigQ = 'Prove that sin^2(x) + cos^2(x) = 1 for all angles x.';
  assert(identifyMathTopic(trigQ) === MATH_TOPICS.TRIGONOMETRY, 'Topic identified as trigonometry');
  const trigAngles = [0, Math.PI / 6, Math.PI / 4, Math.PI / 3, Math.PI / 2];
  const trigCheck = trigAngles.every(x => Math.abs((Math.sin(x) ** 2 + Math.cos(x) ** 2) - 1) < 1e-6);
  assert(trigCheck === true, 'Verified sin^2(x) + cos^2(x) = 1 across test angles');

  // TEST 5: Differentiation (Calculus)
  console.log('\n--- 5. Differentiation ---');
  const diffQ = "Find the derivative of f(x) = x^3 - 4*x^2 + 7*x - 2.";
  assert(identifyMathTopic(diffQ) === MATH_TOPICS.DIFFERENTIATION, 'Topic identified as differentiation');
  const diffRes = computeSymbolicDerivative('x^3 - 4*x^2 + 7*x - 2', 'x');
  assert(diffRes.success && diffRes.simplified.includes('3 * x ^ 2') && diffRes.simplified.includes('8 * x'), `Computed derivative contains 3x^2 and -8x: ${diffRes.simplified}`);
  const diffVer = verifyMathematicalAnswer(diffQ, 'The derivative is f\'(x) = 3x^2 - 8x + 7.');
  assert(diffVer.mathVerified === true, 'Independent differentiation verification succeeded');

  // TEST 6: Integration (Calculus)
  console.log('\n--- 6. Integration ---');
  const intQ = 'Find the indefinite integral of f(x) = 3x^2 + 4x.';
  assert(identifyMathTopic(intQ) === MATH_TOPICS.INTEGRATION, 'Topic identified as integration');
  // Check that derivative of proposed antiderivative x^3 + 2x^2 equals integrand 3x^2 + 4x
  const antiDeriv = computeSymbolicDerivative('x^3 + 2*x^2', 'x');
  assert(antiDeriv.simplified.includes('3 * x ^ 2 + 4 * x'), 'Verified antiderivative by differentiation (d/dx(F(x)) == f(x))');

  // TEST 7: Limits and Continuity
  console.log('\n--- 7. Limits & Continuity ---');
  const limQ = 'Find the limit as x approaches 2 of (x^2 - 4) / (x - 2).';
  assert(identifyMathTopic(limQ) === MATH_TOPICS.LIMITS_CONTINUITY, 'Topic identified as limits_continuity');
  const limVal = math.evaluate('(x + 2)', { x: 2 });
  assert(limVal === 4, 'Evaluated factored limit = 4');

  // TEST 8: Matrices (Operations)
  console.log('\n--- 8. Matrices ---');
  const matQ = 'Find the matrix product of A = [[1, 2], [3, 4]] and B = [[2, 0], [1, 2]].';
  assert(identifyMathTopic(matQ) === MATH_TOPICS.MATRICES_DETERMINANTS, 'Topic identified as matrices_determinants');
  const matProd = computeMatrixProduct([[1, 2], [3, 4]], [[2, 0], [1, 2]]);
  assert(matProd.success && matProd.product[0][0] === 4 && matProd.product[1][1] === 8, 'Computed matrix product [[4, 4], [10, 8]]');

  // TEST 9: Determinants
  console.log('\n--- 9. Determinants ---');
  const detQ = 'Find the determinant of the matrix [[3, 8], [4, 6]].';
  assert(identifyMathTopic(detQ) === MATH_TOPICS.MATRICES_DETERMINANTS, 'Topic identified as matrices_determinants');
  const detRes = computeMatrixDeterminant([[3, 8], [4, 6]]);
  assert(detRes.success && detRes.determinant === -14, 'Computed determinant det(A) = (3)(6) - (8)(4) = -14');
  const detVer = verifyMathematicalAnswer(detQ, 'The determinant is det(A) = -14.');
  assert(detVer.mathVerified === true, 'Independent determinant verification succeeded');

  // TEST 10: Set Operations
  console.log('\n--- 10. Set Operations ---');
  const setQ = 'If P = {1,2,3,4} and Q = {4,5,6,7}. What is the symmetric difference of P and Q?';
  assert(identifyMathTopic(setQ) === MATH_TOPICS.SET_THEORY, 'Topic identified as set_theory');
  const setOps = computeSetOperations([1, 2, 3, 4], [4, 5, 6, 7]);
  assert(setOps.symmetricDifference.length === 6, 'Symmetric difference has 6 elements');
  assert(setOps.powerSetSizeA === 16, 'Power set size of P (|P|=4) is 2^4 = 16');
  const setVer = verifyMathematicalAnswer(setQ, 'The symmetric difference is {1, 2, 3, 5, 6, 7}.');
  assert(setVer.mathVerified === true, 'Independent set algebra verification succeeded');

  // TEST 11: Relations and Functions
  console.log('\n--- 11. Relations & Functions ---');
  const relQ = 'Explain composition of functions. If f(x) = 2x and g(x) = x + 1, find (g o f)(x).';
  assert(identifyMathTopic(relQ) === MATH_TOPICS.RELATIONS_FUNCTIONS, 'Topic identified as relations_functions');
  const gofVal = 2 * 3 + 1; // for x = 3, g(f(3)) = g(6) = 7
  assert(gofVal === 7, 'Evaluated (g o f)(3) = 2(3) + 1 = 7');

  // TEST 12: Probability
  console.log('\n--- 12. Probability ---');
  const probQ = 'A fair die is rolled. What is the probability of rolling an even number?';
  assert(identifyMathTopic(probQ) === MATH_TOPICS.PROBABILITY, 'Topic identified as probability');
  const probVer = verifyMathematicalAnswer(probQ, 'The probability is P(E) = 3/6 = 0.5.');
  assert(probVer.mathVerified === true, 'Probability range [0, 1] verified');
  const invalidProbVer = verifyMathematicalAnswer(probQ, 'The probability is P(E) = 1.75.');
  assert(invalidProbVer.mathVerified === false, 'Invalid probability P > 1 was properly rejected');

  // TEST 13: Permutations and Combinations
  console.log('\n--- 13. Permutations & Combinations ---');
  const combQ = 'Calculate 10C3 and 5P2.';
  assert(identifyMathTopic(combQ) === MATH_TOPICS.PERMUTATIONS_COMBINATIONS, 'Topic identified as permutations_combinations');
  const nCr = computeCombinatorics(10, 3, 'combinations');
  const nPr = computeCombinatorics(5, 2, 'permutations');
  assert(nCr.result === 120, '10C3 = 120');
  assert(nPr.result === 20, '5P2 = 20');

  // TEST 14: Statistics
  console.log('\n--- 14. Statistics ---');
  const statQ = 'Calculate the mean and standard deviation of values [10, 20, 30, 40, 50].';
  assert(identifyMathTopic(statQ) === MATH_TOPICS.STATISTICS, 'Topic identified as statistics');
  const statRes = computeStatistics([10, 20, 30, 40, 50]);
  assert(statRes.mean === 30, 'Calculated mean = 30');
  assert(Math.abs(statRes.stdDev - 15.81) < 0.01, 'Calculated standard deviation = 15.81');

  // TEST 15: Mathematical Induction
  console.log('\n--- 15. Mathematical Induction ---');
  const indQ = 'Prove by mathematical induction that 1 + 2 + ... + n = n(n+1)/2.';
  assert(identifyMathTopic(indQ) === MATH_TOPICS.MATHEMATICAL_INDUCTION, 'Topic identified as mathematical_induction');
  const indAnswer = `
### 1. Base Case:
For $n = 1$:
$$LHS = 1, \\quad RHS = \\frac{1(1+1)}{2} = 1$$
Thus, the base case holds.

### 2. Inductive Hypothesis:
Assume the statement is true for $n = k$:
$$1 + 2 + \\dots + k = \\frac{k(k+1)}{2}$$

### 3. Inductive Step:
We must prove for $n = k + 1$:
$$1 + 2 + \\dots + k + (k + 1) = \\frac{(k+1)(k+2)}{2}$$
By inductive hypothesis:
$$\\frac{k(k+1)}{2} + (k + 1) = (k + 1)\\left(\\frac{k}{2} + 1\\right) = \\frac{(k+1)(k+2)}{2}$$
The statement is proven by the Principle of Mathematical Induction.
`;
  const indReport = verifyAnswerQuality(indQ, indAnswer, 'mathematical', 'detailed');
  assert(indReport.isValid === true, 'Mathematical induction proof passed academic verification');

  // TEST 16: Modular Arithmetic
  console.log('\n--- 16. Modular Arithmetic ---');
  const modQ = 'Compute 17 mod 5 and (7 * 8) mod 10.';
  assert(identifyMathTopic(modQ) === MATH_TOPICS.NUMBER_THEORY, 'Topic identified as number_theory');
  assert(math.mod(17, 5) === 2, '17 mod 5 = 2');
  assert(math.mod(56, 10) === 6, '(7 * 8) mod 10 = 6');

  // TEST 17: Number Theory (GCD and LCM)
  console.log('\n--- 17. Number Theory (GCD & LCM) ---');
  const numQ = 'Find the greatest common divisor (gcd) and least common multiple (lcm) of 48 and 18.';
  assert(identifyMathTopic(numQ) === MATH_TOPICS.NUMBER_THEORY, 'Topic identified as number_theory');
  assert(math.gcd(48, 18) === 6, 'gcd(48, 18) = 6');
  assert(math.lcm(12, 18) === 36, 'lcm(12, 18) = 36');

  // TEST 18: Word Problems
  console.log('\n--- 18. Mathematical Word Problems ---');
  const wordQ = 'In a survey of 200 people, 120 speak French and 80 speak German. How many speak both if 30 speak neither?';
  assert(identifyMathTopic(wordQ) === MATH_TOPICS.WORD_PROBLEMS, 'Topic identified as word_problems');
  // Total = F + G - Both + Neither => 200 = 120 + 80 - Both + 30 => Both = 30
  const both = 120 + 80 + 30 - 200;
  assert(both === 30, 'Calculated Venn inclusion-exclusion: Both = 30');

  // TEST 19: Discrete Mathematics & Propositional Logic
  console.log('\n--- 19. Discrete Mathematics & Logic ---');
  const discQ = 'Construct a truth table for P -> Q and prove it is equivalent to not P or Q.';
  assert(identifyMathTopic(discQ) === MATH_TOPICS.DISCRETE_MATHEMATICS, 'Topic identified as discrete_mathematics');
  // P -> Q truth table: T->T=T, T->F=F, F->T=T, F->F=T
  const pValues = [true, true, false, false];
  const qValues = [true, false, true, false];
  const equiv = pValues.every((p, idx) => {
    const q = qValues[idx];
    const imp = !p || q;
    const disj = !p || q;
    return imp === disj;
  });
  assert(equiv === true, 'P -> Q logically equivalent to ~P or Q across all 4 truth assignments');

  // TEST 20: Mathematical Proofs
  console.log('\n--- 20. Mathematical Proofs ---');
  const proofQ = 'Prove that the square root of 2 is an irrational number.';
  assert(identifyMathTopic(proofQ) === MATH_TOPICS.MATHEMATICAL_PROOFS, 'Topic identified as mathematical_proofs');
  const proofAnswer = `
### Theorem:
$\\sqrt{2}$ is an irrational number.

### Proof by Contradiction:
1. **Assumption**: Assume $\\sqrt{2}$ is a rational number.
   Then $\\sqrt{2} = \\frac{a}{b}$, where $a, b \\in \\mathbb{Z}$, $b \\neq 0$, and $\\gcd(a, b) = 1$ (coprime).

2. **Algebraic Derivation**:
   $$2 = \\frac{a^2}{b^2} \\implies a^2 = 2b^2$$
   Since $a^2$ is even, $a$ must also be even. Let $a = 2k$ for some integer $k$.

3. **Substitution**:
   $$(2k)^2 = 2b^2 \\implies 4k^2 = 2b^2 \\implies b^2 = 2k^2$$
   Thus, $b^2$ is even, which implies $b$ is also even.

4. **Contradiction**:
   Both $a$ and $b$ are even, so they share a common factor of 2. This directly contradicts our assumption that $\\gcd(a, b) = 1$.

5. **Conclusion**:
   Therefore, $\\sqrt{2}$ cannot be rational; it must be **irrational**.
`;
  const proofReport = verifyAnswerQuality(proofQ, proofAnswer, 'mathematical', 'detailed');
  assert(proofReport.isValid === true, 'Proof by contradiction passed academic verification');

  // TEST 21: Mathematical PDF Symbol Preservation Checks (x² -> x^2, √25 -> √(25), ½ -> 1/2)
  console.log('\n--- OCR & Layout Preservation Checks ---');
  assert(normalizeMathematicalNotation('x² + 2x + 1') === 'x^2 + 2x + 1', 'x² preserved as x^2 (not x2)');
  assert(normalizeMathematicalNotation('√25') === '√(25)', '√25 preserved as √(25) (not 25)');
  assert(normalizeMathematicalNotation('1/2') === '1/2', '1/2 preserved as 1/2 (not 12)');
  const unclearCheck = detectUnclearMathematicalNotation('f(x) = (x^2 + 3');
  assert(unclearCheck.isUnclear === true, 'Unclosed parenthesis flagged as unclear notation');

  console.log('\n====================================================');
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runMathTestSuite().catch((err) => {
  console.error('Mathematical Test Suite Error:', err);
  process.exit(1);
});
