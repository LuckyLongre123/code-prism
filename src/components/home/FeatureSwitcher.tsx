"use client";

import React, { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown } from "lucide-react";

interface FeatureItem {
  id: "scrub" | "instrumented" | "workspace" | "dry-runs";
  title: string;
  description: string;
}

const FEATURES: readonly FeatureItem[] = [
  {
    id: "scrub",
    title: "Scrub backward and forward",
    description:
      "Step through pointer mutations, breakpoints, and return states at 1x speed.",
  },
  {
    id: "instrumented",
    title: "Real code, instrumented live",
    description:
      "Babel AST hooks run your actual JS or TS inside an isolated Web Worker with zero tab freeze.",
  },
  {
    id: "workspace",
    title: "Focused IDE workspace",
    description:
      "Monaco editor, custom testcases, keyboard shortcuts, and draggable Call Stack and Variables panels.",
  },
  {
    id: "dry-runs",
    title: "Skip console.log dry-runs",
    description:
      "Replace scattered log statements and null crashes with direct visual pointer collisions.",
  },
];

interface FeatureScreenshot {
  src: string;
  alt: string;
  width: number;
  height: number;
}

const FEATURE_SCREENSHOTS: Partial<
  Record<FeatureItem["id"], FeatureScreenshot>
> = {
  scrub: {
    src: "/features/scrubber.png",
    alt: "CodePrism React Flow canvas showing HEAD, SLOW, and FAST badges, cycle back-edge, and Step 12 of 16 scrubber",
    width: 3140,
    height: 1144,
  },
  workspace: {
    src: "/features/workspace.png",
    alt: "CodePrism split-pane Monaco workspace showing TypeScript solution, Focus and Format controls, and Accepted Case 1 through Case 4 results",
    width: 2304,
    height: 1820,
  },
  "dry-runs": {
    src: "/features/inline-eval.png",
    alt: "CodePrism floating hasCycle debugger panel highlighting Line 21 with inline evaluation True: slow = Node(-4), fast = Node(-4)",
    width: 2044,
    height: 792,
  },
};

const PIPELINE_ROWS = [
  {
    step: "1. Parse",
    label: "Babel",
    tone: "text-accent-text",
    detail: "Strip TypeScript and transform AST loops in browser",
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
    detail: "Store full immutable frames for instant scrubbing",
  },
] as const;

function FeatureVisualStage({ featureId }: { featureId: FeatureItem["id"] }) {
  const screenshot = FEATURE_SCREENSHOTS[featureId];

  if (screenshot) {
    return (
      <div className="w-full h-full p-3 sm:p-4 flex items-center justify-center">
        <Image
          src={screenshot.src}
          alt={screenshot.alt}
          width={screenshot.width}
          height={screenshot.height}
          sizes="(max-width: 1023px) 100vw, 680px"
          className="w-full h-full object-contain rounded-lg"
        />
      </div>
    );
  }

  return (
    <div className="w-full h-full p-4 sm:p-6 flex flex-col justify-center gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border font-mono text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-sans text-muted shrink-0">User code</span>
          <code className="text-foreground truncate">slow = slow.next;</code>
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-sans text-muted shrink-0">Instrumented</span>
          <code className="text-accent-text truncate">
            {"__trace(18, { slow, fast });"}
          </code>
        </div>
      </div>

      <div className="divide-y divide-border font-mono text-xs">
        {PIPELINE_ROWS.map((row) => (
          <div
            key={row.step}
            className="py-2.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
          >
            <div className="min-w-0">
              <span className="font-semibold text-foreground mr-2">
                {row.step}
              </span>
              <span className="font-sans text-muted-fg">{row.detail}</span>
            </div>
            <span className={`shrink-0 font-semibold ${row.tone}`}>
              {row.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FeatureSwitcher() {
  const [activeId, setActiveId] = useState<FeatureItem["id"]>(FEATURES[0].id);
  const prefersReducedMotion = Boolean(useReducedMotion());

  return (
    <section
      aria-labelledby="features-heading"
      className="mx-auto w-full max-w-[1120px] px-4 sm:px-6 lg:px-8 space-y-6"
    >
      <h2
        id="features-heading"
        className="text-xl sm:text-2xl font-bold tracking-tight text-foreground break-words min-w-0"
      >
        Built for live execution
      </h2>

      {/* Desktop (1024px+): Asymmetric 35% left / 65% right switcher matching right stage aspect-[16/10] height */}
      <div className="hidden lg:grid lg:grid-cols-[minmax(0,35%)_minmax(0,65%)] gap-8 items-stretch">
        <div className="divide-y divide-border border-y border-border min-w-0 flex flex-col">
          {FEATURES.map((item) => {
            const isSelected = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={`relative flex-1 w-full min-h-[44px] py-3.5 px-3.5 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  isSelected
                    ? "text-foreground"
                    : "text-muted-fg hover:bg-panel/50 hover:text-foreground"
                }`}
              >
                {isSelected && (
                  <motion.span
                    aria-hidden="true"
                    layoutId={
                      prefersReducedMotion ? undefined : "feature-row-active"
                    }
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 34 }
                    }
                    className="pointer-events-none absolute inset-0 border-l-2 border-accent bg-panel"
                  />
                )}
                <div className="relative z-10 text-sm font-semibold text-foreground">
                  {item.title}
                </div>
                <p className="relative z-10 mt-1 text-xs text-muted leading-relaxed">
                  {item.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="w-full aspect-[16/10] rounded-xl border border-border bg-panel overflow-hidden min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeId}
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={
                prefersReducedMotion ? { duration: 0 } : { duration: 0.16 }
              }
              className="w-full h-full"
            >
              <FeatureVisualStage featureId={activeId} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile & Tablet (< 1024px): Expandable accordion showing crisp stage directly under active row */}
      <div className="lg:hidden divide-y divide-border border-y border-border">
        {FEATURES.map((item) => {
          const isOpen = item.id === activeId;
          const isScreenshotTab = item.id !== "instrumented";
          return (
            <div key={item.id} className="min-w-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setActiveId(item.id)}
                className="flex w-full min-h-[44px] items-center justify-between gap-3 py-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-foreground">
                    {item.title}
                  </div>
                  <p className="mt-1 text-xs text-muted leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-muted transition-transform duration-150 ${
                    isOpen ? "rotate-180 text-foreground" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isOpen && (
                <div
                  className={`mb-4 rounded-xl border border-border bg-panel overflow-hidden min-w-0 ${
                    isScreenshotTab
                      ? "aspect-[16/10]"
                      : "aspect-auto sm:aspect-[16/10]"
                  }`}
                >
                  <FeatureVisualStage featureId={item.id} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
