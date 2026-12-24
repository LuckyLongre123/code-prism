import { describe, expect, it } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { MainNavbar } from "../MainNavbar";

describe("MainNavbar Floating Glassmorphism Pill Redesign", () => {
  it("renders centered floating glassmorphism pill container and mobile width/padding classes", () => {
    const html = renderToString(<MainNavbar pathnameOverride="/problems" />);

    expect(html).toContain(
      "fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center justify-between",
    );
    expect(html).toContain("w-[95%] md:w-[92%] max-w-5xl");
    expect(html).toContain("px-4 md:px-6 py-3");
    expect(html).toContain(
      "rounded-full border border-border bg-panel/85 dark:border-border/80 dark:bg-panel/80 backdrop-blur-xl shadow-lg dark:shadow-2xl",
    );
  });

  it("renders Home, Problems, About, Contact, and Settings links (without Leaderboard) and active pill styles", () => {
    const html = renderToString(<MainNavbar pathnameOverride="/problems" />);

    // Platform & informational links
    expect(html).toContain('href="/"');
    expect(html).toContain(">Home<");
    expect(html).toContain('href="/problems"');
    expect(html).toContain(">Problems<");
    expect(html).toContain('href="/about"');
    expect(html).toContain(">About<");
    expect(html).toContain('href="/contact"');
    expect(html).toContain(">Contact<");
    expect(html).toContain('href="/settings"');
    expect(html).toContain(">Settings<");

    // Leaderboard must NOT be present
    expect(html).not.toContain("Leaderboard");
    expect(html).not.toContain("/leaderboard");

    // Active route pill & non-color aria-current="page" indicator
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("bg-panel-hover text-foreground");
    expect(html).toContain("text-muted-fg hover:text-foreground");
    expect(html).toContain(
      "whitespace-nowrap px-4 py-1.5 rounded-full transition-all duration-300 font-medium text-sm",
    );
  });

  it("renders extrabold white logo, theme toggle hover pill, desktop GitHub action, and mobile menu toggle (< 768px)", () => {
    const closedHtml = renderToString(
      <MainNavbar pathnameOverride="/problems" />,
    );

    expect(closedHtml).toContain("font-extrabold tracking-tight text-foreground");
    expect(closedHtml).toContain("hover:bg-panel-hover");
    expect(closedHtml).toContain('aria-label="Toggle color theme"');
    expect(closedHtml).toContain('aria-label="CodePrism GitHub Repository"');

    // Center nav hidden on < 768px (hidden md:flex)
    expect(closedHtml).toContain("hidden md:flex items-center gap-1");
    expect(closedHtml).toContain('aria-label="Open Menu"');
    expect(closedHtml).not.toContain('id="mobile-floating-nav"');

    // Open mobile drawer renders navigation links inside glassmorphic mobile card
    const openHtml = renderToString(
      <MainNavbar pathnameOverride="/about" mobileMenuOpenOverride={true} />,
    );
    expect(openHtml).toContain('id="mobile-floating-nav"');
    expect(openHtml).toContain('aria-label="Close Menu"');
    expect(openHtml).toContain('aria-label="Mobile Navigation"');
    expect(openHtml).toContain("About");
    expect(openHtml).toContain("Contact");
  });
});
