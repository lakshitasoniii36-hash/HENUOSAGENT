import { NextRequest, NextResponse } from 'next/server';
import { processChessAgent } from '@/services/chess-agent';

export async function POST(request: NextRequest) {
  try {
    const { input, sessionId } = await request.json();

    if (!input || typeof input !== 'string') {
      return NextResponse.json(
        { error: 'Invalid input provided' },
        { status: 400 }
      );
    }

    const output = await processChessAgent(input, sessionId);

    return NextResponse.json({ output, sessionId: sessionId || undefined });
  } catch (error) {
    console.error('Chess Agent error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to process request' },
      { status: 500 }
    );
  }
}
