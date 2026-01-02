import { NextRequest, NextResponse } from 'next/server';
import { processTravelAgent } from '@/services/travel-agent';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { input, sessionId } = body;

    if (!input || typeof input !== 'string') {
      return NextResponse.json(
        { error: 'Invalid input provided' },
        { status: 400 }
      );
    }

    const output = await processTravelAgent(input, sessionId);

    return NextResponse.json({ output, sessionId: sessionId || undefined });
  } catch (error) {
    console.error('Travel Agent error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to process request' },
      { status: 500 }
    );
  }
}
