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
  usePathname: () => "/about",
  useSearchParams: () => new URLSearchParams(),
}));

import AboutPage from "@/app/about/page";

describe("About Page Overhaul", () => {
  it("renders single-color headline, 2x2 architectural grid, 12-col editorial FAQ with helper link, and amber primary CTA", () => {
    const html = renderToString(<AboutPage />).replace(/<!--\s*-->/g, "");

    expect(html).toContain("<h1");
    expect(html).toContain("Don&#x27;t compile code in your head.");
    expect(html).toContain("How CodePrism works under the hood");
    expect(html).toContain("Babel AST Instrumentation");
    expect(html).toContain("Isolated Web Worker");
    expect(html).toContain("Proxy Time-Travel Snapshots");
    expect(html).toContain("Live Interactive Canvas");
    expect(html).not.toContain("Interview Pattern Mastery");

    // 12-column editorial FAQ split + sticky left column + scannable bold takeaways
    expect(html).toContain("lg:grid-cols-12");
    expect(html).toContain("lg:col-span-4 lg:sticky lg:top-28");
    expect(html).toContain("lg:col-span-8 min-w-0");
    expect(html).toContain("Frequently asked questions");
    expect(html).toContain("Reach out via Contact");
    expect(html).toContain("completely free");
    expect(html).toContain("Is CodePrism free, and do I need to create an account?");
    expect(html).toContain("Does my code get sent to a server when I run it?");
    expect(html).toContain("What happens if I accidentally write an infinite loop?");
    expect(html).toContain("Which languages and DSA topics are available right now?");
    expect(html).toContain("Where are my solved problems, drafts, and theme settings stored?");
    expect(html).toContain("How can I suggest a problem, report a bug, or contribute?");

    // Primary amber CTA, zero glued arrows or teal primary button
    expect(html).toContain("bg-accent hover:bg-accent-hover");
    expect(html).toContain("Browse problem library");
    expect(html).toContain("Try Linked List Cycle");
    expect(html).not.toContain("→");
  });
});
