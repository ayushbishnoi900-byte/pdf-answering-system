import { NextResponse } from 'next/server';
import { reconstructPageTextFromCoordinates } from '@/lib/pdfExtractor';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const OCR_NOT_SUPPORTED_MESSAGE =
  'This PDF appears to be a scanned image or contains no selectable digital text. OCR (Optical Character Recognition) is not supported in this version. Please upload a PDF with selectable digital text or use the sample question sets.';

export async function POST(req) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: 'The uploaded PDF file is empty (0 bytes). Please upload a valid PDF document.' },
        { status: 400 }
      );
    }

    if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json({ error: 'Invalid file type. Only PDF files are supported.' }, { status: 400 });
    }

    // Limit to 15MB
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    if (uint8Array.length > 15 * 1024 * 1024) {
      return NextResponse.json({ error: 'File exceeds 15MB limit.' }, { status: 400 });
    }

    // Use PDF.js in Node environment
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.js');
    const loadingTask = pdfjs.getDocument({
      data: uint8Array,
      isEvalSupported: false,
      useSystemFonts: true,
    });

    const pdfDoc = await loadingTask.promise;

    if (!pdfDoc.numPages || pdfDoc.numPages === 0) {
      return NextResponse.json(
        { error: 'The uploaded PDF document contains 0 pages.' },
        { status: 400 }
      );
    }

    let fullText = '';
    const pagesData = [];

    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageText = reconstructPageTextFromCoordinates(textContent.items);

      if (pageText.trim()) {
        fullText += `--- Page ${pageNum} ---\n` + pageText.trim() + '\n\n';
        pagesData.push({ pageNum, text: pageText.trim() });
      }
    }

    const trimmed = fullText.trim();

    // Check for scanned image PDF (has pages, but no extractable text)
    if (trimmed.replace(/[\s\r\n\t]/g, '').length < 5) {
      return NextResponse.json(
        {
          error: OCR_NOT_SUPPORTED_MESSAGE,
          isScanned: true,
          numPages: pdfDoc.numPages,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      text: trimmed,
      numPages: pdfDoc.numPages,
      pagesData,
      extractedWith: 'pdf.js-server-coordinate-aware',
    });
  } catch (error) {
    console.error('PDF.js Server Extraction Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to extract text from PDF document.' },
      { status: 500 }
    );
  }
}
