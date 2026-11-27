import { NextResponse } from 'next/server';
import { generateAnswersBatch } from '@/lib/gemini';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const { questions, length = 'detailed', apiKey } = body;

    if (!questions || !Array.isArray(questions) || questions.length === 0) {
      return NextResponse.json({ error: 'Questions array is required.' }, { status: 400 });
    }

    // Check if API key is present either in env or request body
    const effectiveKey = apiKey || process.env.GEMINI_API_KEY;
    if (!effectiveKey || effectiveKey === 'your_gemini_api_key_here') {
      return NextResponse.json(
        {
          error: 'Gemini API key is missing. Please set GEMINI_API_KEY in your .env.local file or enter your API key in the top settings bar.',
          requiresApiKey: true,
        },
        { status: 401 }
      );
    }

    // Process questions in manageable batches (up to 5 per batch for optimal token management)
    const BATCH_SIZE = 5;
    const allResults = [];
    let modelUsedOverall = 'gemini-1.5-flash';

    for (let i = 0; i < questions.length; i += BATCH_SIZE) {
      const chunk = questions.slice(i, i + BATCH_SIZE);
      try {
        const { answers: chunkAnswers, modelUsed } = await generateAnswersBatch(
          chunk,
          length,
          effectiveKey
        );
        modelUsedOverall = modelUsed || modelUsedOverall;

        // Map answers back ensuring consistent IDs and metadata
        chunk.forEach((q, chunkIdx) => {
          const overallIndex = i + chunkIdx;
          const foundAnswerObj = chunkAnswers[chunkIdx] || chunkAnswers.find(
            (a) => a.question && q.toLowerCase().includes(a.question.toLowerCase().slice(0, 20))
          );

          if (foundAnswerObj) {
            allResults.push({
              id: overallIndex + 1,
              question_number: foundAnswerObj.question_number || String(overallIndex + 1),
              question: foundAnswerObj.question || q,
              answer: foundAnswerObj.answer,
              answer_type: foundAnswerObj.answer_type || length,
              modelUsed,
              status: 'success',
            });
          } else {
            allResults.push({
              id: overallIndex + 1,
              question_number: String(overallIndex + 1),
              question: q,
              answer: 'Unable to extract structured answer for this item.',
              answer_type: length,
              modelUsed,
              status: 'error',
            });
          }
        });
      } catch (chunkErr) {
        console.error(`Batch [${i}..${i + chunk.length}] generation error:`, chunkErr);
        // If it's a rate limit error, propagate early so the client knows
        if (/rate limit|quota|429/i.test(chunkErr.message)) {
          return NextResponse.json(
            { error: chunkErr.message, isRateLimit: true },
            { status: 429 }
          );
        }

        // Otherwise record individual errors for the chunk
        chunk.forEach((q, chunkIdx) => {
          const overallIndex = i + chunkIdx;
          allResults.push({
            id: overallIndex + 1,
            question_number: String(overallIndex + 1),
            question: q,
            answer: `Failed to generate answer: ${chunkErr.message || 'Unknown error occurred'}`,
            answer_type: length,
            status: 'error',
            error: chunkErr.message,
          });
        });
      }
    }

    return NextResponse.json({
      answers: allResults,
      totalCount: allResults.length,
      successCount: allResults.filter((r) => r.status === 'success').length,
      modelUsed: modelUsedOverall,
    });
  } catch (error) {
    console.error('Generate Answers API Route Error:', error);
    const isRateLimit = /rate limit|quota|429/i.test(error.message);
    return NextResponse.json(
      { error: error.message || 'Failed to generate answers.' },
      { status: isRateLimit ? 429 : 500 }
    );
  }
}
