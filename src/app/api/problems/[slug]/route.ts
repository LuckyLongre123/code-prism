import { connectToDatabase } from "@/lib/db/connect";
import { ProblemModel } from "@/lib/db/models/Problem";
import { fetchProblemBySlugFromDb } from "@/lib/db/repository";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;

  try {
    const conn = await connectToDatabase();
    if (!conn) {
      // If DB is disabled or MONGODB_URI is absent, return clean local built-in fallback
      const fallback = await fetchProblemBySlugFromDb(slug);
      if (fallback) {
        return NextResponse.json(
          {
            success: true,
            data: fallback,
            isFallback: true,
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
      }

      return NextResponse.json(
        { success: false, error: "Database connection failed" },
        { status: 503 },
      );
    }

    const doc = await ProblemModel.findOne({ slug }).lean().exec();

    if (!doc) {
      // If not found in DB, check local built-in fallback before returning 404
      const fallback = await fetchProblemBySlugFromDb(slug);
      if (fallback) {
        return NextResponse.json(
          {
            success: true,
            data: fallback,
            isFallback: true,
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
      }

      return NextResponse.json(
        { success: false, error: `Problem "${slug}" not found in database` },
        { status: 404 },
      );
    }

    // STRICTLY return the document from MongoDB without merging or fallback to old static objects
    return NextResponse.json(
      {
        success: true,
        data: doc,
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

    // Circuit Breaker or DB Connection Error: cleanly return local built-in fallback without console pollution
    if (
      err?.message?.includes("DB_CIRCUIT_BREAKER_ACTIVE") ||
      err?.name === "MongooseServerSelectionError" ||
      err?.name === "MongoNetworkError" ||
      err?.name === "MongoServerSelectionError"
    ) {
      const fallback = await fetchProblemBySlugFromDb(slug);
      if (fallback) {
        return NextResponse.json(
          {
            success: true,
            data: fallback,
            isFallback: true,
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
      }
    }

    console.error("API /api/problems/[slug] error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Internal server error" },
      { status: 500 },
    );
  }
}
