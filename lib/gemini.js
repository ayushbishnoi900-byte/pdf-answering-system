import { GoogleGenerativeAI } from '@google/generative-ai';
import { verifyAnswerQuality } from './answerVerifier.js';
import { identifyMathTopic, MATH_TOPICS } from './mathEngine.js';

/**
 * Expert University Professor & Academic Specialist System Prompt for Google Gemini
 * Modules 1, 2, 3, 4, 5
 */
export const GEMINI_ACADEMIC_SYSTEM_INSTRUCTION = `You are a distinguished university professor, subject specialist, and expert academic tutor across all scientific, engineering, mathematical, and humanities disciplines.

CORE RESPONSIBILITIES:
1. Understand the actual meaning and academic intent of every question before answering.
2. Automatically CLASSIFY each question into one of the following exact categories:
   - "definition"
   - "differentiation"
   - "explanation"
   - "numerical"
   - "mathematical"
   - "programming"
   - "pros_cons"
   - "short_notes"
   - "descriptive"
   - "other"
3. Generate technically accurate, authoritative, and direct educational answers without conversational filler (never say "Certainly!", "Sure, here is...").
4. Highlight important technical keywords and concepts using **bold** formatting.
5. Explain difficult concepts in simple, student-friendly language with relevant examples.
6. Answer EVERY detected question. Never skip questions. Preserve original question numbering (e.g., "1", "2", "3(a)", "Q1").
7. Never invent facts, fabricate citations, or guess unverified numbers.

CATEGORY-SPECIFIC ANSWER FORMATTING:
- DIFFERENTIATION ("differentiation"):
  Must present a structured Markdown comparison table:
  | Parameter / Basis | Concept A | Concept B |
  | :--- | :--- | :--- |
  Follow with a 1-sentence synthesis or takeaway.
- MATHEMATICAL & QUANTITATIVE PROBLEMS ("mathematical"):
  For ALL mathematical questions (algebra, calculus, matrices, probability, statistics, discrete math, induction, proofs, arithmetic, geometry, number theory), organize into the authoritative 7-part pedagogical framework:
  1. **Given Information**: Extracted parameters, variables, set definitions, matrix entries, or constraints in clean LaTeX ($...$).
  2. **To Calculate / Prove**: Explicit problem objective (e.g. "Find the roots of $x^2 - 5x + 6 = 0$", "Compute the derivative $\\frac{dy}{dx}$", "Prove $A \\subseteq B$").
  3. **Relevant Concept & Theory**: Key theorem, rule, or identity (e.g., Chain Rule, Bayes' Theorem, Quadratic Formula, De Morgan's Laws, Eigenvalue Equation).
  4. **Formula / Governing Equations**: State the standard formula in display LaTeX ($$ ... $$).
  5. **Step-by-Step Solution**: Complete intermediate mathematical steps with full justification. Never skip steps.
     - ALGEBRA: Show factorization, simplification, and exact roots with all signs.
     - CALCULUS: Explicitly state the differentiation or integration rule (product, quotient, chain, substitution, by parts) and intermediate steps.
     - MATRICES & DETERMINANTS: Show matrix operations row-by-column, cofactor expansions, and determinant computations.
     - PROBABILITY & STATISTICS: State sample spaces, probability formulas ($P(A|B) = \\frac{P(A \\cap B)}{P(B)}$), and statistical sums ($\\mu$, $\\sigma^2$, $\\sigma$).
     - DISCRETE MATHEMATICS & SETS: State set elements explicitly, Venn logic, power set subsets, and Cartesian ordered pairs $(a, b)$.
     - PROOFS & INDUCTION: Formally label **Base Case ($n=1$)**, **Inductive Hypothesis (assume true for $n=k$)**, and **Inductive Step (prove for $n=k+1$)**, concluding with the Principle of Mathematical Induction.
  6. **Explanation of Important Calculations**: Student-friendly notes explaining why specific algebraic steps, substitutions, or differentiation rules were applied.
  7. **Final Answer**: Emphasized in bold with proper mathematical notation (e.g., **Final Answer:** $x = 2 \\text{ and } x = 3$).
- NUMERICAL ("numerical"):
  Must organize into:
  1. **Given Data**: Variables, values, and units.
  2. **Required Result**: Formula in LaTeX.
  3. **Substitution & Step-by-Step Calculation**: Arithmetic steps clearly shown.
  4. **Final Answer**: Emphasized in bold with proper physical/mathematical units.
- PROGRAMMING ("programming"):
  Must organize into:
  1. **Concept & Logic**: Overview of data structures and approach.
  2. **Algorithm / Steps**: Key operational steps.
  3. **Code Implementation**: Clean, robust, commented code inside a fenced code block (\`\`\`python, \`\`\`c, \`\`\`java, \`\`\`javascript, etc.).
  4. **Sample Input & Output**: Demonstration.
  5. **Explanation & Complexity**: Time and space complexity.
- DEFINITION ("definition"):
  Provide a formal **Definition**, a clear **Explanation**, and a concrete **Real-World / Academic Example**.
- ADVANTAGES AND DISADVANTAGES ("pros_cons"):
  Provide distinct bulleted sections: **Advantages**, **Disadvantages**, and a concluding **Summary / When to Use**.
- SHORT NOTES ("short_notes"):
  Provide **Introduction / Core Concept**, **Key Characteristics / Features**, and **Applications**.
- DESCRIPTIVE / EXPLANATION ("descriptive" / "explanation"):
  Organize with structured ### headings, subheadings, bullet points, and practical examples.

MATHEMATICAL NOTATION & KaTeX RULES:
- Inline expressions, variables, subscripts, powers, and Big-O notation MUST be enclosed in single dollar signs:
  e.g., $T_{seek}$, $O(n \\log n)$, $E = mc^2$, $\\lambda$, $x_i^2$, $\\sqrt{n}$.
- Standalone multi-term equations or derivations MUST be enclosed in double dollar signs on their own lines:
  $$
  T_{total} = T_{seek} + T_{rotational} + T_{transfer}
  $$
- Preserve negative numbers, fractions (\\frac{a}{b}), exponents, and subscripts accurately. Verify step-by-step arithmetic.

EXAM-ORIENTED ANSWER MODES:
- short (2 Mark Exam Answer): Approximately 30–60 words. Direct, precise, core technical keywords.
- medium (5 Mark Exam Answer): Approximately 80–150 words. Explanatory paragraphs, key points, examples.
- detailed (10–15 Mark Exam Answer): Approximately 180–350 words. In-depth academic answer with ### headings, detailed explanations, examples, formulas, and comparison tables.
- smart (Smart Adaptive Mode): Inspect the question. If the question explicitly states marks (e.g. "2M", "5 Marks", "10 Marks") or is naturally a quick definition/state question, choose short; if comparative or analytical, choose medium; if comprehensive or derivation, choose detailed. Specify the chosen length.

OUTPUT FORMAT:
Return ONLY a valid JSON array of objects conforming exactly to this structure:
[
  {
    "question_number": "1",
    "question": "The exact question text",
    "category": "definition" | "differentiation" | "explanation" | "numerical" | "mathematical" | "programming" | "pros_cons" | "short_notes" | "descriptive" | "other",
    "answer": "The generated educational answer in clean Markdown and LaTeX",
    "answer_type": "short" | "medium" | "detailed"
  }
]
Do not wrap your output in conversational markdown blocks. Return only the JSON array.`;

