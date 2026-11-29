import { NextResponse } from 'next/server';
import { regenerateSingleQuestion } from '@/lib/gemini';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const { question, question_number, length = 'detailed', apiKey, subject = 'General Academic' } = body;

    if (!question || typeof question !== 'string' || !question.trim()) {
      return NextResponse.json({ error: 'Question text is required.' }, { status: 400 });
    }

    const effectiveKey = apiKey || process.env.GEMINI_API_KEY;
    if (!effectiveKey || effectiveKey === 'your_gemini_api_key_here') {
      return NextResponse.json(
        {
          error: 'Gemini API key is missing. Please set GEMINI_API_KEY or configure it in settings.',
          requiresApiKey: true,
        },
        { status: 401 }
      );
    }

    const result = await regenerateSingleQuestion(
      question.trim(),
      length,
      effectiveKey,
      subject,
      question_number
    );

    return NextResponse.json({
      question_number: question_number || result.question_number || '1',
      question: result.question || question,
      category: result.category || 'descriptive',
      answer: result.answer,
      answer_type: result.answer_type || length,
      modelUsed: result.modelUsed,
      verified: result.verified ?? true,
      verificationDetails: result.verificationDetails,
      status: 'success',
    });
  } catch (error) {
    console.error('Regenerate Answer API Route Error:', error);
    const isRateLimit = /rate limit|quota|429/i.test(error.message);
    return NextResponse.json(
      { error: error.message || 'Failed to regenerate answer.' },
      { status: isRateLimit ? 429 : 500 }
    );
  }
}
