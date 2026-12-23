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
  usePathname: () => "/non-existent-route",
  useSearchParams: () => new URLSearchParams(),
}));

import NotFound, { metadata as notFoundMetadata } from "@/app/not-found";
import AppError from "@/app/error";
import GlobalError from "@/app/global-error";
import { getSafeErrorDetails } from "@/lib/errors/format-error";

describe("Global Not Found, App Error, and Global Root Error Pages", () => {
  it("exports valid SEO metadata <= 60 title / <= 160 description on NotFound", () => {
    const renderedTitle = `${notFoundMetadata.title} | CodePrism`;
    expect(renderedTitle.length).toBeLessThanOrEqual(60);
    expect((notFoundMetadata.description ?? "").length).toBeGreaterThan(20);
    expect((notFoundMetadata.description ?? "").length).toBeLessThanOrEqual(
      160,
    );
  });

  it("renders global NotFound page with Navbar, single <h1>, sequential <h2>, and recovery links", () => {
    const html = renderToString(<NotFound />);

    expect(html).toContain("<main");
    expect(html).toContain("404 · Not Found");
    expect(html).toContain(">Page Not Found</h1>");
    expect(html).toContain(">Popular Destinations</h2>");
    expect(html).toContain('href="/problems"');
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/problems/linked-list-cycle"');
  });

  it("renders AppError boundary with safe Error narrowing, digest, and retry controls", () => {
    const err = Object.assign(new Error("Database connection timed out"), {
      digest: "ERR_DIGEST_42",
    });

    const html = renderToString(<AppError error={err} retry={() => {}} />);

    expect(html).toContain("<main");
    expect(html).toContain(">Something Went Wrong</h1>");
    expect(html).toContain(">Error Details</span></h2>");
    expect(html).toContain("Database connection timed out");
    expect(html).toContain("Digest:");
    expect(html).toContain("ERR_DIGEST_42");
    expect(html).toContain("Try Again");
    expect(html).toContain('href="/problems"');
    expect(html).toContain('href="/"');
  });

  it("renders GlobalError root boundary with full html/body shell, title, and diagnostics", () => {
    const err = Object.assign(new Error("Root layout crashed"), {
      digest: "ROOT_500",
    });

    const html = renderToString(<GlobalError error={err} retry={() => {}} />);

    expect(html).toContain("<html");
    expect(html).toContain("<body");
    expect(html).toContain("<title>Application Error | CodePrism</title>");
    expect(html).toContain(">Application Error</h1>");
    expect(html).toContain(">Diagnostics</h2>");
    expect(html).toContain("Root layout crashed");
    expect(html).toContain("Digest:");
    expect(html).toContain("ROOT_500");
    expect(html).toContain("Try Again");
    expect(html).toContain("Back Home");
    expect(html).toContain('href="/"');
  });

  it("narrows unknown thrown values safely in getSafeErrorDetails", () => {
    expect(getSafeErrorDetails("Unexpected failure")).toEqual({
      message: "Unexpected failure",
      digest: null,
    });
    expect(getSafeErrorDetails(null)).toEqual({
      message: null,
      digest: null,
    });
    expect(getSafeErrorDetails({ foo: "bar" })).toEqual({
      message: null,
      digest: null,
    });
  });
});
