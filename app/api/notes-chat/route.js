import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { MODEL_CANDIDATES, getAvailableGeminiModels } from '@/lib/gemini';
import { cleanDocumentText } from '@/lib/ragEngine';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * SolveSphere Notes-Based RAG Chat API
 * Module 4 & 5: Contextual Academic Answering, Strict Grounding & Source Attribution
 */
export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      question,
      conversationHistory = [],
      retrievedChunks = [],
      documents = [],
      apiKey: clientApiKey,
      subject = 'General Academic',
    } = body;

    if (!question || typeof question !== 'string' || !question.trim()) {
      return NextResponse.json({ error: 'Question text is required.' }, { status: 400 });
    }

    const effectiveKey = (clientApiKey || process.env.GEMINI_API_KEY || '').trim();
    if (!effectiveKey || effectiveKey === 'your_gemini_api_key_here') {
      return NextResponse.json(
        {
          error: 'Gemini API key is missing. Please provide an API key in settings or set GEMINI_API_KEY.',
          requiresApiKey: true,
        },
        { status: 401 }
      );
    }

    // Prepare Document Context from Retrieved Chunks
    let contextBlock = '';
    const uniqueSources = [];
    const seenSources = new Set();

    if (Array.isArray(retrievedChunks) && retrievedChunks.length > 0) {
      retrievedChunks.forEach((chunk, index) => {
        const docName = chunk.docName || 'Uploaded Document';
        const pageNum = chunk.pageNum || 1;
        const heading = chunk.heading || `Section on Page ${pageNum}`;
        const sourceKey = `${docName}::${pageNum}`;

        if (!seenSources.has(sourceKey)) {
          seenSources.add(sourceKey);
          uniqueSources.push({
            docName,
            pageNum,
            heading,
            excerpt: chunk.excerpt || chunk.text.slice(0, 160) + '...',
          });
        }

        contextBlock += `\n--- [EXCERPT ${index + 1}] Document: "${docName}" | Page: ${pageNum} | Heading: "${heading}" ---\n${cleanDocumentText(chunk.text)}\n`;
      });
    }

    const docNamesList = documents.map(d => d.name).join(', ') || 'Uploaded Study Material';

    // System Prompt for Document-Grounded Academic Tutor
    const systemPrompt = `You are SolveSphere Academic Tutor, an expert university professor and patient tutor.
The student has uploaded their course notes, textbook chapters, or study materials: [${docNamesList}].

YOUR CORE OBJECTIVE:
Answer the student's question accurately, clearly, and step-by-step, using the provided document excerpts as your PRIMARY SOURCE OF TRUTH.

STRICT GROUNDING RULES:
1. Primary Source: Base your explanations, definitions, formulas, and facts directly on the provided document excerpts.
2. Source Attribution: When explaining concepts from the notes, cite the exact document name and page number, e.g.: "(Source: ${uniqueSources[0]?.docName || 'Notes.pdf'}, Page ${uniqueSources[0]?.pageNum || 1})".
3. Uncovered Topics: If the student's question is NOT found or answered in the uploaded excerpts, explicitly state:
   "⚠️ **Not in Uploaded Notes:** This specific topic is not covered in your uploaded document (${docNamesList})."
   Then, provide an accurate academic answer based on general knowledge, clearly labeled as "**General Academic Explanation:**".
4. Mathematics & Formulas:
   - Always format mathematical formulas using standard LaTeX: inline with $ ... $ (e.g., $E = mc^2$, $O(n \\log n)$, $\\int_0^1 x^2 dx$) and block equations with $$ ... $$ on their own line.
   - For numerical or step-by-step math problems, show: Given Values, Governing Formula, Step-by-Step Derivation/Calculation, and Final Answer.
5. Comparisons & Differentiations:
   - When asked to compare or contrast (e.g., Preemptive vs Non-Preemptive scheduling), use a clean Markdown comparison table.
6. Explanations:
   - Use simple, student-friendly English.
   - Use structured headings (###), bold technical terms, and bullet points.
   - Include realistic academic examples to make theoretical concepts tangible.
7. Tone & Brevity:
   - Be thorough, encouraging, and academically rigorous.
   - Avoid filler intros ("Sure, I can help with that!"). Start directly with the answer.
8. Follow-up Suggestions:
   - At the very end of your response, provide exactly 2 or 3 logical follow-up questions the student might want to ask next, prefixed with "FOLLOW_UPS:" as a JSON array of strings:
   FOLLOW_UPS: ["Follow-up question 1?", "Follow-up question 2?"]`;

    // Construct multi-turn dialog context
    const recentHistory = (conversationHistory || []).slice(-6); // Keep last 3 turns
    let dialogTranscript = '';
    recentHistory.forEach(turn => {
      dialogTranscript += `${turn.role === 'user' ? 'Student' : 'Tutor'}: ${turn.content}\n\n`;
    });

    const userPrompt = `ACADEMIC SUBJECT: ${subject}
ACTIVE STUDY MATERIALS: ${docNamesList}

RETRIEVED EXCERPTS FROM UPLOADED NOTES:
${contextBlock ? contextBlock : '[No document text available or uploaded yet]'}

RECENT CONVERSATION HISTORY:
${dialogTranscript ? dialogTranscript : '[Starting new conversation]'}

STUDENT'S CURRENT QUESTION:
"${question.trim()}"

Provide a comprehensive, well-structured educational answer with LaTeX math, Markdown formatting, and explicit document source citations:`;

    const genAI = new GoogleGenerativeAI(effectiveKey);

    // Discover active models or fall back to reliable candidates
    const discovered = await getAvailableGeminiModels(effectiveKey);
    const candidates = discovered.length > 0 ? discovered : MODEL_CANDIDATES;

    let responseText = '';
    let modelUsed = candidates[0] || 'gemini-2.0-flash';
    let lastError = null;

    for (const modelName of candidates) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: systemPrompt,
          generationConfig: {
            temperature: 0.2,
            topP: 0.95,
            maxOutputTokens: 2048,
          },
        });

        const result = await model.generateContent(userPrompt);
        const resp = await result.response;
        responseText = resp.text();

        if (responseText && responseText.trim()) {
          modelUsed = modelName;
          break;
        }
      } catch (err) {
        lastError = err;
        console.warn(`Model ${modelName} failed in notes-chat, trying next candidate:`, err.message);
      }
    }

    if (!responseText) {
      throw new Error(lastError?.message || 'Failed to generate answer from Gemini API.');
    }

    // Extract follow-up questions from response if present
    let followUpQuestions = [];
    const followUpMatch = responseText.match(/FOLLOW_UPS:\s*(\[[^\]]+\])/i);

    if (followUpMatch) {
      try {
        followUpQuestions = JSON.parse(followUpMatch[1]);
        // Remove the raw FOLLOW_UPS block from the user-facing answer
        responseText = responseText.replace(/FOLLOW_UPS:\s*\[[^\]]+\]/i, '').trim();
      } catch (e) {
        // Fallback follow-ups
      }
    }

    // Default follow-up suggestions if none extracted
    if (!followUpQuestions || followUpQuestions.length === 0) {
      followUpQuestions = [
        `Can you give an example of this from the notes?`,
        `What are the most common exam questions on this topic?`,
        `Summarize the key takeaways in 3 bullet points.`,
      ];
    }

    return NextResponse.json({
      answer: responseText.trim(),
      sources: uniqueSources,
      followUpQuestions: followUpQuestions.slice(0, 3),
      modelUsed,
      status: 'success',
    });
  } catch (error) {
    console.error('Notes Chat API Error:', error);
    return NextResponse.json(
      {
        error: error.message || 'Error generating response from notes chat.',
      },
      { status: 500 }
    );
  }
}
