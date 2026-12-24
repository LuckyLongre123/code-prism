import { beforeEach, describe, expect, it } from "bun:test";
import { NextRequest } from "next/server";
import { resetPortalMemoryForTests } from "@/lib/portal/portal-memory-store";
import { GET, POST } from "../route";

describe("/api/portal-interest", () => {
  const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
  const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  beforeEach(() => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    resetPortalMemoryForTests();
  });

  it("starts at 0 total & per-option counts, increments selected option + total once, and respects cookie", async () => {
    try {
      const getReq = new NextRequest("http://localhost:3000/api/portal-interest");
      const getRes = await GET(getReq);
      expect(getRes.status).toBe(200);
      const initial = await getRes.json();
      expect(initial.total).toBe(0);
      expect(initial.options).toEqual({
        "sliding-window": 0,
        "trees-recursion": 0,
        "graphs-bfs-dfs": 0,
        "structured-roadmaps": 0,
      });

      const postReq = new NextRequest(
        "http://localhost:3000/api/portal-interest",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-forwarded-for": "203.0.113.42",
          },
          body: JSON.stringify({ option: "sliding-window" }),
        },
      );
      const postRes = await POST(postReq);
      expect(postRes.status).toBe(200);
      const voted = await postRes.json();
      expect(voted.total).toBe(1);
      expect(voted.options["sliding-window"]).toBe(1);
      expect(voted.options["trees-recursion"]).toBe(0);
      expect(voted.alreadyVoted).toBe(true);
      expect(voted.votedOption).toBe("sliding-window");
      expect(postRes.cookies.get("cp_portal_voted")?.value).toBe("1");
      expect(postRes.cookies.get("cp_portal_option")?.value).toBe(
        "sliding-window",
      );

      // Repeat POST with cookie does not double-increment
      const repeatReq = new NextRequest(
        "http://localhost:3000/api/portal-interest",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: "cp_portal_voted=1; cp_portal_option=sliding-window",
            "x-forwarded-for": "203.0.113.99",
          },
          body: JSON.stringify({ option: "trees-recursion" }),
        },
      );
      const repeatRes = await POST(repeatReq);
      const repeat = await repeatRes.json();
      expect(repeat.total).toBe(1);
      expect(repeat.options["sliding-window"]).toBe(1);
      expect(repeat.options["trees-recursion"]).toBe(0);

      // Rejects invalid option cleanly
      const badReq = new NextRequest(
        "http://localhost:3000/api/portal-interest",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ option: "invalid-option" }),
        },
      );
      const badRes = await POST(badReq);
      expect(badRes.status).toBe(400);
    } finally {
      if (prevUrl !== undefined) process.env.UPSTASH_REDIS_REST_URL = prevUrl;
      if (prevToken !== undefined)
        process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
    }
  });
});
