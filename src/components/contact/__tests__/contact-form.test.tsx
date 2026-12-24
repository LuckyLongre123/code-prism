import { describe, expect, it, mock } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";

let mockTopic = "";
mock.module("next/navigation", () => ({
  useRouter: () => ({
    push: () => {},
    replace: () => {},
    prefetch: () => {},
    back: () => {},
  }),
  usePathname: () => "/contact",
  useSearchParams: () =>
    new URLSearchParams(mockTopic ? `topic=${mockTopic}` : ""),
}));

import ContactPage from "@/app/contact/page";
import {
  ContactContent,
  resolveInitialTopic,
} from "@/components/contact/ContactContent";

describe("CodePrism Contact Page & Web3Forms Integration", () => {
  it("resolves URL ?topic query parameters cleanly with feature fallback", () => {
    expect(resolveInitialTopic("feedback")).toBe("feedback");
    expect(resolveInitialTopic("BUG")).toBe("bug");
    expect(resolveInitialTopic("problem")).toBe("problem");
    expect(resolveInitialTopic("other")).toBe("other");
    expect(resolveInitialTopic("unknown")).toBe("feature");
    expect(resolveInitialTopic(null)).toBe("feature");
  });

  it("renders single-color heading, amber primary Send Message CTA, honeypot field, and hairline channels", () => {
    mockTopic = "feedback";
    const html = renderToString(<ContactPage />).replace(/<!--\s*-->/g, "");

    expect(html).toContain("<h1");
    expect(html).toContain("Get in touch");
    expect(html).not.toContain('text-accent">Touch');
    expect(html).toContain("bg-accent hover:bg-accent-hover");
    expect(html).toContain("text-accent-fg");
    expect(html).toContain("Send Message");
    expect(html).toContain('name="botcheck"');
    expect(html).toContain("Other Channels");
    expect(html).toContain("scripts/add-problem.js");

    // Auto-selects General Feedback when ?topic=feedback is set
    const innerHtml = renderToString(<ContactContent />).replace(
      /<!--\s*-->/g,
      "",
    );
    expect(innerHtml).toContain('aria-pressed="true"');
    expect(innerHtml).toContain("General Feedback");
  });
});
