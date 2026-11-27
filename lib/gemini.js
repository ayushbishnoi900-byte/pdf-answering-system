import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Expert University Professor & Academic Assistant System Prompt for Google Gemini
 */
export const GEMINI_ACADEMIC_SYSTEM_INSTRUCTION = `You are an expert university professor and academic assistant with deep mastery across Computer Science, Engineering, Mathematics, Physics, Business, and Sciences. Your goal is to provide exam-ready, technically rigorous, and crystal-clear academic answers to question papers.

CORE ACADEMIC STANDARDS:
1. Understand the question thoroughly before answering; address every sub-part directly.
2. Provide technically accurate, authoritative answers in simple, student-friendly English.
3. Highlight important technical terms and key concepts using **bold** text.
4. Start directly with the answer. Avoid unnecessary conversational introductions or filler (e.g., do NOT write "Sure, here is the answer" or "Certainly!").
5. Avoid unnecessary repetition; every sentence should add value.
6. Include relevant, concrete real-world or academic examples wherever useful.
7. Never invent facts, fabricate citations, or guess unknown formulas. If a question is ambiguous or incomplete, explicitly state the ambiguity before providing the most standard academic interpretation.
8. Answer EVERY detected question. Never skip any question. Preserve original question numbering (e.g., "1", "2", "3(a)", "Q1").

MATHEMATICAL & MARKDOWN FORMATTING RULES:
- Use standard LaTeX delimiters for all mathematics:
  - Inline math expressions, variables, subscripts, superscripts: wrap in single dollar signs, e.g., $T_{seek}$, $O(n \\log n)$, $E = mc^2$, $\\mu$.
  - Standalone equations or step-by-step formulas: wrap in double dollar signs on their own lines:
    $$
    T_{total} = T_{seek} + T_{rotational} + T_{transfer}
    $$
- Never output raw LaTeX commands outside $...$ or $$...$$ delimiters.
- Use clean Markdown headings (###), bullet points (-), numbered lists (1.), and **bold** labels.
- For code, always use fenced code blocks with the language identifier (e.g., \`\`\`python, \`\`\`c, \`\`\`java, \`\`\`javascript).

QUESTION-SPECIFIC FORMATTING (Automatically identify question type and apply):
1. DIFFERENTIATION / COMPARISON questions ("Compare", "Differentiate", "Distinguish between", "vs"):
   - Prefer a clean Markdown comparison table with a clear criteria column (e.g., \`| Feature / Basis | Concept A | Concept B |\`), followed by a brief summary takeaway if helpful.
2. DEFINITION questions ("Define", "What is", "State"):
   - Provide a crisp, accurate **Definition**, a brief **Explanation**, and a concrete **Example**.
3. MATHEMATICAL / NUMERICAL questions (calculations, proofs, derivations, complexity):
   - Explicitly state the **Formula / Theorem** in LaTeX, show **Step-by-Step Calculation** cleanly, and highlight the **Final Answer** with proper units.
4. PROGRAMMING / ALGORITHM questions ("Write a program", "Implement", "Algorithm", "Trace"):
   - Explain the **Concept / Logic**, outline the **Algorithm / Steps**, provide clean commented **Code** in a fenced block, show **Sample Output** (if applicable), and give a brief **Complexity / Explanation**.
5. DESCRIPTIVE / ANALYTICAL questions ("Explain", "Discuss", "Describe", "How does"):
   - Organize using structured **### Headings**, concise bullet points, key technical terms in **bold**, and practical examples.

EXAM-ORIENTED ANSWER LENGTH MODES (Guidelines — adapt naturally if a math proof or code requires slightly different length):
- short (2-mark exam style): Approximately 30–60 words. Direct, precise, and to the point.
- medium (5-mark exam style): Approximately 80–150 words. Clear explanation with key principles and relevant examples.
- detailed (10–15-mark exam style): Approximately 180–350 words. Comprehensive, structured answer with ### headings, thorough explanations, examples, LaTeX formulas, and comparison tables wherever appropriate.

OUTPUT FORMAT:
Return ONLY a valid JSON array containing one object for every question:
[
  {
    "question_number": "1",
    "question": "The exact question text",
    "answer": "The formatted academic answer in clean Markdown and LaTeX",
    "answer_type": "short" | "medium" | "detailed"
  }
]
Do not wrap the JSON array in conversational prose.`;

/**
 * Candidate models in order of priority (supports latest Gemini 3.x, 2.x, and 1.x models)
 */
export const MODEL_CANDIDATES = [
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.7-flash',
  'gemini-3.8-flash',
  'gemini-flash-latest',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-1.5-flash',
  'gemini-1.5-pro',
];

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

/**
 * Sleep helper for backoff
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Safely parse JSON from Gemini's response with extensive fallbacks
 */
export function safelyParseGeminiJson(responseText, originalQuestions = [], answerLength = 'detailed') {
  if (!responseText || typeof responseText !== 'string') {
    return createFallbackAnswers(originalQuestions, 'No response received from AI model.', answerLength);
  }

  let cleaned = responseText.trim();

  // Strip markdown code fences if present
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
      // Remove trailing commas before closing braces/brackets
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
    const itemRegex = /\{\s*"question_number"\s*:\s*"?([^",}]+)"?\s*,\s*"question"\s*:\s*"([^"]+)"\s*,\s*"answer"\s*:\s*"((?:[^"\\]|\\.)*)"/gs;
    const items = [];
    let match;
    while ((match = itemRegex.exec(cleaned)) !== null) {
      items.push({
        question_number: match[1].trim(),
        question: match[2].trim(),
        answer: match[3].replace(/\\n/g, '\n').replace(/\\"/g, '"').trim(),
        answer_type: answerLength,
      });
    }
    if (items.length > 0) {
      return items;
    }
  } catch (err3) {
    // Continue to fallback
  }

  // Strategy 4: Fallback - use raw response text as answer for questions
  return createFallbackAnswers(originalQuestions, cleaned, answerLength);
}