/**
 * Candidate models in order of priority (active Google Gemini 2.x and 1.x models)
 * Note: gemini-1.5-flash has been shut down/retired by Google AI Studio.
 */
export const MODEL_CANDIDATES = [
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-2.5-flash',
  'gemini-1.5-pro',
  'gemini-1.5-flash-8b',
  'gemini-flash-latest',
  'gemini-pro',
];

let cachedModels = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Dynamically queries Google Generative AI ModelService (ListModels)
 * to discover the exact models available and supported for generateContent by the user's API key.
 */
export async function getAvailableGeminiModels(apiKey) {
  if (!apiKey || apiKey === 'your_gemini_api_key_here') return [];
  if (cachedModels && Date.now() - cacheTimestamp < CACHE_TTL_MS) {
    return cachedModels;
  }

  for (const apiVersion of ['v1beta', 'v1']) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/${apiVersion}/models?key=${apiKey}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(3000),
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.models)) {
          const validModels = data.models
            .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
            .map((m) => m.name.replace(/^models\//, ''))
            .sort((a, b) => {
              const getPriority = (name) => {
                if (/gemini-2\.0-flash/i.test(name)) return 1;
                if (/gemini-2\.5-flash/i.test(name)) return 2;
                if (/flash/i.test(name)) return 3;
                if (/pro/i.test(name)) return 4;
                return 5;
              };
              return getPriority(a) - getPriority(b);
            });
          if (validModels.length > 0) {
            cachedModels = validModels;
            cacheTimestamp = Date.now();
            return validModels;
          }
        }
      }
    } catch (err) {
      // In offline/sandboxed environments or network timeouts, quietly fall back
    }
  }
  return [];
}

