import { NextRequest, NextResponse } from 'next/server';
import { processDataAnalysis } from '@/services/data-analysis';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const input = formData.get('input') as string | null;
    const sessionId = formData.get('sessionId') as string | null;
    const file = formData.get('file') as File | null;

    let fileBuffer: Buffer | undefined;
    let filename: string | undefined;
    let fileType: string | undefined;

    if (file) {
      const arrayBuffer = await file.arrayBuffer();
      fileBuffer = Buffer.from(arrayBuffer);
      filename = file.name;
      fileType = file.type;
    }

    const output = await processDataAnalysis(
      input || '',
      sessionId || undefined,
      fileBuffer ? { buffer: fileBuffer, filename: filename!, type: fileType! } : undefined
    );

    return NextResponse.json({ output, sessionId: sessionId || undefined });
  } catch (error) {
    console.error('Data Analysis error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to process request' },
      { status: 500 }
    );
  }
}
