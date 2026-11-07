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

    expect(html).toContain("AlgoTrace");
    expect(html).toContain("Problems");
    expect(html).toContain("About");
    expect(html).toContain("Contact");
    expect(html).toContain("Settings");
    expect(html).toContain(String(new Date().getFullYear()));
  });

  it("renders footer on /about, /contact, and /settings routes", () => {
    mockPathname = "/about";
    expect(renderToString(<Footer />)).toContain("AlgoTrace");

    mockPathname = "/contact";
    expect(renderToString(<Footer />)).toContain("AlgoTrace");

    mockPathname = "/settings";
    expect(renderToString(<Footer />)).toContain("AlgoTrace");
  });

  it("strictly returns null and does NOT render on /workspace/[id] routes", () => {
    mockPathname = "/workspace/linked-list-cycle";
    const html = renderToString(<Footer />);
    expect(html).toBe("");
  });

  it("strictly returns null on nested workspace subroutes", () => {
    mockPathname = "/workspace/middle-of-the-linked-list/debug";
    const html = renderToString(<Footer />);
    expect(html).toBe("");
  });
});
