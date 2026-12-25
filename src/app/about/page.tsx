"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  Code2,
  Cpu,
  GitFork,
  ShieldAlert,
  XCircle,
  Zap,
} from "lucide-react";
import { Navbar } from "@/components/navbar/Navbar";
import { SITE_LINKS } from "@/lib/config/site-links";

const COMPARISONS = [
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
] as const;

const ARCHITECTURE_STEPS = [
  {
    step: "01",
    icon: Code2,
    spec: "AST -> __trace()",
    title: "Babel AST Instrumentation",
    desc: "Parses your real JS/TS directly in the browser and injects lightweight trace hooks into loops and assignments with zero backend server.",
  },
  {
    step: "02",
    icon: Cpu,
    spec: "2000ms timeout guard",
    title: "Isolated Web Worker",
    desc: "Runs user code completely off the main UI thread with hard step and timeout guards so infinite loops never freeze your browser tab.",
  },
  {
    step: "03",
    icon: Activity,
    spec: "1,000 immutable frames",
    title: "Proxy Time-Travel Snapshots",
    desc: "Tracks heap mutations and pointer reassignments deterministically so you can scrub backward and forward like a video.",
  },
  {
    step: "04",
    icon: GitFork,
    spec: "Nodes, Cycles & Inline Eval",
    title: "Live Interactive Canvas",
    desc: "Turns memory references into curved back-edges, HEAD/SLOW/FAST badges, and inline variable values right on the executing line.",
  },
] as const;

interface FaqItem {
  id: string;
  question: string;
  answer: React.ReactNode;
}

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: "free-and-account",
    question: "Is CodePrism free, and do I need to create an account?",
    answer:
      "Yes, CodePrism is completely free to use during beta and requires no sign-up or login. Open any problem and start debugging immediately.",
  },
  {
    id: "code-privacy",
    question: "Does my code get sent to a server when I run it?",
    answer:
      "No. Your JavaScript and TypeScript code is compiled and executed 100% locally inside your browser using an isolated Web Worker. Your code never leaves your device.",
  },
  {
    id: "infinite-loop",
    question: "What happens if I accidentally write an infinite loop?",
    answer:
      "Your browser tab will stay safe. CodePrism runs your code off the main thread with a 2-second timeout and a 1,000-frame snapshot cap, stopping runaway loops automatically.",
  },
  {
    id: "languages-and-topics",
    question: "Which languages and DSA topics are available right now?",
    answer:
      "JavaScript and TypeScript work today across 8 full Fast & Slow Pointer visualizers (linked lists, cycle detection, pointer badges) and 21 runnable Arrays & Kadane's problems with breakpoints and call stack inspection. Sliding Window, Trees, Graphs, and Structured Roadmaps are next.",
  },
  {
    id: "local-storage",
    question: "Where are my solved problems, drafts, and theme settings stored?",
    answer:
      "Everything is saved locally in your browser's localStorage. You can inspect or clear all saved data anytime from the Settings page.",
  },
  {
    id: "contribute-or-report",
    question: "How can I suggest a problem, report a bug, or contribute?",
    answer: (
      <>
        Use the{" "}
        <Link
          href="/contact"
          className="text-foreground font-semibold underline underline-offset-4 hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
        >
          Contact page
        </Link>{" "}
        (pre-filled topics for Bug Report or Problem Request) or open an issue
        directly on GitHub at{" "}
        <a
          href={SITE_LINKS.githubRepo}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-xs text-foreground underline underline-offset-4 hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
        >
          github.com/LuckyLongre123/code-prism
        </a>
        .
      </>
    ),
  },
];

