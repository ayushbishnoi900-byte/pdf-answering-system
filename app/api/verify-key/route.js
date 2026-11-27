import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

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
    // Quick probe
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent('ping');
    const response = await result.response;

    if (response.text()) {
      return NextResponse.json({
        valid: true,
        configured: true,
        message: 'Gemini API key is active and working properly!',
      });
    }

    return NextResponse.json({
      valid: false,
      configured: true,
      message: 'Unexpected empty response from Gemini API',
    });
  } catch (error) {
    return NextResponse.json({
      valid: false,
      configured: true,
      message: error.message || 'Failed to authenticate with Gemini API',
    }, { status: 400 });
  }
}
