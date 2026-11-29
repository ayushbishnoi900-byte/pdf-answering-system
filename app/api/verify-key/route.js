import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { MODEL_CANDIDATES, getAvailableGeminiModels } from '@/lib/gemini';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const apiKey = (body.apiKey || process.env.GEMINI_API_KEY || '').trim();

    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      return NextResponse.json({
        valid: false,
        configured: false,
        message: 'No API key configured.',
      });
    }

    // Step 1: Query Google ModelService (ListModels) to discover active models for this key
    const discovered = await getAvailableGeminiModels(apiKey);
    const candidateList = discovered.length > 0 ? discovered : MODEL_CANDIDATES;

    const genAI = new GoogleGenerativeAI(apiKey);
    let lastError = null;

    // Dynamically probe model candidates to find the active model supported by this API key
    for (const modelName of candidateList) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent('ping');
        const response = await result.response;
        const text = response.text();

        if (text && text.trim()) {
          return NextResponse.json({
            valid: true,
            configured: true,
            modelUsed: modelName,
            availableModels: candidateList.slice(0, 5),
            message: `Gemini API key verified successfully! Connected via ${modelName}.`,
          });
        }
      } catch (err) {
        lastError = err;
        // Continue to next candidate (e.g. 404 on older/deprecated models)
      }
    }

    // If all candidates failed, provide a clear, helpful diagnostic error message
    let errorMsg = lastError?.message || 'Failed to authenticate with Gemini API';
    if (/API_KEY_INVALID|API key not valid/i.test(errorMsg)) {
      errorMsg = 'Invalid Gemini API key. Please generate a new key from Google AI Studio (aistudio.google.com).';
    } else if (/not found|404/i.test(errorMsg)) {
      errorMsg = `Model endpoint error: ${lastError?.message || 'Model not found'}. Note: gemini-1.5-flash has been retired by Google. We have updated your app to use active models (gemini-2.5-flash / gemini-2.0-flash).`;
    }

    return NextResponse.json(
      {
        valid: false,
        configured: true,
        message: errorMsg,
      },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        valid: false,
        configured: true,
        message: error.message || 'Authentication error with Gemini API',
      },
      { status: 400 }
    );
  }
}