export default function AboutPage() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  return (
    <div className="min-h-screen flex flex-col w-full bg-background text-foreground">
      <Navbar />

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-8 sm:px-6 lg:px-8 sm:py-14 space-y-14 sm:space-y-20">
        {/* 1. Header / Value Proposition */}
        <header className="max-w-3xl space-y-4">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground leading-tight break-words min-w-0">
            Don&apos;t compile code in your head.
          </h1>

          <p className="text-sm sm:text-base text-muted-fg leading-relaxed max-w-2xl">
            Tracing pointers, array windows, and call stacks mentally is
            exhausting. Watch your real JavaScript and TypeScript mutate nodes,
            detect cycles, and rewind execution step by step with zero
            console.log spam.
          </p>
        </header>

        {/* 2. Side-by-Side: Blind Debugging vs. Visual Clarity */}
        <section aria-labelledby="comparison-heading" className="space-y-6">
          <div className="space-y-1.5">
            <h2
              id="comparison-heading"
              className="text-xl sm:text-2xl font-bold tracking-tight text-foreground"
            >
              Blind debugging vs. visual clarity
            </h2>
            <p className="text-xs sm:text-sm text-muted-fg">
              Why dry-running code in logs slows you down and how live execution
              fixes it.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {/* Left Card: Blind Debugging */}
            <div className="rounded-xl border border-error-border bg-error-surface/50 p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-error-border text-error-fg">
                <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                <h3 className="text-base font-bold">Debugging in the Dark</h3>
              </div>

              <div className="space-y-4">
                {COMPARISONS.map((c) => (
                  <div key={c.overloadTitle} className="flex items-start gap-3">
                    <XCircle
                      className="h-4 w-4 text-error-fg shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <h4 className="text-xs sm:text-sm font-semibold text-foreground">
                        {c.overloadTitle}
                      </h4>
                      <p className="text-xs text-muted-fg mt-0.5 leading-relaxed">
                        {c.overloadDesc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Card: Visual Clarity */}
            <div className="rounded-xl border border-easy/35 bg-easy/[0.06] p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-easy/25 text-easy-text">
                <Zap className="h-5 w-5 shrink-0" aria-hidden="true" />
                <h3 className="text-base font-bold">
                  Debugging with CodePrism
                </h3>
              </div>

              <div className="space-y-4">
                {COMPARISONS.map((c) => (
                  <div key={c.clarityTitle} className="flex items-start gap-3">
                    <CheckCircle2
                      className="h-4 w-4 text-easy-text shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <h4 className="text-xs sm:text-sm font-semibold text-foreground">
                        {c.clarityTitle}
                      </h4>
                      <p className="text-xs text-muted-fg mt-0.5 leading-relaxed">
                        {c.clarityDesc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Under the Hood: 2x2 Architectural Grid */}
        <section aria-labelledby="architecture-heading" className="space-y-6">
          <div className="space-y-1.5">
            <h2
              id="architecture-heading"
              className="text-xl sm:text-2xl font-bold tracking-tight text-foreground"
            >
              How CodePrism works under the hood
            </h2>
            <p className="text-xs sm:text-sm text-muted-fg">
              Four browser-native layers turn ordinary algorithms into
              scrubbable visual execution.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ARCHITECTURE_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-xl border border-border bg-panel p-5 sm:p-6 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold tabular-nums text-accent-text">
                        {item.step}
                      </span>
                      <Icon
                        className="h-4 w-4 text-muted-fg shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                    <span className="rounded-md border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] text-muted-fg">
                      {item.spec}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-sm sm:text-base font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-muted-fg leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Accessible Accordion FAQ */}
        <section aria-labelledby="faq-heading" className="space-y-6">
          <div className="space-y-1.5">
            <h2
              id="faq-heading"
              className="text-xl sm:text-2xl font-bold tracking-tight text-foreground"
            >
              Frequently asked questions
            </h2>
            <p className="text-xs sm:text-sm text-muted-fg">
              Quick answers about how CodePrism runs, saves data, and handles
              your code.
            </p>
          </div>

          <div className="divide-y divide-border border-y border-border">
            {FAQ_ITEMS.map((faq) => {
              const isOpen = openFaqId === faq.id;
              const buttonId = `faq-button-${faq.id}`;
              const panelId = `faq-panel-${faq.id}`;

              return (
                <div key={faq.id} className="min-w-0">
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="w-full min-h-[44px] py-4 px-2 -mx-2 flex items-center justify-between gap-4 text-left rounded-md hover:bg-panel/60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span className="text-sm sm:text-base font-semibold text-foreground">
                      {faq.question}
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`h-4 w-4 shrink-0 text-muted transition-transform duration-150 ${
                        isOpen ? "rotate-180 text-foreground" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, y: -4 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.16 }
                      }
                      className="pb-4 pr-6"
                    >
                      <p className="text-xs sm:text-sm text-muted-fg leading-relaxed max-w-3xl">
                        {faq.answer}
                      </p>
                    </motion.div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. Clean Bottom CTA Band */}
        <section
          aria-labelledby="about-cta-heading"
          className="border-t border-border pt-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        >
          <div className="space-y-1 min-w-0">
            <h2
              id="about-cta-heading"
              className="text-xl sm:text-2xl font-bold tracking-tight text-foreground"
            >
              Ready to see your code in action?
            </h2>
            <p className="text-xs sm:text-sm text-muted-fg">
              Pick any problem and trace your pointers, cycles, and call stacks
              step by step.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <Link
              href="/problems"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-accent hover:bg-accent-hover px-5 py-2.5 text-sm font-semibold text-accent-fg transition-[transform,opacity] duration-150 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Browse problem library
            </Link>
            <Link
              href="/workspace/linked-list-cycle"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border bg-panel hover:bg-panel-hover px-5 py-2.5 text-sm font-semibold text-foreground transition-[transform,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Try Linked List Cycle
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
