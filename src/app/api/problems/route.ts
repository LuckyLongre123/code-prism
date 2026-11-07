import { NextRequest, NextResponse } from "next/server";
import { fetchAllProblemsFromDb } from "@/lib/db/repository";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") || searchParams.get("topic");
    const difficulty = searchParams.get("difficulty");
    const search = searchParams.get("search");
    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");
    const isAll =
      limitParam === "all" || limitParam === "0" || (!limitParam && !pageParam);
    const page = Math.max(1, parseInt(pageParam || "1", 10));

    let problems = await fetchAllProblemsFromDb();

    // Filters
    if (category && category !== "All") {
      const catLower = category.toLowerCase();
      problems = problems.filter(
        (p) =>
          (p.category && p.category.toLowerCase() === catLower) ||
          (p.topic && p.topic.toLowerCase() === catLower),
      );
    }

    if (difficulty && difficulty !== "All") {
      problems = problems.filter(
        (p) => p.difficulty.toLowerCase() === difficulty.toLowerCase(),
      );
    }

    if (search) {
      const q = search.toLowerCase();
      problems = problems.filter(
        (p) =>
          p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q),
      );
    }

    const total = problems.length;
    const limit = isAll ? total : Math.max(1, parseInt(limitParam || "50", 10));
    const startIndex = isAll ? 0 : (page - 1) * limit;
    const paginated = isAll
      ? problems
      : problems.slice(startIndex, startIndex + limit);

    return NextResponse.json(
      {
        success: true,
        total,
        page: isAll ? 1 : page,
        limit: isAll ? total : limit,
        totalPages: isAll ? 1 : Math.ceil(total / limit),
        data: paginated.map((p) => ({
          questionNumber: p.questionNumber || p.order || 1,
          slug: p.slug,
          title: p.title,
          leetcodeId: p.leetcodeId,
          sourceTag: p.sourceTag || "LeetCode",
          difficulty: p.difficulty,
          category: p.category || p.topic,
          topic: p.topic || p.category,
          subTopic: p.subTopic,
          visualizerType:
            p.visualizerConfig?.type ||
            p.engineConfig?.visualizerInstructions?.type ||
            "code-only",
          testCaseCount: p.testCases.length,
          isImplemented: p.isImplemented ?? false,
        })),
      },
      {
        headers: {
          "Cache-Control":
            "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      },
    );
  } catch (err: any) {
    if (err?.digest === "NEXT_PRERENDER_INTERRUPTED") {
      throw err;
    }
    console.error("API /api/problems error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Internal server error" },
      { status: 500 },
    );
  }
}
