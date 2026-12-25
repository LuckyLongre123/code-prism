import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { NextRequest } from "next/server";
import {
  portalMemoryStore,
  resetPortalMemoryForTests,
} from "@/lib/portal/portal-memory-store";
import { submitPortalWaitlist } from "@/lib/portal/waitlist-service";
import { POST } from "../route";

describe("/api/portal-waitlist DB storage + isNew deduplication flag", () => {
  const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
  const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const prevKvUrl = process.env.KV_REST_API_URL;
  const prevKvToken = process.env.KV_REST_API_TOKEN;

  beforeEach(() => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.KV_REST_API_URL;
    delete process.env.KV_REST_API_TOKEN;
    resetPortalMemoryForTests();
  });

  afterEach(() => {
    if (prevUrl !== undefined) process.env.UPSTASH_REDIS_REST_URL = prevUrl;
    else delete process.env.UPSTASH_REDIS_REST_URL;
    if (prevToken !== undefined)
      process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
    else delete process.env.UPSTASH_REDIS_REST_TOKEN;
    if (prevKvUrl !== undefined) process.env.KV_REST_API_URL = prevKvUrl;
    else delete process.env.KV_REST_API_URL;
    if (prevKvToken !== undefined) process.env.KV_REST_API_TOKEN = prevKvToken;
    else delete process.env.KV_REST_API_TOKEN;
  });

  it("stores normalized email with isNew: true, then silently returns isNew: false on repeats without overwriting DB", async () => {
    const firstRes = await submitPortalWaitlist({
      email: "Dev@Example.COM ",
      option: "trees-recursion",
    });

    expect(firstRes.status).toBe(200);
    expect(firstRes.body).toEqual({ ok: true, isNew: true });
    expect(portalMemoryStore.waitlistEmails.size).toBe(1);
    expect(portalMemoryStore.waitlistRecords.has("dev@example.com")).toBe(true);

    // Duplicate email in different case/whitespace
    const dupReq = new NextRequest("http://localhost:3000/api/portal-waitlist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "  dev@example.com",
        option: "sliding-window",
      }),
    });

    const dupRes = await POST(dupReq);
    expect(dupRes.status).toBe(200);
    expect(await dupRes.json()).toEqual({ ok: true, isNew: false });
    expect(portalMemoryStore.waitlistEmails.size).toBe(1);
    expect(portalMemoryStore.waitlistRecords.size).toBe(1);
    expect(
      portalMemoryStore.waitlistRecords.get("dev@example.com")?.option,
    ).toBe("trees-recursion");
  });

  it("rejects invalid emails with HTTP 400 on POST handler", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/portal-waitlist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "not-an-email", option: "sliding-window" }),
    });
    const res = await POST(badReq);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      ok: false,
      error: "Please enter a valid email address.",
    });
  });

  it("normalizes unknown or stale option values to canonical DEFAULT_PORTAL_OPTION_ID", async () => {
    const res = await submitPortalWaitlist({
      email: "canonical@example.com",
      option: "stale-legacy-option",
    });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, isNew: true });
    expect(
      portalMemoryStore.waitlistRecords.get("canonical@example.com")?.option,
    ).toBe("trees-recursion");
  });
});
