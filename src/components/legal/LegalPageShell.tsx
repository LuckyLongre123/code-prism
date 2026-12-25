import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/navbar/Navbar";
import { SITE_LINKS } from "@/lib/config/site-links";

export interface LegalSection {
  number: string;
  heading: string;
  body: React.ReactNode[];
  bullets?: readonly string[];
}

interface LegalPageShellProps {
  title: string;
  lastUpdated: string;
  summary: string;
  sections: LegalSection[];
  activePath: "/legal/terms" | "/legal/privacy" | "/legal/dmca";
  showFooterContact?: boolean;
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
  showFooterContact = true,
}: LegalPageShellProps) {
  return (
    <div className="min-h-screen flex flex-col w-full bg-background text-foreground">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <header className="space-y-6">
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
            className="w-full border-b border-border overflow-x-auto scrollbar-hide"
          >
            <div className="flex items-center gap-6 min-w-max">
              {LEGAL_TABS.map((tab) => {
                const isCurrent = tab.href === activePath;
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`relative inline-flex min-h-[44px] items-center whitespace-nowrap py-2.5 text-xs sm:text-sm transition-[transform,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${
                      isCurrent
                        ? "text-accent-text font-semibold after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-accent"
                        : "text-muted-fg hover:text-foreground"
                    }`}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        </header>

        {/* Clean Hairline-Divided Editorial Document Flow */}
        <div
          className={`divide-y divide-border ${
            showFooterContact ? "" : "border-b border-border"
          }`}
        >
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

        {/* Clean Unboxed Footer Note */}
        {showFooterContact && (
          <footer className="border-t border-border pt-6 mt-10 text-xs sm:text-sm text-muted-fg leading-relaxed">
            <p>
              Questions regarding these terms or privacy practices can be sent
              via the{" "}
              <Link
                href="/contact"
                className="text-foreground font-medium underline underline-offset-4 decoration-border hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
              >
                Contact page
              </Link>{" "}
              or emailed directly to{" "}
              <a
                href={SITE_LINKS.supportMailto}
                className="font-mono text-[0.9em] text-foreground underline underline-offset-4 decoration-border hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
              >
                {SITE_LINKS.supportEmail}
              </a>
              .
            </p>
          </footer>
        )}
      </main>
    </div>
  );
}
