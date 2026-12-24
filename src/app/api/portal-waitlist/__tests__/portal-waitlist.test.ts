import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { NextRequest } from "next/server";
import {
  portalMemoryStore,
  resetPortalMemoryForTests,
} from "@/lib/portal/portal-memory-store";
import {
  WaitlistWebhookPayload,
  submitPortalWaitlist,
} from "@/lib/portal/waitlist-service";
import { POST } from "../route";

describe("/api/portal-waitlist non-blocking after() + silent deduplication", () => {
  const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
  const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const prevWeb3Key = process.env.WEB3FORMS_KEY;

  let web3Calls: Array<{ url: string; payload: WaitlistWebhookPayload }> = [];
  let scheduledTasks: Array<Promise<void>> = [];

  const mockSendWebhook = async (
    url: string,
    payload: WaitlistWebhookPayload,
  ) => {
    await new Promise<void>((resolve) => setTimeout(resolve, 25));
    web3Calls.push({ url, payload });
  };

  const mockScheduleNotification = (task: () => Promise<void>) => {
    scheduledTasks.push(task());
  };

  beforeEach(() => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    process.env.WEB3FORMS_KEY = "test-web3forms-key";
    resetPortalMemoryForTests();
    web3Calls = [];
    scheduledTasks = [];
  });

  afterEach(() => {
    if (prevUrl !== undefined) process.env.UPSTASH_REDIS_REST_URL = prevUrl;
    else delete process.env.UPSTASH_REDIS_REST_URL;
    if (prevToken !== undefined)
      process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
    else delete process.env.UPSTASH_REDIS_REST_TOKEN;
    if (prevWeb3Key !== undefined) process.env.WEB3FORMS_KEY = prevWeb3Key;
    else delete process.env.WEB3FORMS_KEY;
  });

  it("saves new email + schedules non-blocking Web3Forms once, then silently deduplicates repeats without scheduling", async () => {
    const firstRes = await submitPortalWaitlist({
      email: "Dev@Example.COM ",
      option: "trees-recursion",
      sendWebhook: mockSendWebhook,
      scheduleNotification: mockScheduleNotification,
    });

    // Returns immediately after DB check/write while background webhook was scheduled once
    expect(firstRes.status).toBe(200);
    expect(firstRes.body).toEqual({ ok: true });
    expect(portalMemoryStore.waitlistEmails.size).toBe(1);
    expect(portalMemoryStore.waitlistRecords.has("dev@example.com")).toBe(true);
    expect(scheduledTasks.length).toBe(1);
    expect(web3Calls.length).toBe(0);

    await Promise.all(scheduledTasks);
    expect(web3Calls.length).toBe(1);
    expect(web3Calls[0].url).toBe("https://api.web3forms.com/submit");
    expect(web3Calls[0].payload.subject).toBe(
      "[CodePrism] Study Portal Waitlist — Trees & Recursion",
    );

    // Duplicate email in different case/whitespace
    const dupRes = await submitPortalWaitlist({
      email: "  dev@example.com",
      option: "sliding-window",
      sendWebhook: mockSendWebhook,
      scheduleNotification: mockScheduleNotification,
    });

    expect(dupRes.status).toBe(200);
    expect(dupRes.body).toEqual({ ok: true });
    // Never re-saves, never schedules another background task, and never hits Web3Forms
    expect(portalMemoryStore.waitlistEmails.size).toBe(1);
    expect(portalMemoryStore.waitlistRecords.size).toBe(1);
    expect(
      portalMemoryStore.waitlistRecords.get("dev@example.com")?.option,
    ).toBe("trees-recursion");
    expect(scheduledTasks.length).toBe(1);
    expect(web3Calls.length).toBe(1);
  });

  it("swallows background Web3Forms failures safely without breaking HTTP response", async () => {
    const failingWebhook = async () => {
      throw new Error("Simulated webhook outage");
    };

    const res = await submitPortalWaitlist({
      email: "newuser@example.com",
      option: "graphs-bfs-dfs",
      sendWebhook: failingWebhook,
      scheduleNotification: mockScheduleNotification,
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect(scheduledTasks.length).toBe(1);
    await expect(Promise.all(scheduledTasks)).resolves.toBeDefined();
  });

  it("rejects invalid emails with HTTP 400 on POST handler", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/portal-waitlist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "not-an-email", option: "sliding-window" }),
    });
    const res = await POST(badReq);
    expect(res.status).toBe(400);
    expect(scheduledTasks.length).toBe(0);
    expect(web3Calls.length).toBe(0);
  });
});
