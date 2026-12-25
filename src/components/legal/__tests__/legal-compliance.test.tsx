import { describe, expect, it, mock } from "bun:test";
import fs from "fs";
import path from "path";
import React from "react";
import { renderToString } from "react-dom/server";

let mockLegalPath = "/legal/terms";
mock.module("next/navigation", () => ({
  usePathname: () => mockLegalPath,
}));

import DmcaPolicyPage, { metadata as dmcaMeta } from "@/app/legal/dmca/page";
import PrivacyPolicyPage, {
  metadata as privacyMeta,
} from "@/app/legal/privacy/page";
import TermsOfServicePage, {
  metadata as termsMeta,
} from "@/app/legal/terms/page";

describe("Legal Compliance: Legal Pages & GDPR Self-Hosted Fonts", () => {
  it("renders Terms of Service page with single main/h1 landmark, aria-current, and SEO metadata", () => {
    mockLegalPath = "/legal/terms";
    const html = renderToString(<TermsOfServicePage />);

    expect(termsMeta.title).toBe("Terms of Service");
    expect(termsMeta.alternates?.canonical).toBe("/legal/terms");
    expect(html).toContain("<main");
    expect(html).toContain(">Terms of Service</h1>");
    expect(html).toContain("w-full border-b border-border");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("Age Eligibility (COPPA Compliance)");
    expect(html).not.toContain("In plain English");
    expect(html).not.toContain("ownership guarantees");
  });

  it("renders Privacy Policy page with GDPR font self-hosting statement and COPPA section", () => {
    mockLegalPath = "/legal/privacy";
    const html = renderToString(<PrivacyPolicyPage />);

    expect(privacyMeta.title).toBe("Privacy Policy");
    expect(privacyMeta.alternates?.canonical).toBe("/legal/privacy");
    expect(html).toContain(">Privacy Policy</h1>");
    expect(html).toContain("GDPR &amp; Zero External Font Tracking");
    expect(html).toContain("Children&#x27;s Privacy (COPPA)");
    expect(html).not.toContain("In plain English");
    expect(html).not.toContain("next/font/google");
  });

  it("renders DMCA Policy page with takedown and counter-notification procedures", () => {
    mockLegalPath = "/legal/dmca";
    const html = renderToString(<DmcaPolicyPage />);

    expect(dmcaMeta.title).toBe("DMCA Policy");
    expect(dmcaMeta.alternates?.canonical).toBe("/legal/dmca");
    expect(html).toContain(">DMCA Policy</h1>");
    expect(html).toContain("Reporting Copyright Infringement");
    expect(html).toContain("Counter-Notification Procedure");
    expect(html).toContain("DMCA Notice");
    expect(html).not.toContain("In plain English");
    expect(html).not.toContain("Questions regarding these terms");
  });

  it("configures self-hosted next/font/google in layout.tsx and removes external Google Font CDN URLs", () => {
    const layoutSource = fs.readFileSync(
      path.join(process.cwd(), "src", "app", "layout.tsx"),
      "utf8",
    );
    const cssSource = fs.readFileSync(
      path.join(process.cwd(), "src", "app", "globals.css"),
      "utf8",
    );

    expect(layoutSource).toContain('from "next/font/google"');
    expect(layoutSource).toContain("Inter(");
    expect(layoutSource).toContain("JetBrains_Mono(");
    expect(layoutSource).toContain(
      "${inter.variable} ${jetbrainsMono.variable}",
    );
    expect(cssSource).toContain("@theme inline");
    expect(cssSource).toContain("var(--font-inter)");
    expect(cssSource).toContain("var(--font-jetbrains-mono)");

    // Ensure zero external requests to Google Fonts CDN
    expect(layoutSource).not.toContain("fonts.googleapis.com");
    expect(layoutSource).not.toContain("fonts.gstatic.com");
    expect(cssSource).not.toContain("fonts.googleapis.com");
    expect(cssSource).not.toContain("fonts.gstatic.com");
  });
});
