import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/navbar/Navbar";
import { SITE_LINKS } from "@/lib/config/site-links";

export interface LegalSection {
  number: string;
  heading: string;
  body: string[];
  bullets?: readonly string[];
}

interface LegalPageShellProps {
  title: string;
  lastUpdated: string;
  summary: string;
  plainEnglish: readonly string[];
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
  plainEnglish,
  sections,
  activePath,
}: LegalPageShellProps) {
  return (
    <div className="min-h-screen flex flex-col w-full bg-background text-foreground">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12 space-y-8">
        <header className="space-y-5 border-b border-border pb-6">
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground break-words min-w-0">
              {title}
            </h1>
            <p className="text-sm text-muted-fg leading-relaxed">{summary}</p>
            <p className="text-xs font-mono tabular-nums text-muted">
              Last updated: {lastUpdated}
            </p>
          </div>

          <nav
            aria-label="Legal Documents"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-panel p-1"
          >
            {LEGAL_TABS.map((tab) => {
              const isCurrent = tab.href === activePath;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={isCurrent ? "page" : undefined}
                  className={`inline-flex min-h-[44px] items-center rounded-md border px-3.5 py-2 text-xs font-medium transition-[transform,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    isCurrent
                      ? "border-accent/45 bg-background text-accent-text font-semibold"
                      : "border-transparent text-muted-fg hover:text-foreground hover:bg-panel-hover/60"
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </header>

        {/* Compact Plain-English Summary */}
        <section
          aria-labelledby="plain-english-heading"
          className="rounded-xl border border-border bg-panel p-5 space-y-3"
        >
          <h2
            id="plain-english-heading"
            className="text-sm font-semibold text-foreground"
          >
            In plain English
          </h2>
          <ul className="space-y-2 text-xs sm:text-sm text-muted-fg leading-relaxed list-disc pl-5">
            {plainEnglish.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>

        {/* Clean Hairline-Divided Editorial Document Flow */}
        <div className="divide-y divide-border border-y border-border">
          {sections.map((section) => (
            <section key={section.heading} className="py-6 space-y-3">
              <h2 className="flex items-baseline gap-3 text-base sm:text-lg font-semibold text-foreground">
                <span className="font-mono text-xs sm:text-sm tabular-nums text-accent-text shrink-0">
                  {section.number}
                </span>
                <span>{section.heading}</span>
              </h2>
              <div className="space-y-2.5 text-sm text-muted-fg leading-relaxed sm:pl-7">
                {section.body.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
                {section.bullets && section.bullets.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1.5 pt-1">
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          ))}
        </div>

        {/* Theme-Consistent Contact Strip */}
        <aside className="rounded-xl border border-border bg-panel p-4 sm:p-5 text-xs sm:text-sm text-muted-fg leading-relaxed">
          <p>
            Questions regarding these terms, data privacy requests, or copyright
            notices can be sent via the{" "}
            <Link
              href="/contact"
              className="text-foreground font-semibold underline underline-offset-4 hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
            >
              Contact page
            </Link>{" "}
            or emailed directly to{" "}
            <a
              href={SITE_LINKS.supportMailto}
              className="font-mono text-foreground underline underline-offset-4 hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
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
