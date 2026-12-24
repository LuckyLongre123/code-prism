import { after, NextRequest, NextResponse } from "next/server";
import { submitPortalWaitlist } from "@/lib/portal/waitlist-service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    email?: unknown;
    option?: unknown;
  } | null;

  const result = await submitPortalWaitlist({
    email: body?.email,
    option: body?.option,
    scheduleNotification: (task) => after(task),
  });

  return NextResponse.json(result.body, { status: result.status });
}