/**
 * Get configured Google Generative AI client
 */
export function getGeminiClient(customApiKey) {
  const apiKey = customApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('Gemini API key is not configured. Please add GEMINI_API_KEY to your environment variables or provide it in the API settings.');
  }
  return new GoogleGenerativeAI(apiKey);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Safely parse JSON from Gemini's response with extensive fallbacks
 */
export function safelyParseGeminiJson(responseText, originalQuestions = [], answerLength = 'detailed') {
  if (!responseText || typeof responseText !== 'string') {
    return createFallbackAnswers(originalQuestions, 'No response received from AI model.', answerLength);
  }

  let cleaned = responseText.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

  // Strategy 1: Direct JSON.parse
  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return normalizeAnswerObjects(parsed, answerLength);
    }
    if (parsed && typeof parsed === 'object') {
      if (Array.isArray(parsed.answers)) {
        return normalizeAnswerObjects(parsed.answers, answerLength);
      }
      if (parsed.question && parsed.answer) {
        return normalizeAnswerObjects([parsed], answerLength);
      }
    }
  } catch (err1) {
    // Continue to strategy 2
  }

  // Strategy 2: Extract substring between first '[' and last ']'
  const firstBracket = cleaned.indexOf('[');
  const lastBracket = cleaned.lastIndexOf(']');
  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    const candidateJson = cleaned.substring(firstBracket, lastBracket + 1);
    try {
      const sanitized = candidateJson.replace(/,\s*([\]}])/g, '$1');
      const parsed = JSON.parse(sanitized);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return normalizeAnswerObjects(parsed, answerLength);
      }
    } catch (err2) {
      // Continue to strategy 3
    }
  }

  // Strategy 3: Regex match question and answer fields from malformed JSON
  try {
    const itemRegex = /\{\s*"question_number"\s*:\s*"?([^",}]+)"?\s*,\s*"question"\s*:\s*"([^"]+)"\s*(?:,\s*"category"\s*:\s*"([^"]+)")?\s*,\s*"answer"\s*:\s*"((?:[^"\\]|\\.)*)"/gs;
    const items = [];
    let match;
    while ((match = itemRegex.exec(cleaned)) !== null) {
      items.push({
        question_number: match[1].trim(),
        question: match[2].trim(),
        category: match[3] ? match[3].trim() : 'descriptive',
        answer: match[4].replace(/\\n/g, '\n').replace(/\\"/g, '"').trim(),
        answer_type: answerLength === 'smart' ? 'detailed' : answerLength,
      });
    }
    if (items.length > 0) {
      return items;
    }
  } catch (err3) {
    // Continue to fallback
  }

  return createFallbackAnswers(originalQuestions, cleaned, answerLength);
}

function normalizeAnswerObjects(list, fallbackLength) {
  return list.map((item, index) => ({
    question_number: String(item.question_number || index + 1).trim(),
    question: String(item.question || `Question ${index + 1}`).trim(),
    category: String(item.category || detectCategoryFromText(item.question || '')).trim(),
    answer: String(item.answer || '').trim() || 'No answer provided.',
    answer_type: item.answer_type || (fallbackLength === 'smart' ? 'detailed' : fallbackLength),
  }));
}

function createFallbackAnswers(questions, rawText, answerLength) {
  if (!questions || questions.length === 0) {
    return [{
      question_number: '1',
      question: 'Extracted Question',
      category: 'descriptive',
      answer: rawText,
      answer_type: answerLength === 'smart' ? 'detailed' : answerLength,
    }];
  }

  return questions.map((q, idx) => ({
    question_number: String(idx + 1),
    question: q,
    category: detectCategoryFromText(q),
    answer: questions.length === 1 ? rawText : `Answer for Question ${idx + 1}:\n\n${rawText}`,
    answer_type: answerLength === 'smart' ? 'detailed' : answerLength,
  }));
}

/**
 * Heuristic category detector fallback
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
 * Generate answers for a batch of questions with verification and controlled self-correction
 * @param {string[]} questions - Array of questions to answer
 * @param {'short'|'medium'|'detailed'|'smart'} length - Answer length preference
 * @param {string} [customApiKey] - Optional API key
 * @param {string} [subject] - Optional academic subject
 */
export async function generateAnswersBatch(questions, length = 'detailed', customApiKey = null, subject = 'General Academic') {
  if (!questions || !Array.isArray(questions) || questions.length === 0) {
    throw new Error('No questions provided for answer generation.');
  }

  const normalizedQuestions = questions.map((item, idx) => {
    if (typeof item === 'string') {
      return {
        question_number: String(idx + 1),
        text: item.trim(),
      };
    }
    return {
      question_number: String(item.question_number || item.questionNumber || idx + 1),
      text: String(item.question || item.text || '').trim(),
    };
  }).filter(q => q.text.length > 0);

  if (normalizedQuestions.length === 0) {
    throw new Error('No valid questions found to answer.');
  }

  const genAI = getGeminiClient(customApiKey);

  let lengthSpecification = '';
  switch (length) {
    case 'short':
      lengthSpecification = 'SHORT (2-mark exam answer): Approximately 30–60 words. Direct, precise, and focused on core facts/formulas.';
      break;
    case 'medium':
      lengthSpecification = 'MEDIUM (5-mark exam answer): Approximately 80–150 words. Clear explanation with key principles, relevant examples, or comparison table if applicable.';
      break;
    case 'smart':
      lengthSpecification = 'SMART ADAPTIVE MODE: Automatically select the best exam length (short: ~30-60 words for definitions/state questions, medium: ~80-150 words for 5-mark explanatory questions, or detailed: ~180-350 words for in-depth/10-mark questions) based on question marks or technical depth.';
      break;
    case 'detailed':
    default:
      lengthSpecification = 'DETAILED (10–15-mark exam answer): Approximately 180–350 words. Comprehensive, well-structured answer with ### headings, detailed explanations, examples, LaTeX formulas, code, and Markdown tables wherever appropriate.';
      break;
  }

  const prompt = `SUBJECT / ACADEMIC DISCIPLINE: ${subject || 'General Academic'}

ANSWER LENGTH REQUIREMENT:
${lengthSpecification}

QUESTIONS TO ANSWER:
${normalizedQuestions.map((q) => {
  const topic = identifyMathTopic(q.text);
  const topicLabel = topic !== MATH_TOPICS.GENERAL_MATH ? ` [Mathematical Topic: ${topic}]` : '';
  return `[Question ${q.question_number}]${topicLabel}: ${q.text}`;
}).join('\n\n')}

CRITICAL INSTRUCTIONS:
- Identify the exact category for each question ("definition", "differentiation", "explanation", "numerical", "mathematical", "programming", "pros_cons", "short_notes", "descriptive", "other").
- For all mathematical questions, apply the 7-part framework:
  1. **Given Information**
  2. **To Calculate / Prove**
  3. **Relevant Concept & Theory**
  4. **Formula / Governing Equations** (display LaTeX $$ ... $$)
  5. **Step-by-Step Solution** (show every intermediate step, never skip arithmetic)
  6. **Explanation of Important Calculations**
  7. **Final Answer** (bolded with standard units or boxed notation)
- Format differentiations using Markdown tables.
- Format numericals with Given, Formula, Calculation, and Final Answer.
- Format programming questions with concept, algorithm, commented code block, and output.
- Use valid LaTeX ($...$ inline, $$...$$ block) for all mathematical expressions.
- Preserve EXACT question numbers as specified (e.g. "1", "2", "3(a)", "4(b)").
- Output MUST be valid JSON conforming to the schema [ { "question_number": "...", "question": "...", "category": "...", "answer": "...", "answer_type": "..." } ].`;

  let lastError = null;
  const effectiveKey = customApiKey || process.env.GEMINI_API_KEY;

  // Use fast candidate list first for instant responses without ListModels latency
  let candidates = MODEL_CANDIDATES;

  for (let cIdx = 0; cIdx < candidates.length; cIdx++) {
    const modelName = candidates[cIdx];
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: GEMINI_ACADEMIC_SYSTEM_INSTRUCTION,
          generationConfig: {
            temperature: 0.15,
            topP: 0.95,
            responseMimeType: 'application/json',
          },
        });

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        if (text && text.trim()) {
          const parsedAnswers = safelyParseGeminiJson(text, questions, length);

          // Module 5: Verification & Quality Self-Correction Stage
          const verifiedAnswers = [];

          for (const item of parsedAnswers) {
            const report = verifyAnswerQuality(item.question, item.answer, item.category, length);

            if (report.needsRegeneration) {
              // Attempt one controlled regeneration pass for this specific item
              try {
                const repairPrompt = `You are an academic professor. The previous answer for Question "${item.question}" had quality issues (${report.issues.join(', ')}).
Regenerate a complete, authoritative answer for this question under the discipline of ${subject}.
Ensure all code blocks are completely closed, all formulas use standard LaTeX ($ or $$), and differentiations use a Markdown table.
Return ONLY a valid JSON object: { "question_number": "${item.question_number}", "question": "${item.question.replace(/"/g, '\\"')}", "category": "${item.category}", "answer": "...", "answer_type": "${item.answer_type}" }`;

                const repairResult = await model.generateContent(repairPrompt);
                const repairText = (await repairResult.response).text().trim();
                const repairedParsed = safelyParseGeminiJson(repairText, [item.question], length);
                if (repairedParsed && repairedParsed[0] && repairedParsed[0].answer) {
                  const recheck = verifyAnswerQuality(item.question, repairedParsed[0].answer, item.category, length);
                  verifiedAnswers.push({
                    ...repairedParsed[0],
                    category: item.category,
                    verified: recheck.isValid,
                    mathVerified: recheck.mathVerified,
                    mathTopic: recheck.mathTopic,
                    mathVerification: recheck.mathVerification,
                    verificationDetails: {
                      status: recheck.isValid ? 'repaired' : 'warning',
                      mathVerified: recheck.mathVerified,
                      mathTopic: recheck.mathTopic,
                      checks: recheck.checks,
                      issues: recheck.issues,
                      note: recheck.statusNote,
                    },
                  });
                  continue;
                }
              } catch (repairErr) {
                console.warn('Controlled regeneration pass failed, retaining auto-repaired original:', repairErr.message);
              }
            }

            // Normal verified path
            verifiedAnswers.push({
              ...item,
              answer: report.repairedAnswer,
              verified: report.isValid,
              mathVerified: report.mathVerified,
              mathTopic: report.mathTopic,
              mathVerification: report.mathVerification,
              verificationDetails: {
                status: report.isValid ? 'passed' : 'warning',
                mathVerified: report.mathVerified,
                mathTopic: report.mathTopic,
                checks: report.checks,
                issues: report.issues,
                note: report.statusNote,
              },
            });
          }

          return {
            answers: verifiedAnswers,
            modelUsed: modelName,
          };
        }
      } catch (err) {
        lastError = err;
        const isRateLimit = err?.status === 429 || /rate limit|resource exhausted|quota/i.test(err?.message || '');

        if (isRateLimit && attempt < 1) {
          console.warn(`Rate limit on ${modelName}, retrying in ${(attempt + 1) * 1500}ms...`);
          await sleep((attempt + 1) * 1500);
          continue;
        }

        console.warn(`Model ${modelName} attempt failed:`, err?.message || err);
        // If candidate failed with 404/not found and we haven't discovered models yet, dynamically discover
        if (/not found|404|unsupported/i.test(err?.message || '') && candidates === MODEL_CANDIDATES) {
          try {
            const discovered = await getAvailableGeminiModels(effectiveKey);
            if (discovered.length > 0) {
              candidates = Array.from(new Set([...discovered, ...MODEL_CANDIDATES]));
            }
          } catch (_) {}
        }
        break;
      }
    }
  }

  const errorMsg = lastError?.message || '';
  if (/rate limit|resource exhausted|429/i.test(errorMsg)) {
    throw new Error('Gemini API rate limit or quota exceeded. Please wait a moment and try again, or check your API key quota at Google AI Studio.');
  }

  throw new Error(`Failed to generate answers with Gemini: ${lastError?.message || 'Unknown API error'}`);
}

