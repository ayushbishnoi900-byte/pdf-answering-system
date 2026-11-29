import { NextResponse } from 'next/server';
import { generateAnswersBatch } from '@/lib/gemini';
import { validateAcademicQuestion, isMetadataHeader, isInstructionLine, isSectionHeading } from '@/lib/questionParser';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // Allow full 60 seconds on Vercel Serverless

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

    // Filter and sanitize questions: reject headings, metadata, instructions, or raw non-question text
    const validatedQuestions = [];
    const seenSignatures = new Set();

    for (let i = 0; i < questions.length; i++) {
      const item = questions[i];
      const qText = typeof item === 'string' ? item.trim() : (item.question || item.text || '').trim();
      const qNum = typeof item === 'string' ? String(i + 1) : String(item.question_number || item.questionNumber || i + 1);
      const qCategory = typeof item === 'object' ? item.category : undefined;

      // Skip empty or invalid
      if (!qText || qText.length < 5) continue;

      // Reject non-questions (metadata, instructions, standalone headings)
      if (isMetadataHeader(qText) || isInstructionLine(qText) || isSectionHeading(qText)) {
        console.warn(`Filtering non-question item from answer generation: "${qText.slice(0, 50)}..."`);
        continue;
      }

      // Deduplication: prevent duplicate questions or duplicate header repeats
      const sig = qText.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 70);
      if (seenSignatures.has(sig)) {
        continue;
      }
      seenSignatures.add(sig);

      validatedQuestions.push({
        question_number: qNum,
        question: qText,
        category: qCategory,
      });
    }

    if (validatedQuestions.length === 0) {
      return NextResponse.json(
        { error: 'No valid academic questions found to answer. Please review the extracted questions list.' },
        { status: 400 }
      );
    }

    // Process questions in parallel chunks of at most 5 questions to minimize latency
    const BATCH_SIZE = 5;
    const batchChunks = [];
    for (let i = 0; i < validatedQuestions.length; i += BATCH_SIZE) {
      batchChunks.push({
        startIndex: i,
        chunk: validatedQuestions.slice(i, i + BATCH_SIZE),
      });
    }

    // Execute batch chunks concurrently with Promise.all
    const batchPromises = batchChunks.map(async ({ startIndex, chunk }) => {
      try {
        const { answers: chunkAnswers, modelUsed } = await generateAnswersBatch(
          chunk,
          length,
          effectiveKey,
          subject
        );
        return { startIndex, chunk, chunkAnswers, modelUsed, success: true };
      } catch (chunkErr) {
        console.error(`Batch [${startIndex}..${startIndex + chunk.length}] generation error:`, chunkErr);
        return { startIndex, chunk, error: chunkErr, success: false };
      }
    });

    const batchResults = await Promise.all(batchPromises);

    const allResults = [];
    let modelUsedOverall = 'gemini-2.0-flash';

    for (const res of batchResults) {
      if (res.modelUsed) modelUsedOverall = res.modelUsed;

      if (res.success && Array.isArray(res.chunkAnswers)) {
        res.chunk.forEach((item, chunkIdx) => {
          const overallIndex = res.startIndex + chunkIdx;
          const found = res.chunkAnswers[chunkIdx] || res.chunkAnswers.find(
            (a) =>
              (a.question_number && a.question_number === item.question_number) ||
              (a.question && item.question.toLowerCase().includes(a.question.toLowerCase().slice(0, 20)))
          );

          if (found) {
            allResults.push({
              id: overallIndex + 1,
              question_number: found.question_number || item.question_number,
              question: found.question || item.question,
              category: found.category || item.category || 'descriptive',
              answer: found.answer,
              answer_type: found.answer_type || length,
              modelUsed: res.modelUsed,
              verified: found.verified ?? true,
              verificationDetails: found.verificationDetails,
              status: 'success',
            });
          } else {
            allResults.push({
              id: overallIndex + 1,
              question_number: item.question_number,
              question: item.question,
              category: item.category || 'descriptive',
              answer: 'Unable to extract structured answer for this item.',
              answer_type: length,
              modelUsed: res.modelUsed,
              verified: false,
              status: 'error',
            });
          }
        });
      } else {
        res.chunk.forEach((item, chunkIdx) => {
          const overallIndex = res.startIndex + chunkIdx;
          allResults.push({
            id: overallIndex + 1,
            question_number: item.question_number,
            question: item.question,
            category: item.category || 'descriptive',
            answer: `Failed to generate answer: ${res.error?.message || 'Unknown error occurred'}`,
            answer_type: length,
            status: 'error',
            error: res.error?.message,
          });
        });
      }
    }

    // Sort to guarantee questions maintain their original order 1..N
    allResults.sort((a, b) => a.id - b.id);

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
