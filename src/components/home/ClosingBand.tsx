import React from "react";
import Link from "next/link";

/**
 * Replace this URL / route with your real beta feedback form, GitHub Issues URL,
 * or mailto address (e.g. "https://github.com/your-org/codeprism/issues/new" or
 * "mailto:feedback@codeprism.dev") before deploying.
 */
export const BETA_FEEDBACK_HREF = "/contact?topic=feedback";

export function ClosingBand() {
  return (
    <section
      aria-labelledby="closing-heading"
      className="mx-auto w-full max-w-[1120px] px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16"
    >
      <div className="border-t border-border pt-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <h2
          id="closing-heading"
          className="text-xl sm:text-2xl font-bold tracking-tight text-foreground break-words min-w-0"
        >
          Debug your next pattern visually.
        </h2>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <Link
            href="/workspace/linked-list-cycle"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-fg hover:bg-accent-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Launch workspace
          </Link>
          <Link
            href={BETA_FEEDBACK_HREF}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border bg-panel px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-panel-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Send beta feedback
          </Link>
        </div>
      </div>
    </section>
  );
}