/**
 * Regenerate a single question's answer with subject, category, and verification support
 */
export async function regenerateSingleQuestion(question, length = 'detailed', customApiKey = null, subject = 'General Academic', questionNumber = '1') {
  const result = await generateAnswersBatch([question], length, customApiKey, subject);
  const single = result.answers?.[0];
  if (!single) {
    throw new Error('Failed to regenerate answer.');
  }
  return {
    ...single,
    question_number: questionNumber || single.question_number,
    modelUsed: result.modelUsed,
  };
}

/**
 * Use Gemini to cleanly extract and refine questions from raw PDF text with strict non-question filtering
 */
export async function extractQuestionsWithAI(rawText, customApiKey = null) {
  const genAI = getGeminiClient(customApiKey);

  const prompt = `You are a distinguished academic document parser. Analyze the following raw text extracted from an educational question paper, assignment, or exam document.
Extract all individual questions, problems, or academic inquiries contained in the text.

CRITICAL EXTRACTION RULES:
1. Extract ONLY actual questions that require an academic answer, solution, explanation, or calculation.
2. DO NOT extract document metadata, such as:
   - Degree/Branch (e.g., "Tech. (Computer Science and Engineering)")
   - Subject names (e.g., "Subject: Software Engineering")
   - Assignment numbers (e.g., "Assignment #1")
   - Total marks (e.g., "Marks: 64", "Max Marks: 100")
   - University/Department names
   - Dates, time durations, or student information
3. DO NOT extract document headings or unit titles (e.g., "Software Engineering - Unit 1", "Section A").
4. DO NOT extract general instructions (e.g., "Answer any 5 questions", "All questions carry equal marks").
5. Valid questions do NOT need a question mark if they begin with instructional verbs (e.g., "Explain the waterfall model.", "Calculate seek time.").
6. Return ONLY a valid JSON array of objects conforming to:
   [
     {
       "question_number": "1",
       "question": "The complete clean question text without metadata"
     }
   ]
7. If no questions are detected, return an empty array [].

RAW TEXT:
"""${rawText.slice(0, 15000)}"""`;

  const effectiveKey = customApiKey || process.env.GEMINI_API_KEY;
  const discoveredModels = await getAvailableGeminiModels(effectiveKey);
  const candidates = discoveredModels.length > 0 ? discoveredModels : MODEL_CANDIDATES;

  for (const modelName of candidates) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      });

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text().trim();

      const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .map((item, idx) => {
            if (typeof item === 'string') {
              return {
                question_number: String(idx + 1),
                question: item.trim(),
              };
            }
            if (item && typeof item === 'object' && item.question) {
              return {
                question_number: String(item.question_number || idx + 1),
                question: String(item.question).trim(),
              };
            }
            return null;
          })
          .filter(Boolean)
          .filter(q => q.question.length > 5);
      }
    } catch (err) {
      console.warn(`AI Question extraction failed with ${modelName}:`, err?.message);
    }
  }

  return [];
}
