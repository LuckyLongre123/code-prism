import React from "react";
import Link from "next/link";
import { Scale, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/navbar/Navbar";
import { SITE_LINKS } from "@/lib/config/site-links";

export interface LegalSection {
  heading: string;
  body: string[];
}

interface LegalPageShellProps {
  title: string;
  lastUpdated: string;
  summary: string;
  sections: LegalSection[];
  activePath: "/legal/terms" | "/legal/privacy" | "/legal/dmca";
}

const LEGAL_TABS = [
  { label: "Terms of Service", href: "/legal/terms" },
  { label: "Privacy Policy", href: "/legal/privacy" },
  { label: "DMCA Policy", href: "/legal/dmca" },
] as const;

export function LegalPageShell({
  title,
  lastUpdated,
  summary,
  sections,
  activePath,
}: LegalPageShellProps) {
  return (
    <div className="min-h-screen flex flex-col w-full max-w-full overflow-x-hidden bg-background text-foreground transition-colors duration-200">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12 space-y-8">
        <header className="space-y-4 border-b border-border pb-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-panel px-3 py-1 text-xs font-medium text-muted">
            <Scale className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <span>CodePrism Legal &amp; Compliance</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-muted leading-relaxed max-w-2xl">
              {summary}
            </p>
            <p className="text-[11px] font-mono text-muted">
              Last updated: {lastUpdated}
            </p>
          </div>

          <nav
            aria-label="Legal Documents"
            className="flex flex-wrap items-center gap-2 pt-2"
          >
            {LEGAL_TABS.map((tab) => {
              const isCurrent = tab.href === activePath;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={isCurrent ? "page" : undefined}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors border ${
                    isCurrent
                      ? "border-accent/40 bg-accent/15 text-accent font-semibold"
                      : "border-border bg-panel text-muted hover:text-foreground hover:bg-panel-hover"
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <div className="space-y-6">
          {sections.map((section) => (
            <section
              key={section.heading}
              className="rounded-xl border border-border bg-panel p-5 sm:p-6 space-y-2.5 shadow-2xs"
            >
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                {section.heading}
              </h2>
              <div className="space-y-2 text-xs sm:text-sm text-muted leading-relaxed">
                {section.body.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <aside className="flex items-start gap-3 rounded-xl border border-easy/30 bg-easy/[0.05] p-4 sm:p-5 text-xs text-muted leading-relaxed">
          <ShieldCheck
            className="h-4 w-4 text-easy shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p>
            Questions regarding these terms, data privacy requests, or copyright
            notices can be sent via the{" "}
            <Link
              href="/contact"
              className="text-foreground font-semibold underline underline-offset-4 hover:text-accent"
            >
              Contact page
            </Link>{" "}
            or emailed directly to{" "}
            <a
              href={SITE_LINKS.supportMailto}
              className="font-mono text-foreground underline underline-offset-4 hover:text-accent"
            >
              {SITE_LINKS.supportEmail}
            </a>
            .
          </p>
        </aside>
      </main>
    </div>
  );
}
