import { NextResponse } from 'next/server';
import { generateAnswersBatch } from '@/lib/gemini';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const { questions, length = 'detailed', apiKey, subject = 'General Academic' } = body;

    if (!questions || !Array.isArray(questions) || questions.length === 0) {
      return NextResponse.json({ error: 'Questions array is required.' }, { status: 400 });
    }

    const effectiveKey = apiKey || process.env.GEMINI_API_KEY;
    if (!effectiveKey || effectiveKey === 'your_gemini_api_key_here') {
      return NextResponse.json(
        {
          error: 'Gemini API key is missing. Please set GEMINI_API_KEY in .env.local or enter it in the top settings bar.',
          requiresApiKey: true,
        },
        { status: 401 }
      );
    }

    // Process questions in manageable batches of 5
    const BATCH_SIZE = 5;
    const allResults = [];
    let modelUsedOverall = 'gemini-3.5-flash';

    for (let i = 0; i < questions.length; i += BATCH_SIZE) {
      const chunk = questions.slice(i, i + BATCH_SIZE);
      try {
        const { answers: chunkAnswers, modelUsed } = await generateAnswersBatch(
          chunk,
          length,
          effectiveKey,
          subject
        );
        modelUsedOverall = modelUsed || modelUsedOverall;

        chunk.forEach((q, chunkIdx) => {
          const overallIndex = i + chunkIdx;
          const found = chunkAnswers[chunkIdx] || chunkAnswers.find(
            (a) => a.question && q.toLowerCase().includes(a.question.toLowerCase().slice(0, 20))
          );

          if (found) {
            allResults.push({
              id: overallIndex + 1,
              question_number: found.question_number || String(overallIndex + 1),
              question: found.question || q,
              category: found.category || 'descriptive',
              answer: found.answer,
              answer_type: found.answer_type || length,
              modelUsed,
              verified: found.verified ?? true,
              verificationDetails: found.verificationDetails,
              status: 'success',
            });
          } else {
            allResults.push({
              id: overallIndex + 1,
              question_number: String(overallIndex + 1),
              question: q,
              category: 'descriptive',
              answer: 'Unable to extract structured answer for this item.',
              answer_type: length,
              modelUsed,
              verified: false,
              status: 'error',
            });
          }
        });
      } catch (chunkErr) {
        console.error(`Batch [${i}..${i + chunk.length}] generation error:`, chunkErr);
        if (/rate limit|quota|429/i.test(chunkErr.message)) {
          return NextResponse.json(
            { error: chunkErr.message, isRateLimit: true },
            { status: 429 }
          );
        }

        chunk.forEach((q, chunkIdx) => {
          const overallIndex = i + chunkIdx;
          allResults.push({
            id: overallIndex + 1,
            question_number: String(overallIndex + 1),
            question: q,
            category: 'descriptive',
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
      subject,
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
