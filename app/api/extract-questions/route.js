import { NextResponse } from 'next/server';
import { extractQuestionsFromText } from '@/lib/questionParser';
import { extractQuestionsWithAI } from '@/lib/gemini';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const body = await req.json();
    const { text, useAI = false, apiKey } = body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return NextResponse.json({ error: 'No text provided for question extraction' }, { status: 400 });
    }

    // First attempt: Fast & accurate regex heuristic parser
    let questions = extractQuestionsFromText(text);

    // If heuristic found very few or no questions, and AI is available or requested, attempt AI extraction
    if (questions.length === 0 || useAI) {
      try {
        const aiQuestions = await extractQuestionsWithAI(text, apiKey);
        if (aiQuestions && aiQuestions.length > 0) {
          questions = aiQuestions;
        }
      } catch (aiErr) {
        console.warn('AI Question extraction fallback failed:', aiErr.message);
      }
    }

    return NextResponse.json({
      questions,
      count: questions.length,
    });
  } catch (error) {
    console.error('Extract Questions Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to extract questions' },
      { status: 500 }
    );
  }
}
