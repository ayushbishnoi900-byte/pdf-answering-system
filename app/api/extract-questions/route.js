import { NextResponse } from 'next/server';
import { parseDocumentAndQuestions } from '@/lib/questionParser';
import { extractQuestionsWithAI } from '@/lib/gemini';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const body = await req.json();
    const { text, pagesData = [], useAI = false, apiKey } = body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return NextResponse.json({ error: 'No text provided for question extraction' }, { status: 400 });
    }

    // Step 1: Layout-aware structural & heuristic parsing
    const parsed = parseDocumentAndQuestions(text, pagesData);
    let { documentTitle, headings, questions, validation } = parsed;

    // Step 2: AI extraction fallback if 0 questions were detected
    if (questions.length === 0 || useAI) {
      try {
        const aiQuestions = await extractQuestionsWithAI(text, apiKey);
        if (aiQuestions && aiQuestions.length > 0) {
          questions = aiQuestions.map((q, idx) => ({
            id: idx + 1,
            question_number: String(idx + 1),
            question: q,
            source_page: 1,
          }));
          validation.totalQuestions = questions.length;
          validation.warnings = [];
          validation.summary = `Extracted ${questions.length} questions using Gemini AI extraction engine.`;
        }
      } catch (aiErr) {
        console.warn('AI Question extraction fallback failed:', aiErr.message);
      }
    }

    return NextResponse.json({
      documentTitle,
      headings,
      questions,
      count: questions.length,
      validation,
    });
  } catch (error) {
    console.error('Extract Questions Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to extract questions' },
      { status: 500 }
    );
  }
}
