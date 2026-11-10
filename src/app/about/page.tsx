"use client";

import { Navbar } from "@/components/navbar/Navbar";
import {
  Activity,
  ArrowRight,
  Brain,
  CheckCircle2,
  Cpu,
  Eye,
  GitFork,
  ShieldAlert,
  XCircle,
  Zap,
} from "lucide-react";
import Link from "next/link";

export default function AboutPage() {
  const comparisons = [
    {
      overloadTitle: "Blind Pointer Guesswork",
      overloadDesc:
        "You hit a null pointer error with zero context, trying to mentally guess which node was disconnected.",
      clarityTitle: "See Your Pointers Move in Real Time",
      clarityDesc:
        "Every node, next reference, and pointer label is rendered live on an interactive graph canvas.",
    },
    {
      overloadTitle: "No More Console.log Spam",
      overloadDesc:
        "Drowning in terminal logs, printed memory addresses, and circular reference errors that freeze dev tools.",
      clarityTitle: "Step-by-Step Time Travel",
      clarityDesc:
        "Step forward or rewind line by line. Inspect exact pointer positions at every single assignment.",
    },
    {
      overloadTitle: "Infinite Loops Freeze Everything",
      overloadDesc:
        "An accidental tail-to-head cycle freezes your browser tab without showing where the loop actually started.",
      clarityTitle: "Instant Cycle Detection",
      clarityDesc:
        "Cycles are rendered with clear curved edges, warning badges, and hard step safety limits inside a Web Worker.",
    },
    {
      overloadTitle: "Mental Simulation Fatigue",
      overloadDesc:
        "Trying to juggle head, slow, and fast pointers in your head while tracking node mutations at 2 AM.",
      clarityTitle: "Automatic Pointer Tracking",
      clarityDesc:
        "Variables like head, slow, fast, curr, and prev are color-coded and tracked with zero extra code.",
    },
  ];

  const pillars = [
    {
      icon: Eye,
      title: "Live Graph Canvas",
      desc: "Transforms abstract memory references into an intuitive interactive graph with automatic layout, clear node states, and curved pointers.",
    },
    {
      icon: Cpu,
      title: "Isolated Web Worker",
      desc: "Your code executes in a sandboxed Web Worker thread. Infinite loops and long-running scripts will never freeze your browser UI.",
    },
    {
      icon: Activity,
      title: "Time-Travel Snapshots",
      desc: "Every assignment and loop iteration captures an immutable state snapshot. Rewind, pause, and replay your algorithms like a video.",
    },
    {
      icon: Brain,
      title: "Interview Pattern Mastery",
      desc: "Built specifically for essential Linked List patterns — fast & slow pointers, in-place reversal, cycle detection, and merge reordering.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col w-full max-w-full overflow-x-hidden bg-background text-foreground transition-colors duration-200">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-16">
        {/* 1. Header / Value Proposition */}
        <div className="text-center space-y-4 max-w-3xl mx-auto">
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground leading-tight">
            Don&apos;t Compile Code <br />
            <span className="text-accent">in Your Head.</span>
          </h1>

          <p className="text-sm sm:text-base text-muted leading-relaxed max-w-2xl mx-auto">
            Tracing linked list pointers mentally is exhausting. Stop guessing
            where pointers break or loops cycle — watch your code mutate nodes
            step by step with zero console.log spam.
          </p>
        </div>

        {/* 2. Side-by-Side: Blind Debugging vs. Visual Clarity */}
        <section className="mt-14 sm:mt-20">
          <div className="text-center mb-8 sm:mb-12">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">
              Blind Debugging <span className="text-muted">vs.</span> Visual
              Clarity
            </h2>
            <p className="text-xs sm:text-sm text-muted mt-1">
              Why traditional coding platforms feel frustrating and how visual
              execution fixes it.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {/* Left Card: Traditional Coding Platforms */}
            <div className="rounded-xl border border-red-500/20 bg-red-500/[0.03] p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2.5 pb-2 border-b border-red-500/15 text-red-500">
                <ShieldAlert className="h-5 w-5" />
                <h3 className="text-base font-bold">Debugging in the Dark</h3>
              </div>

              <div className="space-y-4">
                {comparisons.map((c, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs sm:text-sm font-semibold text-foreground">
                        {c.overloadTitle}
                      </h4>
                      <p className="text-xs text-muted mt-0.5 leading-relaxed">
                        {c.overloadDesc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Card: Visual Clarity */}
            <div className="rounded-xl border border-easy/30 bg-easy/[0.04] p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2.5 pb-2 border-b border-easy/20 text-easy">
                <Zap className="h-5 w-5" />
                <h3 className="text-base font-bold">
                  Debugging with CodePrism
                </h3>
              </div>

              <div className="space-y-4">
                {comparisons.map((c, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="h-4 w-4 text-easy shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs sm:text-sm font-semibold text-foreground">
                        {c.clarityTitle}
                      </h4>
                      <p className="text-xs text-muted mt-0.5 leading-relaxed">
                        {c.clarityDesc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Under the Hood: Four Engineering Pillars */}
        <section className="mt-16 sm:mt-24">
          <div className="text-center mb-8 sm:mb-12">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">
              How CodePrism Works Under the Hood
            </h2>
            <p className="text-xs sm:text-sm text-muted mt-1">
              Built on web workers, AST instrumentation, and deterministic proxy
              tracking.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {pillars.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-border bg-panel p-5 sm:p-6 hover:border-accent/40 transition-colors shadow-2xs group"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-background border border-border text-accent mb-4 group-hover:scale-105 transition-transform">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-foreground">
                    {pillar.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted mt-1.5 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Action / CTA */}
        <section className="mt-16 sm:mt-24 rounded-2xl border border-border bg-panel/70 p-6 sm:p-12 text-center relative overflow-hidden shadow-sm">
          <div className="relative z-10 max-w-xl mx-auto space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent border border-accent/20 mx-auto">
              <GitFork className="h-6 w-6 rotate-90" />
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
              Ready to See Your Code in Action?
            </h2>

            <p className="text-xs sm:text-sm text-muted">
              Pick any linked list problem and watch your pointer manipulations
              run with full visual clarity.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                href="/"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-easy hover:bg-easy/90 px-5 py-2.5 text-sm font-semibold text-background transition-all active:scale-95 shadow-sm"
              >
                <span>Browse Problem Library</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/workspace/middle-of-the-linked-list"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-panel-border hover:bg-panel-hover border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-all active:scale-95"
              >
                <span>Try Sandbox Demo</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
