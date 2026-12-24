"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronDown } from "lucide-react";

interface FeatureItem {
  id: string;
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

function FeatureVisualStage({ featureId }: { featureId: string }) {
  if (featureId === "scrub") {
    const nodes = [
      {
        val: "3",
        badge: "HEAD",
        tone: "text-easy-text border-easy/35 bg-easy/12",
      },
      { val: "2", badge: null, tone: "" },
      { val: "0", badge: null, tone: "" },
      {
        val: "-4",
        badge: "SLOW / FAST",
        tone: "text-accent-text border-accent/40 bg-accent/12",
      },
    ];

    return (
      <div className="flex-1 flex flex-col justify-between gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border text-xs font-mono">
          <span className="text-foreground font-semibold">Step 13 of 16</span>
          <span className="text-muted-fg">Playback speed 1x</span>
        </div>

        {/* Linked List Nodes with SVG Forward Connectors & Curved Cycle Back-Edge */}
        <div className="space-y-1.5">
          <div className="flex items-end justify-between gap-1 sm:gap-2 font-mono">
            {nodes.map((node, index) => (
              <React.Fragment key={node.val}>
                <div className="flex-1 min-w-0 space-y-1.5 text-center">
                  <div className="min-h-[22px] flex items-center justify-center">
                    {node.badge && (
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold truncate ${node.tone}`}
                      >
                        {node.badge}
                      </span>
                    )}
                  </div>
                  <div
                    className={`rounded-lg border py-2.5 text-sm font-bold ${
                      index === 3
                        ? "border-easy bg-background text-foreground"
                        : "border-border bg-background/70 text-foreground"
                    }`}
                  >
                    {node.val}
                  </div>
                </div>

                {index < nodes.length - 1 && (
                  <svg
                    viewBox="0 0 24 14"
                    className="w-4 sm:w-6 h-3.5 shrink-0 mb-3"
                    aria-hidden="true"
                  >
                    <line
                      x1="2"
                      y1="7"
                      x2="18"
                      y2="7"
                      stroke="var(--muted-fg)"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <polyline
                      points="14,3 19,7 14,11"
                      fill="none"
                      stroke="var(--muted-fg)"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Subtle Amber Cycle Back-Edge (-4 -> 2) */}
          <div className="relative h-10 w-full">
            <svg
              viewBox="0 0 400 40"
              className="w-full h-full overflow-visible"
              aria-label="Cycle edge connecting node -4 back to node 2"
            >
              <defs>
                <marker
                  id="switcher-cycle-arrow"
                  markerWidth="6"
                  markerHeight="6"
                  refX="5"
                  refY="3"
                  orient="auto"
                >
                  <polygon points="0 0, 6 3, 0 6" fill="var(--accent)" />
                </marker>
              </defs>
              <path
                d="M 358 2 C 358 34, 146 34, 146 6"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2"
                markerEnd="url(#switcher-cycle-arrow)"
              />
            </svg>
            <div className="text-center -mt-3 font-mono text-[11px] font-medium text-accent-text">
              cycle back-edge to 2
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-border space-y-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2 flex-1 rounded-full bg-easy" />
            <span className="h-2 flex-1 rounded-full bg-easy" />
            <span className="h-2 flex-1 rounded-full bg-border" />
            <span className="h-2 flex-1 rounded-full bg-accent" />
            <span className="h-2 flex-1 rounded-full bg-lc-blue" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-3 text-muted-fg">
              <span className="text-easy-text">Mutation</span>
              <span className="text-accent-text">Breakpoint</span>
              <span className="text-lc-blue">Return</span>
            </div>
            <span
              style={{
                color: "var(--inline-eval-true-fg)",
                backgroundColor: "var(--inline-eval-true-bg)",
                borderColor: "var(--inline-eval-true-border)",
              }}
              className="rounded border px-2 py-0.5 text-[11px] italic"
            >
              slow === fast evaluates true
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (featureId === "instrumented") {
    return (
      <div className="flex-1 flex flex-col justify-center divide-y divide-border font-mono text-xs">
        {[
          {
            step: "1. Parse",
            detail: "Strip TypeScript and transform AST loops in browser",
            status: "Babel",
            tone: "text-accent-text",
          },
          {
            step: "2. Wrap",
            detail: "Track heap reads and pointer reassignments with Proxy",
            status: "Proxy",
            tone: "text-easy-text",
          },
          {
            step: "3. Isolate",
            detail: "Execute safely inside a Web Worker with 2000ms guard",
            status: "Worker",
            tone: "text-lc-blue",
          },
          {
            step: "4. Snapshot",
            detail: "Store up to 1,000 full immutable frames for scrubbing",
            status: "Canvas",
            tone: "text-foreground",
          },
        ].map((row) => (
          <div
            key={row.step}
            className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
          >
            <div className="min-w-0">
              <span className="font-semibold text-foreground mr-2">
                {row.step}
              </span>
              <span className="font-sans text-muted-fg">{row.detail}</span>
            </div>
            <span className={`shrink-0 font-semibold ${row.tone}`}>
              {row.status}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (featureId === "workspace") {
    return (
      <div className="flex-1 flex flex-col justify-between gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border text-xs">
          <div className="flex flex-wrap items-center gap-3 font-sans text-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span>Run</span>
              <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] text-muted-fg">
                Ctrl+Enter
              </kbd>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span>Debug</span>
              <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] text-muted-fg">
                Ctrl+Shift+Enter
              </kbd>
            </span>
          </div>
          <span className="font-mono font-semibold text-easy-text">
            Accepted
          </span>
        </div>

        <div className="space-y-2.5 font-mono text-xs overflow-x-auto">
          <div className="text-muted-fg">Floating panels</div>
          <div className="flex flex-wrap gap-2">
            {[
              "Code Editor (C)",
              "Call Stack (S)",
              "Variables",
              "Hash Maps",
            ].map((panel) => (
              <span
                key={panel}
                className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground"
              >
                {panel}
              </span>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
          <span className="text-muted-fg">
            Testcases 1 to 4 with custom inputs
          </span>
          <span className="text-foreground font-semibold">
            Expected true, Actual true
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col justify-center gap-3 font-mono text-xs">
      <div className="rounded-lg border border-error-border bg-error-surface p-4 space-y-1.5 overflow-x-auto">
        <div className="font-sans text-xs font-semibold text-error-fg">
          Without visual debugging
        </div>
        <div className="text-foreground break-words">
          console.log(slow?.val, fast?.next?.val)
        </div>
        <div className="text-error-fg break-words">
          TypeError: Cannot read properties of null (reading next)
        </div>
      </div>

      <div className="rounded-lg border border-easy/40 bg-background p-4 space-y-1.5">
        <div className="font-sans text-xs font-semibold text-easy-text">
          In CodePrism
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-foreground">
          <span>SLOW at Node(-4), FAST at Node(-4)</span>
          <span className="text-easy-text font-semibold">
            Cycle confirmed at index 1
          </span>
        </div>
      </div>
    </div>
  );
}

export function FeatureSwitcher() {
  const [activeId, setActiveId] = useState<string>(FEATURES[0].id);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const activeFeature =
    FEATURES.find((item) => item.id === activeId) ?? FEATURES[0];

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

      {/* Desktop (1024px+): Asymmetric 35% left / 65% right switcher with stretched height alignment */}
      <div className="hidden lg:grid lg:grid-cols-[minmax(0,35%)_minmax(0,65%)] gap-8 items-stretch">
        <div className="divide-y divide-border border-y border-border min-w-0 flex flex-col justify-between">
          {FEATURES.map((item) => {
            const isSelected = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={`relative flex-1 w-full min-h-[44px] py-4 px-3.5 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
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

        <div className="h-full flex flex-col justify-between rounded-xl border border-border bg-panel p-6 min-w-0">
          <div className="mb-4 text-sm font-semibold text-foreground shrink-0">
            {activeFeature.title}
          </div>
          <FeatureVisualStage featureId={activeFeature.id} />
        </div>
      </div>

      {/* Mobile & Tablet (< 1024px): Expandable accordion showing visual directly under active row */}
      <div className="lg:hidden divide-y divide-border border-y border-border">
        {FEATURES.map((item) => {
          const isOpen = item.id === activeId;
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
                <div className="mb-4 rounded-xl border border-border bg-panel p-4 min-w-0">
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
