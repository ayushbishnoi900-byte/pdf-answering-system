import { NextResponse } from 'next/server';
import { generateAnswersBatch } from '@/lib/gemini';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const { question, question_number, length = 'detailed', apiKey } = body;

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

    const { answers, modelUsed } = await generateAnswersBatch([question.trim()], length, effectiveKey);
    const result = answers?.[0];

    if (!result || !result.answer) {
      throw new Error('Failed to generate a replacement answer.');
    }

    return NextResponse.json({
      question_number: question_number || result.question_number || '1',
      question: result.question || question,
      answer: result.answer,
      answer_type: result.answer_type || length,
      modelUsed,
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
