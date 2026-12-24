import { describe, expect, it, mock } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";

mock.module("next/navigation", () => ({
  useRouter: () => ({
    push: () => {},
    replace: () => {},
    prefetch: () => {},
    back: () => {},
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

import Home from "@/app/page";

describe("CodePrism Refined Homepage & Study Portal Overhaul", () => {
  it("renders balanced Row 2 workspace + stacked Before/Inline, expandable portal pillars, and optimistic vote module", () => {
    const html = renderToString(<Home />).replace(/<!--\s*-->/g, "");

    // Screen 1: Hero & Available today
    expect(html).toContain("<h1");
    expect(html).toContain("Time-travel debugging for DSA.");
    expect(html).toContain("Available today");
    expect(html).toContain("px-5 py-4 sm:px-6 sm:py-4");

    // Screen 2: Balanced 6/6 Row 2 & stacked Before vs. Inline
    expect(html).toContain("Built for live execution");
    expect(html).toContain("lg:col-span-6");
    expect(html).toContain("Without visualizer");
    expect(html).toContain("With inline eval");
    expect(html).toContain("whitespace-nowrap");
    expect(html).toContain("workspace.png");
    expect(html).toContain("inline-eval.png");

    // Screen 3: Accordion Pillars (Interview Mode removed, AI Assistant added)
    expect(html).toContain("Next: A complete visual DSA study portal.");
    expect(html).toContain("Visual Pattern Canvases");
    expect(html).toContain("Structured DSA Roadmaps");
    expect(html).toContain("AI Study &amp; Debug Assistant");
    expect(html).not.toContain("Interview Dry-Run Mode");
    expect(html).not.toContain("Interview Mode");

    // Screen 3 Right: Clear Vote Copy, Always-Visible Badge, 4 Options
    expect(html).toContain("Vote for what ships next");
    expect(html).toContain("0 interested");
    expect(html).toContain("Sliding Window");
    expect(html).toContain("Trees &amp; Recursion");
    expect(html).toContain("Graphs (BFS / DFS)");
    expect(html).toContain("Structured Roadmaps");
    expect(html).toContain("I want this");
    expect(html).toContain("Launch email (optional)");
    expect(html).toContain("Notify me");

    // Screen 4 & Anti-slop
    expect(html).toContain("Debug your next pattern visually.");
    expect(html).not.toContain("·");
    expect(html).not.toContain("→");
    expect(html).not.toContain("#0a0a0a");
  });
});
