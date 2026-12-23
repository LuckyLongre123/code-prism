import { describe, it, expect, mock } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";

let mockPathname = "/";
mock.module("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

import { Footer } from "../Footer";

describe("Global Application Footer", () => {
  it("renders footer content and links on root and general pages", () => {
    mockPathname = "/";
    const html = renderToString(<Footer />);

    expect(html).toContain("CodePrism");
    expect(html).toContain('href="/problems"');
    expect(html).toContain("Problems");
    expect(html).toContain("About");
    expect(html).toContain("Contact");
    expect(html).toContain("Settings");
    expect(html).toContain('aria-label="Legal Navigation"');
    expect(html).toContain('href="/legal/terms"');
    expect(html).toContain("Terms of Service");
    expect(html).toContain('href="/legal/privacy"');
    expect(html).toContain("Privacy Policy");
    expect(html).toContain('href="/legal/dmca"');
    expect(html).toContain("DMCA Policy");
    expect(html).toContain(String(new Date().getFullYear()));
  });

  it("renders footer on /problems catalogue, /about, /contact, and /settings routes", () => {
    mockPathname = "/problems";
    expect(renderToString(<Footer />)).toContain("CodePrism");

    mockPathname = "/about";
    expect(renderToString(<Footer />)).toContain("CodePrism");

    mockPathname = "/contact";
    expect(renderToString(<Footer />)).toContain("CodePrism");

    mockPathname = "/settings";
    expect(renderToString(<Footer />)).toContain("CodePrism");
  });

  it("strictly returns null and does NOT render on /workspace/[id] or /problems/[slug] routes", () => {
    mockPathname = "/workspace/linked-list-cycle";
    expect(renderToString(<Footer />)).toBe("");

    mockPathname = "/problems/middle-of-the-linked-list";
    expect(renderToString(<Footer />)).toBe("");
  });

  it("strictly returns null on nested workspace subroutes", () => {
    mockPathname = "/workspace/middle-of-the-linked-list/debug";
    const html = renderToString(<Footer />);
    expect(html).toBe("");
  });
});
