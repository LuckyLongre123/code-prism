"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { SITE_LINKS } from "@/lib/config/site-links";

export interface FaqItem {
  id: string;
  question: string;
  answer: React.ReactNode;
}

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: "free-and-account",
    question: "Is CodePrism free, and do I need to create an account?",
    answer: (
      <>
        Yes, CodePrism is{" "}
        <strong className="font-semibold text-foreground">
          completely free
        </strong>{" "}
        to use during beta and requires{" "}
        <strong className="font-semibold text-foreground">
          no sign-up or login
        </strong>
        . Open any problem and start debugging immediately.
      </>
    ),
  },
  {
    id: "code-privacy",
    question: "Does my code get sent to a server when I run it?",
    answer: (
      <>
        No. Your JavaScript and TypeScript code is compiled and executed{" "}
        <strong className="font-semibold text-foreground">
          100% locally in your browser
        </strong>{" "}
        using an isolated Web Worker. Your code never leaves your device.
      </>
    ),
  },
  {
    id: "infinite-loop",
    question: "What happens if I accidentally write an infinite loop?",
    answer: (
      <>
        Your browser tab will stay safe. CodePrism runs your code off the main
        thread with a{" "}
        <strong className="font-semibold text-foreground">
          2-second timeout
        </strong>{" "}
        and a{" "}
        <strong className="font-semibold text-foreground">
          1,000-frame snapshot cap
        </strong>
        , stopping runaway loops automatically.
      </>
    ),
  },
  {
    id: "languages-and-topics",
    question: "Which languages and DSA topics are available right now?",
    answer: (
      <>
        <strong className="font-semibold text-foreground">
          JavaScript and TypeScript
        </strong>{" "}
        work today across{" "}
        <strong className="font-semibold text-foreground">
          8 full Fast &amp; Slow Pointer visualizers
        </strong>{" "}
        (linked lists, cycle detection, pointer badges) and{" "}
        <strong className="font-semibold text-foreground">
          21 runnable Arrays &amp; Kadane&apos;s problems
        </strong>{" "}
        with breakpoints and call stack inspection. Sliding Window, Trees,
        Graphs, and Structured Roadmaps are next.
      </>
    ),
  },
  {
    id: "local-storage",
    question: "Where are my solved problems, drafts, and theme settings stored?",
    answer: (
      <>
        Everything is saved locally in your browser&apos;s{" "}
        <strong className="font-semibold text-foreground font-mono text-[13px]">
          localStorage
        </strong>
        . You can inspect or clear all saved data anytime from the{" "}
        <Link
          href="/settings"
          className="font-semibold text-foreground underline underline-offset-4 hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
        >
          Settings page
        </Link>
        .
      </>
    ),
  },
  {
    id: "contribute-or-report",
    question: "How can I suggest a problem, report a bug, or contribute?",
    answer: (
      <>
        Use the{" "}
        <Link
          href="/contact"
          className="font-semibold text-foreground underline underline-offset-4 hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
        >
          Contact page
        </Link>{" "}
        (pre-filled topics for Bug Report or Problem Request) or open an issue
        directly on GitHub at{" "}
        <a
          href={SITE_LINKS.githubRepo}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-[13px] font-semibold text-foreground underline underline-offset-4 hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
        >
          github.com/LuckyLongre123/code-prism
        </a>
        .
      </>
    ),
  },
];

export function AboutFaq() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [openIds, setOpenIds] = useState<Set<string>>(
    () => new Set([FAQ_ITEMS[0].id]),
  );

  const toggleFaq = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <section
      aria-labelledby="faq-heading"
      className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
    >
      {/* Left Sticky Header Column */}
      <div className="lg:col-span-4 lg:sticky lg:top-28 space-y-2.5 min-w-0">
        <h2
          id="faq-heading"
          className="text-xl sm:text-2xl font-bold tracking-tight text-foreground"
        >
          Frequently asked questions
        </h2>
        <p className="text-xs sm:text-sm text-muted-fg leading-relaxed">
          Quick answers about how CodePrism runs, saves data, and handles your
          code.
        </p>
        <p className="pt-1 text-xs sm:text-sm text-muted-fg">
          Still have a question?{" "}
          <Link
            href="/contact"
            className="font-semibold text-foreground underline underline-offset-4 hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
          >
            Reach out via Contact
          </Link>
        </p>
      </div>

      {/* Right Multi-Open Accordion Column (Zero Outer Card) */}
      <div className="lg:col-span-8 min-w-0 space-y-2">
        {FAQ_ITEMS.map((faq) => {
          const isOpen = openIds.has(faq.id);
          const buttonId = `faq-button-${faq.id}`;
          const panelId = `faq-panel-${faq.id}`;

          return (
            <div
              key={faq.id}
              className={`relative min-w-0 border transition-opacity ${
                isOpen
                  ? "rounded-xl border-border bg-panel overflow-hidden"
                  : "border-transparent border-b-border"
              }`}
            >
              {isOpen && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-0.5 bg-accent"
                />
              )}

              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleFaq(faq.id)}
                className={`w-full min-h-[44px] px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${
                  isOpen ? "" : "rounded-lg hover:bg-panel/40"
                }`}
              >
                <span className="text-sm sm:text-base font-semibold text-foreground leading-snug">
                  {faq.question}
                </span>
                <span
                  aria-hidden="true"
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${
                    isOpen
                      ? "border-accent/40 bg-accent/12 text-accent-text"
                      : "border-border bg-panel/60 text-muted-fg"
                  }`}
                >
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-150 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </span>
              </button>

              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    prefersReducedMotion ? { duration: 0 } : { duration: 0.16 }
                  }
                  className="-mt-1.5 px-5 pb-5 pr-12"
                >
                  <p className="text-sm sm:text-[15px] text-muted-fg leading-relaxed">
                    {faq.answer}
                  </p>
                </motion.div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
