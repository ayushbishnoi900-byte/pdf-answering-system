import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { MODEL_CANDIDATES } from '@/lib/gemini';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const apiKey = body.apiKey || process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      return NextResponse.json({
        valid: false,
        configured: false,
        message: 'No API key configured.',
      });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    let lastError = null;

    // Dynamically probe model candidates to find the active model supported by this API key
    for (const modelName of MODEL_CANDIDATES) {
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
            message: `Gemini API key verified successfully! Connected via ${modelName}.`,
          });
        }
      } catch (err) {
        lastError = err;
        // Continue to next candidate (e.g. 404 on older models)
      }
    }

    // If all candidates failed, provide a clear diagnostic error message
    const errorMsg = lastError?.message || 'Failed to authenticate with Gemini API';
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
