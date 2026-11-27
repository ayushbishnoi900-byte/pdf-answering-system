import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Professional System Prompt for Google Gemini
 */
export const GEMINI_ACADEMIC_SYSTEM_INSTRUCTION = `You are an expert academic assistant capable of understanding question papers and generating educational answers.

CORE INSTRUCTIONS:
1. Read all extracted questions carefully.
2. Identify the actual question boundaries accurately.
3. Preserve the original question numbering wherever possible (e.g., "1", "2", "Q1", "Problem 1", "3(a)").
4. Answer every detected question. Never skip a question.
5. Generate answers strictly based on the selected answer length (answer_type):
   - short: 2 to 3 concise, direct sentences highlighting the core concept or solution. Avoid unnecessary fluff.
   - medium: Exactly one well-written, explanatory paragraph explaining key principles and reasoning.
   - detailed: Comprehensive, in-depth academic answer structured with headings, bullet points, step-by-step logic, and practical examples.
6. Use simple, clear, and understandable language suitable for education.
7. Include relevant real-world or academic examples wherever useful.
8. Use mathematical formulas, equations, or scientific notation when necessary.
9. Structure long answers with markdown headings (###), bold key terms, and bullet points.
10. If a question is ambiguous, incomplete, or unclear, explicitly mention that before providing the most likely academic interpretation.
11. Never invent facts, make up false citations, or pretend uncertain information is verified.

OUTPUT FORMAT:
You MUST return a valid JSON array containing one object for every question, formatted exactly as follows:
[
  {
    "question_number": "1",
    "question": "The exact question text",
    "answer": "The generated educational answer in clean Markdown",
    "answer_type": "short" | "medium" | "detailed"
  }
]
Do not wrap your output in conversational prose. Return only the JSON array.`;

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
      lengthSpecification = 'SHORT: exactly 2 to 3 concise, direct sentences highlighting only the core facts or solution.';
      break;
    case 'medium':
      lengthSpecification = 'MEDIUM: exactly one explanatory paragraph providing a clear, balanced explanation.';
      break;
    case 'detailed':
    default:
      lengthSpecification = 'DETAILED: comprehensive and structured with markdown headings (###), bullet points, step-by-step logic, relevant examples, and mathematical equations if applicable.';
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
