import { describe, expect, it, mock } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";

let mockPathname = "/";
mock.module("next/navigation", () => ({
  useRouter: () => ({
    push: () => {},
    replace: () => {},
    prefetch: () => {},
    back: () => {},
  }),
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(),
}));

import { Navbar } from "../Navbar";
import {
  buildWorkspaceProblemHref,
  extractWorkspaceProblemSlug,
  isWorkspaceRoute,
} from "@/lib/routing/workspace-route";

describe("Context-Aware Navbar Routing (/problems/[slug] vs /workspace/[id] vs catalog)", () => {
  it("classifies workspace solver routes and extracts problem slug accurately", () => {
    expect(isWorkspaceRoute("/")).toBe(false);
    expect(isWorkspaceRoute("/problems")).toBe(false);
    expect(isWorkspaceRoute("/problems/")).toBe(false);
    expect(isWorkspaceRoute("/about")).toBe(false);

    expect(isWorkspaceRoute("/workspace/linked-list-cycle")).toBe(true);
    expect(isWorkspaceRoute("/problems/middle-of-the-linked-list")).toBe(true);

    expect(extractWorkspaceProblemSlug("/workspace/linked-list-cycle")).toBe(
      "linked-list-cycle",
    );
    expect(
      extractWorkspaceProblemSlug("/problems/middle-of-the-linked-list"),
    ).toBe("middle-of-the-linked-list");
    expect(extractWorkspaceProblemSlug("/problems")).toBeUndefined();

    expect(
      buildWorkspaceProblemHref(
        "reorder-list",
        "/problems/middle-of-the-linked-list",
      ),
    ).toBe("/problems/reorder-list");
    expect(
      buildWorkspaceProblemHref("reorder-list", "/workspace/linked-list-cycle"),
    ).toBe("/workspace/reorder-list");
  });

  it("renders WorkspaceNavbar (Run, Debug, Timer, Problem List) on /problems/[slug] routes instead of MainNavbar", () => {
    mockPathname = "/problems/middle-of-the-linked-list";
    const html = renderToString(<Navbar />);

    expect(html).toContain('id="problem-list-toggle-btn"');
    expect(html).toContain('id="workspace-timer-btn"');
    expect(html).toContain('id="start-debugging-btn"');
    expect(html).toContain(">Run</span>");
    expect(html).toContain(">Debug</span>");
    expect(html).not.toContain('aria-label="Main Navigation"');
    expect(html).toContain('href="/problems/');
  });

  it("renders WorkspaceNavbar on /workspace/[id] routes", () => {
    mockPathname = "/workspace/linked-list-cycle";
    const html = renderToString(<Navbar />);

    expect(html).toContain('id="problem-list-toggle-btn"');
    expect(html).toContain('id="workspace-timer-btn"');
    expect(html).toContain('id="start-debugging-btn"');
    expect(html).not.toContain('aria-label="Main Navigation"');
    expect(html).toContain('href="/workspace/');
  });

  it("renders MainNavbar floating pill on /problems catalogue index and standard pages", () => {
    for (const route of ["/", "/problems", "/about", "/contact", "/settings"]) {
      mockPathname = route;
      const html = renderToString(<Navbar />);
      expect(html).toContain('aria-label="Main Navigation"');
      expect(html).not.toContain('id="problem-list-toggle-btn"');
      expect(html).not.toContain('id="start-debugging-btn"');
    }
  });
});

