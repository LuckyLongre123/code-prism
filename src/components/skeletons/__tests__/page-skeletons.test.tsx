import { describe, expect, it } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import AboutLoading from "@/app/about/loading";
import ContactLoading from "@/app/contact/loading";
import SettingsLoading from "@/app/settings/loading";
import RootLoading from "@/app/loading";
import {
  AboutPageSkeleton,
  ContactPageSkeleton,
  FloatingNavbarSkeleton,
  SettingsPageSkeleton,
} from "../PageSkeletons";

describe("Page Loading Skeletons (About, Contact, Settings across Small/Medium/Desktop)", () => {
  it("renders FloatingNavbarSkeleton matching the Floating Glassmorphism Pill architecture on mobile, medium, and desktop", () => {
    const html = renderToString(<FloatingNavbarSkeleton />);

    expect(html).toContain("fixed top-6 left-1/2 -translate-x-1/2 z-50");
    expect(html).toContain("w-[95%] md:w-[92%] max-w-5xl");
    expect(html).toContain("px-4 md:px-6 py-3");
    expect(html).toContain(
      "rounded-full border border-white/10 bg-black/50 backdrop-blur-xl",
    );
    expect(html).toContain("hidden md:flex");
    expect(html).toContain("md:hidden");
    expect(html).toContain("h-24 shrink-0");
    expect(html).toContain("motion-reduce:animate-none");
  });

  it("renders AboutPageSkeleton and /about/loading mirroring About page responsive layout", () => {
    const html = renderToString(<AboutLoading />);
    const directHtml = renderToString(<AboutPageSkeleton />);

    expect(html).toBe(directHtml);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-label="Loading About page"');
    expect(html).toContain("max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-16");
    expect(html).toContain("grid-cols-1 md:grid-cols-2");
    expect(html).toContain("grid-cols-1 sm:grid-cols-2");
    expect(html).toContain("border-red-500/20");
    expect(html).toContain("border-easy/30");
    expect(html).toContain("motion-reduce:animate-none");
  });

  it("renders ContactPageSkeleton and /contact/loading mirroring Contact page responsive grid and sidebar", () => {
    const html = renderToString(<ContactLoading />);
    const directHtml = renderToString(<ContactPageSkeleton />);

    expect(html).toBe(directHtml);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-label="Loading Contact page"');
    expect(html).toContain("max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-16");
    expect(html).toContain("grid-cols-1 md:grid-cols-3");
    expect(html).toContain("md:col-span-2");
    expect(html).toContain("grid-cols-1 sm:grid-cols-2");
    expect(html).toContain("motion-reduce:animate-none");
  });

  it("renders SettingsPageSkeleton and /settings/loading mirroring all 6 Settings sections across viewports", () => {
    const html = renderToString(<SettingsLoading />);
    const directHtml = renderToString(<SettingsPageSkeleton />);

    expect(html).toBe(directHtml);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-label="Loading Settings page"');
    expect(html).toContain("max-w-4xl flex-1 px-3 py-6 sm:px-6 sm:py-10");
    expect(html).toContain("grid-cols-2 gap-2.5");
    expect(html).toContain("grid-cols-2 sm:grid-cols-4 gap-2.5");
    expect(html).toContain("grid-cols-3 sm:grid-cols-6 gap-2");
    expect(html).toContain("grid-cols-1 sm:grid-cols-3");
    expect(html).toContain("border-red-500/30");
    expect(html).toContain("motion-reduce:animate-none");
  });

  it("updates RootLoading navbar skeleton to match FloatingNavbarSkeleton", () => {
    const html = renderToString(<RootLoading />);

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("w-[95%] md:w-[92%] max-w-5xl");
    expect(html).toContain("rounded-full border border-white/10");
    expect(html).toContain("bg-black/50 backdrop-blur-xl");
    expect(html).toContain("motion-reduce:animate-none");
  });
});
