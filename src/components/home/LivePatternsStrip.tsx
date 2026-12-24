import React from "react";
import Link from "next/link";

const AVAILABLE_TODAY = [
  {
    title: "Fast & Slow Pointers",
    summary:
      "8 full visualizers (linked lists, cycle back-edges, pointer badges)",
    href: "/workspace/linked-list-cycle",
  },
  {
    title: "Arrays & Kadane's",
    summary:
      "21 ready-to-run problems with breakpoints and call stack inspection",
    href: "/problems",
  },
] as const;

export function LivePatternsStrip() {
  return (
    <section
      aria-labelledby="available-today-heading"
      className="mx-auto w-full max-w-[1120px] px-4 sm:px-6 lg:px-8 space-y-3"
    >
      <h2
        id="available-today-heading"
        className="text-sm font-semibold text-foreground"
      >
        Available today
      </h2>

      <div className="rounded-xl border border-border bg-panel/40 overflow-hidden grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border">
        {AVAILABLE_TODAY.map((item) => (
          <Link
            key={item.title}
            href={item.href}
            className="flex flex-col justify-center gap-1 px-5 py-4 sm:px-6 sm:py-4 min-h-[44px] hover:bg-panel-hover/60 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
          >
            <span className="text-sm font-semibold text-foreground">
              {item.title}
            </span>
            <span className="text-xs sm:text-sm text-muted-fg leading-relaxed">
              {item.summary}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
