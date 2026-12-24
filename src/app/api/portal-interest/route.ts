import { NextRequest, NextResponse } from "next/server";
import {
  getClientIp,
  getUpstashConfig,
  runUpstashPipeline,
} from "@/lib/db/upstash-redis";
import {
  PortalOptionCounts,
  PortalOptionId,
  createEmptyOptionCounts,
  isValidPortalOption,
} from "@/lib/portal/portal-options";
import {
  PORTAL_OPTIONS_KEY,
  PORTAL_TOTAL_KEY,
  portalMemoryStore,
} from "@/lib/portal/portal-memory-store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const VOTED_COOKIE_NAME = "cp_portal_voted";
const VOTED_OPTION_COOKIE_NAME = "cp_portal_option";
const IP_COOLDOWN_MS = 30_000;

function toNonNegativeInt(val: unknown): number {
  const parsed = Number(val ?? 0);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
}

function parseHashOptions(raw: unknown): PortalOptionCounts {
  const counts = createEmptyOptionCounts();
  if (Array.isArray(raw)) {
    for (let i = 0; i < raw.length - 1; i += 2) {
      const key = String(raw[i]);
      if (isValidPortalOption(key)) {
        counts[key] = toNonNegativeInt(raw[i + 1]);
      }
    }
    return counts;
  }

  if (raw && typeof raw === "object") {
    for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
      if (isValidPortalOption(key)) {
        counts[key] = toNonNegativeInt(val);
      }
    }
  }
  return counts;
}

async function readUpstashState(url: string, token: string) {
  const results = await runUpstashPipeline(
    { url, token },
    [
      ["GET", PORTAL_TOTAL_KEY],
      ["HGETALL", PORTAL_OPTIONS_KEY],
    ],
  );
  return {
    total: toNonNegativeInt(results[0]?.result),
    options: parseHashOptions(results[1]?.result),
  };
}

export async function GET(request: NextRequest) {
  const hasVotedCookie = request.cookies.get(VOTED_COOKIE_NAME)?.value === "1";
  const cookieOpt = request.cookies.get(VOTED_OPTION_COOKIE_NAME)?.value;
  const votedOption = isValidPortalOption(cookieOpt) ? cookieOpt : null;
  const upstash = getUpstashConfig();

  if (upstash) {
    try {
      const state = await readUpstashState(upstash.url, upstash.token);
      return NextResponse.json(
        {
          total: state.total,
          options: state.options,
          persisted: true,
          alreadyVoted: hasVotedCookie,
          votedOption,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch {
      // Fall back cleanly to local state
    }
  }

  return NextResponse.json(
    {
      total: portalMemoryStore.total,
      options: { ...portalMemoryStore.options },
      persisted: false,
      alreadyVoted: hasVotedCookie,
      votedOption,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    option?: unknown;
  } | null;

  if (!body || !isValidPortalOption(body.option)) {
    return NextResponse.json(
      { error: "Invalid portal priority option" },
      { status: 400 },
    );
  }

  const chosenOption: PortalOptionId = body.option;
  const hasVotedCookie = request.cookies.get(VOTED_COOKIE_NAME)?.value === "1";
  const cookieOpt = request.cookies.get(VOTED_OPTION_COOKIE_NAME)?.value;
  const existingOption = isValidPortalOption(cookieOpt) ? cookieOpt : null;
  const upstash = getUpstashConfig();

  const clientIp = getClientIp(request);
  const now = Date.now();
  const lastPostAt = portalMemoryStore.recentIpTimestamps.get(clientIp) ?? 0;
  const isRateLimited =
    clientIp !== "unknown" && now - lastPostAt < IP_COOLDOWN_MS;

  if (hasVotedCookie || isRateLimited) {
    if (upstash) {
      try {
        const state = await readUpstashState(upstash.url, upstash.token);
        return NextResponse.json(
          {
            total: state.total,
            options: state.options,
            persisted: true,
            alreadyVoted: hasVotedCookie,
            votedOption: existingOption,
            rateLimited: !hasVotedCookie && isRateLimited,
          },
          { headers: { "Cache-Control": "no-store" } },
        );
      } catch {
        // fallback below
      }
    }

    return NextResponse.json(
      {
        total: portalMemoryStore.total,
        options: { ...portalMemoryStore.options },
        persisted: false,
        alreadyVoted: hasVotedCookie,
        votedOption: existingOption,
        rateLimited: !hasVotedCookie && isRateLimited,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (clientIp !== "unknown") {
    portalMemoryStore.recentIpTimestamps.set(clientIp, now);
  }

  let total = portalMemoryStore.total;
  let options: PortalOptionCounts = { ...portalMemoryStore.options };
  let persisted = false;

  if (upstash) {
    try {
      const results = await runUpstashPipeline(upstash, [
        ["INCR", PORTAL_TOTAL_KEY],
        ["HINCRBY", PORTAL_OPTIONS_KEY, chosenOption, 1],
        ["HGETALL", PORTAL_OPTIONS_KEY],
      ]);
      total = toNonNegativeInt(results[0]?.result);
      options = parseHashOptions(results[2]?.result);
      persisted = true;
    } catch {
      portalMemoryStore.total += 1;
      portalMemoryStore.options[chosenOption] += 1;
      total = portalMemoryStore.total;
      options = { ...portalMemoryStore.options };
    }
  } else {
    portalMemoryStore.total += 1;
    portalMemoryStore.options[chosenOption] += 1;
    total = portalMemoryStore.total;
    options = { ...portalMemoryStore.options };
  }

  const response = NextResponse.json(
    {
      total,
      options,
      persisted,
      alreadyVoted: true,
      votedOption: chosenOption,
    },
    { headers: { "Cache-Control": "no-store" } },
  );

  response.cookies.set(VOTED_COOKIE_NAME, "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  response.cookies.set(VOTED_OPTION_COOKIE_NAME, chosenOption, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}
