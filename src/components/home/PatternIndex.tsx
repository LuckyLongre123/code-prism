import React from "react";
import Link from "next/link";

const LIVE_PATTERNS = [
  {
    name: "Fast & Slow Pointers",
    summary:
      "8 full visualizers (linked lists, cycle back-edges, pointer badges)",
    href: "/workspace/linked-list-cycle",
  },
  {
    name: "Arrays & Kadane's",
    summary:
      "21 ready-to-run problems with breakpoints and call stack inspection",
    href: "/problems",
  },
] as const;

const IN_PROGRESS_PATTERNS = [
  "Sliding Window",
  "Binary Trees & Recursion",
  "Graphs (BFS / DFS)",
  "Study Roadmaps",
] as const;

export function PatternIndex() {
  return (
    <section
      aria-labelledby="patterns-heading"
      className="mx-auto w-full max-w-[1120px] px-4 sm:px-6 lg:px-8 space-y-5"
    >
      <h2
        id="patterns-heading"
        className="text-xl sm:text-2xl font-bold tracking-tight text-foreground break-words min-w-0"
      >
        What works today
      </h2>

      <div className="divide-y divide-border border-y border-border">
        {LIVE_PATTERNS.map((item) => (
          <Link
            key={item.name}
            href={item.href}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-6 py-4 px-2 -mx-2 min-h-[44px] rounded-md hover:bg-panel transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span className="text-sm sm:text-base font-semibold text-foreground shrink-0">
              {item.name}
            </span>
            <span className="text-xs sm:text-sm text-muted-fg min-w-0">
              {item.summary}
            </span>
          </Link>
        ))}
      </div>

      <p className="text-xs sm:text-sm text-muted-fg leading-relaxed">
        <span className="font-medium text-foreground">In progress:</span>{" "}
        {IN_PROGRESS_PATTERNS.join(", ")}.
      </p>
    </section>
  );
}