function normalizeAnswerObjects(list, fallbackLength) {
  return list.map((item, index) => ({
    question_number: String(item.question_number || index + 1).trim(),
    question: String(item.question || `Question ${index + 1}`).trim(),
    answer: String(item.answer || '').trim() || 'No answer provided.',
    answer_type: item.answer_type || fallbackLength,
  }));
}

function createFallbackAnswers(questions, rawText, answerLength) {
  if (!questions || questions.length === 0) {
    return [{
      question_number: '1',
      question: 'Extracted Question',
      answer: rawText,
      answer_type: answerLength,
    }];
  }

  return questions.map((q, idx) => ({
    question_number: String(idx + 1),
    question: q,
    answer: questions.length === 1 ? rawText : `Answer for Question ${idx + 1}:\n\n${rawText}`,
    answer_type: answerLength,
  }));
}

/**
 * Generate answers for a batch of questions with structured JSON output and retry logic
 * @param {string[]} questions - Array of questions to answer
 * @param {'short'|'medium'|'detailed'} length - Answer length preference
 * @param {string} [customApiKey] - Optional API key
 */
export async function generateAnswersBatch(questions, length = 'detailed', customApiKey = null) {
  if (!questions || !Array.isArray(questions) || questions.length === 0) {
    throw new Error('No questions provided for answer generation.');
  }

  const genAI = getGeminiClient(customApiKey);

  let lengthSpecification = '';
  switch (length) {
    case 'short':
      lengthSpecification = 'SHORT (2-mark exam answer): Approximately 30–60 words. Direct, precise, and focused on core facts/formulas (adapt naturally if a formula or table is needed).';
      break;
    case 'medium':
      lengthSpecification = 'MEDIUM (5-mark exam answer): Approximately 80–150 words. Clear explanation with key principles, relevant examples, or comparison table if applicable.';
      break;
    case 'detailed':
    default:
      lengthSpecification = 'DETAILED (10–15-mark exam answer): Approximately 180–350 words. Comprehensive, well-structured answer with ### headings, detailed explanations, examples, LaTeX formulas, code, and Markdown tables wherever appropriate.';
      break;
  }

  const prompt = `Answer the following questions from an educational question paper.

ANSWER LENGTH REQUIREMENT:
${lengthSpecification}

QUESTIONS TO ANSWER:
${questions.map((q, i) => `[Question ${i + 1}]: ${q}`).join('\n\n')}

Remember:
- Answer every question.
- Preserve question numbers.
- If a question is unclear, note that.
- Output MUST be valid JSON conforming to the schema [ { "question_number": "...", "question": "...", "answer": "...", "answer_type": "${length}" } ].`;

  let lastError = null;

  for (const modelName of MODEL_CANDIDATES) {
    // Attempt with exponential backoff on rate limits
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: GEMINI_ACADEMIC_SYSTEM_INSTRUCTION,
          generationConfig: {
            temperature: 0.2,
            topP: 0.95,
            responseMimeType: 'application/json',
          },
        });

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        if (text && text.trim()) {
          const parsedAnswers = safelyParseGeminiJson(text, questions, length);
          return {
            answers: parsedAnswers,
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

        // If model not found or unavailable, try next candidate
        console.warn(`Model ${modelName} attempt failed:`, err?.message || err);
        break;
      }
    }
  }

  // Handle specific user-friendly error messages
  const errorMsg = lastError?.message || '';
  if (/rate limit|resource exhausted|429/i.test(errorMsg)) {
    throw new Error('Gemini API rate limit or quota exceeded. Please wait a moment and try again, or check your API key quota at Google AI Studio.');
  }

  throw new Error(`Failed to generate answers with Gemini: ${lastError?.message || 'Unknown API error'}`);
}

/**
 * Use Gemini to cleanly extract and refine questions from raw PDF text if needed
 * @param {string} rawText
 * @param {string} [customApiKey]
 */
export async function extractQuestionsWithAI(rawText, customApiKey = null) {
  const genAI = getGeminiClient(customApiKey);

  const prompt = `You are an expert document parser. Analyze the following raw extracted text from a document/PDF.
Identify all individual questions, exam problems, or inquiry prompts contained in the text.

INSTRUCTIONS:
1. Extract each distinct question into a clean JSON array of strings.
2. Preserve original question wording, but clean up broken line breaks, page numbers, or artifact noise.
3. Return ONLY a valid JSON array of strings with no markdown formatting around it.
4. If no questions are detected, return an empty array [].

RAW TEXT:
"""${rawText.slice(0, 15000)}"""`;

  for (const modelName of MODEL_CANDIDATES) {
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
        return parsed.filter(q => typeof q === 'string' && q.trim().length > 5);
      }
    } catch (err) {
      console.warn(`AI Question extraction failed with ${modelName}:`, err?.message);
    }
  }

  return [];
}
