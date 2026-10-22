import { NextRequest, NextResponse } from 'next/server';
import { getCachedProblemBySlug } from '@/lib/db/repository';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const problem = await getCachedProblemBySlug(slug);

    if (!problem) {
      return NextResponse.json(
        { success: false, error: `Problem "${slug}" not found` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: problem,
    });
  } catch (err: any) {
    if (err?.digest === 'NEXT_PRERENDER_INTERRUPTED') {
      throw err;
    }
    console.error('API /api/problems/[slug] error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
