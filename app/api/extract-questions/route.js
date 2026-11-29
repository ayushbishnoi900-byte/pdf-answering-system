import { NextResponse } from 'next/server';
import { parseDocumentAndQuestions } from '@/lib/questionParser';
import { extractQuestionsWithAI } from '@/lib/gemini';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req) {
  try {
    const body = await req.json();
    const { text, pagesData = [], useAI = false, apiKey } = body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return NextResponse.json({ error: 'No text provided for question extraction' }, { status: 400 });
    }

    // Step 1: Layout-aware structural & heuristic parsing with strict 8-category classification
    const parsed = parseDocumentAndQuestions(text, pagesData);
    let {
      documentMetadata,
      documentTitle,
      subject,
      assignmentInfo,
      totalMarks,
      headings,
      instructions,
      questions,
      validation,
    } = parsed;

    // Step 2: AI extraction fallback ONLY if 0 questions were detected or useAI requested
    if (questions.length === 0 || useAI) {
      try {
        const aiQuestions = await extractQuestionsWithAI(text, apiKey);
        if (aiQuestions && aiQuestions.length > 0) {
          questions = aiQuestions.map((q, idx) => ({
            id: idx + 1,
            question_number: q.question_number || String(idx + 1),
            questionNumber: q.question_number || String(idx + 1),
            question: q.question || q,
            text: q.question || q,
            source_page: 1,
            sourcePage: 1,
            category: 'descriptive',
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
      documentMetadata,
      documentTitle,
      subject,
      assignmentInfo,
      totalMarks,
      headings,
      instructions,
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
