"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { X } from "lucide-react";

const PIPELINE_STEPS = [
  {
    step: "1. Parse",
    label: "Babel",
    tone: "text-accent-text",
    detail: "Strip TypeScript and instrument loops in browser",
  },
  {
    step: "2. Wrap",
    label: "Proxy",
    tone: "text-easy-text",
    detail: "Track heap reads and pointer reassignments",
  },
  {
    step: "3. Isolate",
    label: "Worker 2000ms",
    tone: "text-lc-blue",
    detail: "Execute user code off main thread with timeout guard",
  },
  {
    step: "4. Snapshot",
    label: "1,000 frames",
    tone: "text-foreground",
    detail: "Capture full immutable states for instant scrubbing",
  },
] as const;

export function FeatureShowcase() {
  const [isWorkspaceZoomOpen, setIsWorkspaceZoomOpen] = useState(false);

  useEffect(() => {
    if (!isWorkspaceZoomOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsWorkspaceZoomOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isWorkspaceZoomOpen]);

  return (
    <section
      aria-labelledby="features-heading"
      className="mx-auto w-full max-w-[1120px] px-4 sm:px-6 lg:px-8 space-y-8"
    >
      <h2
        id="features-heading"
        className="text-xl sm:text-2xl font-bold tracking-tight text-foreground break-words min-w-0"
      >
        Built for live execution
      </h2>

      <div className="space-y-8">
        {/* Row 1: Wide Scrubber Canvas (7 cols) + Instrumentation Pipeline (5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 flex flex-col gap-3 min-w-0">
            <div className="space-y-1">
              <div className="text-base font-semibold text-foreground">
                Scrub backward and forward
              </div>
              <p className="text-xs sm:text-sm text-muted-fg leading-relaxed">
                Step through pointer mutations, breakpoints, and return states at 1x speed.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-media-surface overflow-hidden flex-1 flex items-center">
              <Image
                src="/features/scrubber.png"
                alt="CodePrism React Flow canvas with HEAD, SLOW, and FAST pointer badges, cycle back-edge, and Step 12 of 16 scrubber"
                width={3140}
                height={1144}
                sizes="(max-width: 1024px) 100vw, 640px"
                className="w-full h-auto block"
              />
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-3 min-w-0">
            <div className="space-y-1">
              <div className="text-base font-semibold text-foreground">
                Real code, instrumented live
              </div>
              <p className="text-xs sm:text-sm text-muted-fg leading-relaxed">
                Babel AST hooks execute real JS or TS inside an isolated Web Worker.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-panel p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border font-mono text-xs sm:text-sm">
                <code className="text-foreground">slow = slow.next;</code>
                <code className="text-accent-text">
                  {"__trace(18, { slow, fast });"}
                </code>
              </div>

              <div className="divide-y divide-border flex-1 flex flex-col justify-between">
                {PIPELINE_STEPS.map((row) => (
                  <div
                    key={row.step}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-baseline justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs sm:text-sm font-semibold text-foreground mr-2">
                        {row.step}
                      </span>
                      <span className="text-xs sm:text-sm text-muted-fg">
                        {row.detail}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 font-mono text-xs font-semibold ${row.tone}`}
                    >
                      {row.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Balanced 6/6 Split with Readable Workspace Shot + Stacked Before vs. Inline */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-6 flex flex-col gap-3 min-w-0">
            <div className="space-y-1">
              <div className="text-base font-semibold text-foreground">
                Focused IDE workspace
              </div>
              <p className="text-xs sm:text-sm text-muted-fg leading-relaxed">
                Monaco editor, custom testcases, and live Accepted runtime diffs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsWorkspaceZoomOpen(true)}
              aria-label="Inspect Focused IDE workspace screenshot at full size"
              className="rounded-xl border border-border bg-media-surface overflow-hidden flex-1 flex items-center text-left cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Image
                src="/features/workspace.png"
                alt="CodePrism split-pane workspace showing TypeScript Monaco editor, Focus and Format controls, and Accepted Case 1 through Case 4 results"
                width={2304}
                height={1820}
                sizes="(max-width: 1024px) 100vw, 50vw"
                unoptimized
                className="w-full h-auto block"
              />
            </button>
          </div>

          <div className="lg:col-span-6 flex flex-col gap-3 min-w-0">
            <div className="space-y-1">
              <div className="text-base font-semibold text-foreground">
                Skip console.log dry-runs
              </div>
              <p className="text-xs sm:text-sm text-muted-fg leading-relaxed">
                Inline variable values show exact pointer collisions directly on the executing line.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-media-surface overflow-hidden flex-1 flex flex-col justify-between min-w-0">
              <Image
                src="/features/inline-eval.png"
                alt="CodePrism floating hasCycle debugger panel highlighting Line 21 with inline evaluation True: slow = Node(-4), fast = Node(-4)"
                width={2044}
                height={792}
                sizes="(max-width: 1024px) 100vw, 50vw"
                unoptimized
                className="w-full h-auto block"
              />

              {/* Clean 2-row stacked Before vs. Inline comparison (1px hairline divider, zero clipping) */}
              <div className="border-t border-border bg-panel divide-y divide-border flex-1 flex flex-col justify-center">
                <div className="px-4 py-3.5 space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <span className="text-xs font-medium text-error-fg">
                      Without visualizer
                    </span>
                    <span className="text-xs text-muted-fg">
                      Null crashes &amp; manual scratch-paper tracing
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <code className="block font-mono text-xs text-foreground whitespace-nowrap">
                      console.log(slow?.val, fast?.next?.val)
                    </code>
                  </div>
                </div>

                <div className="px-4 py-3.5 space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <span className="text-xs font-medium text-easy-text">
                      With inline eval
                    </span>
                    <span className="text-xs text-muted-fg">
                      Zero log edits, instant step-back
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <code className="block font-mono text-xs text-foreground whitespace-nowrap">
                      {"Line 21: [True : slow = Node(-4), fast = Node(-4)]"}
                    </code>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Accessible Full-Size Lightbox for Workspace Screenshot */}
      {isWorkspaceZoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Focused IDE workspace full preview"
          onClick={() => setIsWorkspaceZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-media-surface/85 p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl w-full rounded-xl border border-border bg-media-surface overflow-hidden shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setIsWorkspaceZoomOpen(false)}
              aria-label="Close preview"
              className="absolute right-3 top-3 z-10 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border bg-panel/95 text-foreground hover:bg-panel-hover transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <Image
              src="/features/workspace.png"
              alt="CodePrism split-pane workspace showing TypeScript Monaco editor, Focus and Format controls, and Accepted Case 1 through Case 4 results"
              width={2304}
              height={1820}
              unoptimized
              className="w-full h-auto block max-h-[85vh] object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
}
