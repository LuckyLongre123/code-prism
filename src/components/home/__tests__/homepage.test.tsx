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

describe("CodePrism Hallmark 3.5-Screen Homepage", () => {
  it("renders concise hero, real video sources, 3 chapters, feature switcher, pattern index, and closing band", () => {
    const html = renderToString(<Home />).replace(/<!--\s*-->/g, "");

    // Screen 1: Hero & Real Video Stage
    expect(html).toContain("<h1");
    expect(html).toContain("Time-travel debugging for DSA.");
    expect(html).toContain(
      "Run real TypeScript in your browser. Scrub pointers, cycles, and call stacks.",
    );
    expect(html).toContain('href="/workspace/linked-list-cycle"');
    expect(html).toContain("Try Linked List Cycle");
    expect(html).toContain('href="/problems"');
    expect(html).toContain("Browse problems");

    expect(html).toContain('poster="/demo/demo-poster.webp"');
    expect(html).toContain('src="/demo/demo-dark.webm"');
    expect(html).toContain('src="/demo/demo-dark.mp4"');
    expect(html).toContain("disablePictureInPicture");
    expect(html).toContain("pointer-events-none");
    expect(html).toContain("-mt-[2.5%] -mb-[2.5%]");
    expect(html).toContain("Live pointer traversal");
    expect(html).toContain("HEAD, SLOW, FAST on cycle");
    expect(html).toContain("Floating code and inline eval");
    expect(html).toContain("Draggable code &amp; inline eval");
    expect(html).toContain("Cycle detected");
    expect(html).toContain("Collision at -4 returns true");
    expect(html).toContain("text-balance");

    // Screen 2: Feature Switcher
    expect(html).toContain("Built for live execution");
    expect(html).toContain("Scrub backward and forward");
    expect(html).toContain("Real code, instrumented live");
    expect(html).toContain("Focused IDE workspace");
    expect(html).toContain("Skip console.log dry-runs");
    expect(html).toContain("aspect-[16/10]");
    expect(html).toContain("object-contain");
    expect(html).toContain("scrubber.png");

    // Screen 3: Minimal Pattern Index
    expect(html).toContain("What works today");
    expect(html).toContain("Fast &amp; Slow Pointers");
    expect(html).toContain("Arrays &amp; Kadane&#x27;s");
    expect(html).toContain("In progress:");

    // Screen 4: Compact Closing Band
    expect(html).toContain("Debug your next pattern visually.");
    expect(html).toContain("Launch workspace");
    expect(html).toContain("Send beta feedback");
    expect(html).toContain('href="/contact?topic=feedback"');

    // Anti-slop checks: no middle dots, no glued arrows, no <h3> on page.tsx, no raw dark blacks
    expect(html).not.toContain("·");
    expect(html).not.toContain("→");
    expect(html).not.toContain("#0a0a0a");
  });
});
