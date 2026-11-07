import { connectToDatabase } from "@/lib/db/connect";
import { ProblemModel } from "@/lib/db/models/Problem";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;

    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json(
        { success: false, error: "Database connection failed" },
        { status: 503 },
      );
    }

    const doc = await ProblemModel.findOne({ slug }).lean().exec();

    if (!doc) {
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
    console.error("API /api/problems/[slug] error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Internal server error" },
      { status: 500 },
    );
  }
}
