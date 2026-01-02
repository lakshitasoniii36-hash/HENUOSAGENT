import { NextRequest, NextResponse } from 'next/server';
import { processNewsPodcast } from '@/services/news-podcast';

export async function POST(request: NextRequest) {
  try {
    const { input } = await request.json();

    if (!input || typeof input !== 'string') {
      return NextResponse.json(
        { error: 'Invalid input provided' },
        { status: 400 }
      );
    }

    const output = await processNewsPodcast(input);

    return NextResponse.json({ output });
  } catch (error) {
    console.error('News/Podcast error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to process request' },
      { status: 500 }
    );
  }
}
