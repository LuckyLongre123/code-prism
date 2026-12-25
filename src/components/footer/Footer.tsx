"use client";

import { Code2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";
import { SITE_LINKS } from "@/lib/config/site-links";
import { isWorkspaceRoute } from "@/lib/routing/workspace-route";

/**
 * Global responsive application footer.
 * Dynamically hidden on `/workspace/[id]` and `/problems/[slug]` routes to prevent interference with
 * the 100dvh full-screen resizable workspace layout.
 */
export function Footer() {
  const pathname = usePathname();

  const [currentYear, setCurrentYear] = React.useState(2026);

  React.useEffect(() => {
    setCurrentYear(new Date().getFullYear());
  }, []);

  // Safe conditional exclusion strictly for full-screen workspace routes (/workspace/[id] or /problems/[slug])
  if (isWorkspaceRoute(pathname)) {
    return null;
  }
  return (
    <footer className="w-full border-t border-border bg-background text-muted mt-auto">
      <div className="mx-auto max-w-[1120px] px-4 py-8 sm:px-6 lg:px-8 sm:py-10 w-full">
        <div className="flex flex-col items-start gap-6 w-full md:flex-row md:items-center md:justify-between">
          {/* Left: Brand Logo & Tagline */}
          <div className="flex flex-col items-start space-y-2 w-full md:max-w-md min-w-0">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-md"
              aria-label="CodePrism Home"
            >
              <Image
                src="/brand/prism-icon.png"
                alt="CodePrism"
                width={28}
                height={28}
                className="h-7 w-7 object-contain shrink-0"
              />
              <span className="text-sm font-extrabold tracking-tight text-foreground select-none">
                Code<span className="text-accent-text">Prism</span>
              </span>
            </Link>
            <p className="text-xs text-muted leading-relaxed break-words whitespace-normal w-full">
              Time-travel visual debugger for DSA. Run real TypeScript in your
              browser and trace pointers, cycles, and call stacks.
            </p>
          </div>

          {/* Right: Quick Links & Socials */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-start md:justify-end gap-4 sm:gap-6 md:gap-8 text-xs font-medium min-w-0">
            <nav
              className="flex flex-wrap items-center gap-4 sm:gap-6"
              aria-label="Footer Navigation"
            >
              <Link
                href="/problems"
                className="inline-flex min-h-[44px] items-center text-muted hover:text-foreground transition-[transform,opacity] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-sm"
              >
                Problems
              </Link>
              <Link
                href="/about"
                className="inline-flex min-h-[44px] items-center text-muted hover:text-foreground transition-[transform,opacity] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-sm"
              >
                About
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-[44px] items-center text-muted hover:text-foreground transition-[transform,opacity] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-sm"
              >
                Contact
              </Link>
              <Link
                href="/settings"
                className="inline-flex min-h-[44px] items-center text-muted hover:text-foreground transition-[transform,opacity] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-sm"
              >
                Settings
              </Link>
            </nav>

            {/* Social / External Links */}
            <div className="flex items-center gap-3 sm:border-l sm:border-border sm:pl-6">
              <a
                href={SITE_LINKS.githubRepo}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="CodePrism GitHub Repository"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-muted hover:text-foreground transition-[transform,opacity] rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                title="GitHub"
              >
                <svg
                  className="h-4 w-4 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                  />
                </svg>
              </a>
              <Link
                href="/workspace/middle-of-the-linked-list"
                aria-label="Open Workspace Sandbox Demo"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-muted hover:text-foreground transition-[transform,opacity] rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                title="Quick Sandbox Demo"
              >
                <Code2 className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Legal Navigation */}
        <div className="mt-8 border-t border-border pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left text-[11px] text-muted w-full">
          <p>
            © {currentYear} CodePrism. Built for developers mastering
            algorithms.
          </p>

          <nav
            aria-label="Legal Navigation"
            className="flex flex-wrap items-center justify-center gap-4 sm:gap-5 font-medium"
          >
            <Link
              href="/legal/terms"
              className="text-muted hover:text-foreground hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
            >
              Terms of Service
            </Link>
            <Link
              href="/legal/privacy"
              className="text-muted hover:text-foreground hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
            >
              Privacy Policy
            </Link>
            <Link
              href="/legal/dmca"
              className="text-muted hover:text-foreground hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
            >
              DMCA Policy
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
