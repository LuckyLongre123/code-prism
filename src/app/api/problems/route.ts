import { NextRequest, NextResponse } from 'next/server';
import { getCachedProblems } from '@/lib/db/repository';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') || searchParams.get('topic');
    const difficulty = searchParams.get('difficulty');
    const search = searchParams.get('search');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50', 10)));

    let problems = await getCachedProblems();

    // Filters
    if (category && category !== 'All') {
      const catLower = category.toLowerCase();
      problems = problems.filter(
        (p) =>
          (p.category && p.category.toLowerCase() === catLower) ||
          (p.topic && p.topic.toLowerCase() === catLower)
      );
    }

    if (difficulty && difficulty !== 'All') {
      problems = problems.filter((p) => p.difficulty.toLowerCase() === difficulty.toLowerCase());
    }

    if (search) {
      const q = search.toLowerCase();
      problems = problems.filter(
        (p) => p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q)
      );
    }

    const total = problems.length;
    const startIndex = (page - 1) * limit;
    const paginated = problems.slice(startIndex, startIndex + limit);

    return NextResponse.json({
      success: true,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: paginated.map((p) => ({
        questionNumber: p.questionNumber || p.order || 1,
        slug: p.slug,
        title: p.title,
        leetcodeId: p.leetcodeId,
        sourceTag: p.sourceTag || 'LeetCode',
        difficulty: p.difficulty,
        category: p.category || p.topic,
        topic: p.topic || p.category,
        subTopic: p.subTopic,
        visualizerType:
          p.visualizerConfig?.type ||
          p.engineConfig?.visualizerInstructions?.type ||
          'code-only',
        testCaseCount: p.testCases.length,
        isImplemented: p.isImplemented ?? false,
      })),
    });
  } catch (err: any) {
    if (err?.digest === 'NEXT_PRERENDER_INTERRUPTED') {
      throw err;
    }
    console.error('API /api/problems error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
