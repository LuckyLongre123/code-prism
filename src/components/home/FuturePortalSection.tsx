"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUp,
  Bell,
  Check,
  ChevronDown,
  Cpu,
  GitFork,
  Loader2,
  Route,
} from "lucide-react";
import {
  DEFAULT_PORTAL_OPTION_ID,
  PORTAL_VOTE_OPTIONS,
  PortalOptionCounts,
  PortalOptionId,
  createEmptyOptionCounts,
  getPortalOptionLabel,
  isValidPortalOption,
  normalizePortalOption,
} from "@/lib/portal/portal-options";
import { safeLocalStorage } from "@/lib/storage/safe-storage";

const PORTAL_VOTED_STORAGE_KEY = "codeprism_portal_voted";
const PORTAL_OPTION_STORAGE_KEY = "codeprism_portal_option";

const ACCORDION_PILLARS = [
  {
    id: "canvases",
    title: "Visual Pattern Canvases",
    subtitle: "Sliding Window, Trees, Recursion & Graphs visualizers.",
    expanded:
      "Watch Sliding Window bounds expand and shrink on arrays, inspect live Binary Tree and Recursion call stacks, and trace Graph BFS/DFS traversals step by step—no paper dry-runs needed.",
    icon: GitFork,
    iconTone: "text-easy-text",
  },
  {
    id: "roadmaps",
    title: "Structured DSA Roadmaps",
    subtitle: "Organize prep by Phases, Topics & Subtopics.",
    expanded:
      "Build and follow a structured roadmap split into Phases, Topics, and Subtopics. Track real mastery from solutions you actually traced and debugged, not empty checkboxes.",
    icon: Route,
    iconTone: "text-accent-text",
  },
  {
    id: "ai-assistant",
    title: "AI Study & Debug Assistant",
    subtitle: "Future AI help grounded in your live execution trace.",
    expanded:
      "Instead of spoiling answers with full code dumps, AI will read your exact step trace to explain why a pointer or condition failed, suggest weak subtopics next, and generate custom edge-case tests.",
    icon: Cpu,
    iconTone: "text-lc-blue",
  },
] as const;

export function FuturePortalSection() {
  const prefersReducedMotion = Boolean(useReducedMotion());

  const [expandedPillarId, setExpandedPillarId] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [optionCounts, setOptionCounts] = useState<PortalOptionCounts>(
    createEmptyOptionCounts,
  );
  const [selectedOption, setSelectedOption] = useState<PortalOptionId>(
    DEFAULT_PORTAL_OPTION_ID,
  );
  const [hasVoted, setHasVoted] = useState<boolean>(false);
  const [isVoting, setIsVoting] = useState<boolean>(false);
  const [voteError, setVoteError] = useState<string | null>(null);

  const [waitlistEmail, setWaitlistEmail] = useState<string>("");
  const [isSubmittingEmail, setIsSubmittingEmail] = useState<boolean>(false);
  const [emailSubmitted, setEmailSubmitted] = useState<boolean>(false);
  const [emailError, setEmailError] = useState<string | null>(null);

  useEffect(() => {
    const localVoted =
      safeLocalStorage.getItem(PORTAL_VOTED_STORAGE_KEY) === "1";
    const localOption = safeLocalStorage.getItem(PORTAL_OPTION_STORAGE_KEY);
    if (localVoted) {
      setHasVoted(true);
    }
    if (isValidPortalOption(localOption)) {
      setSelectedOption(localOption);
    } else {
      setSelectedOption(DEFAULT_PORTAL_OPTION_ID);
      if (localOption !== null) {
        safeLocalStorage.setItem(
          PORTAL_OPTION_STORAGE_KEY,
          DEFAULT_PORTAL_OPTION_ID,
        );
      }
    }

    let cancelled = false;
    fetch("/api/portal-interest", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (typeof data.total === "number") {
          setTotalCount(data.total);
        }
        if (data.options && typeof data.options === "object") {
          setOptionCounts((prev) => ({
            ...prev,
            ...data.options,
          }));
        }
        if (data.alreadyVoted) {
          setHasVoted(true);
          safeLocalStorage.setItem(PORTAL_VOTED_STORAGE_KEY, "1");
          if (isValidPortalOption(data.votedOption)) {
            setSelectedOption(data.votedOption);
            safeLocalStorage.setItem(PORTAL_OPTION_STORAGE_KEY, data.votedOption);
          }
        }
      })
      .catch(() => {
        // Keep honest 0 baseline if offline
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectOption = (optionId: PortalOptionId) => {
    setSelectedOption(optionId);
    safeLocalStorage.setItem(PORTAL_OPTION_STORAGE_KEY, optionId);
  };

  // Instant 0ms optimistic vote update with clean rollback on API failure
  const handleVote = async () => {
    if (hasVoted || isVoting) return;
    setVoteError(null);

    const prevTotal = totalCount;
    const prevOptions = { ...optionCounts };
    const prevVoted = hasVoted;
    const optionAtClick = normalizePortalOption(selectedOption);

    setHasVoted(true);
    setTotalCount(prevTotal + 1);
    setOptionCounts({
      ...prevOptions,
      [optionAtClick]: (prevOptions[optionAtClick] ?? 0) + 1,
    });
    safeLocalStorage.setItem(PORTAL_VOTED_STORAGE_KEY, "1");
    safeLocalStorage.setItem(PORTAL_OPTION_STORAGE_KEY, optionAtClick);

    setIsVoting(true);
    try {
      const res = await fetch("/api/portal-interest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ option: optionAtClick }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || typeof data.total !== "number") {
        throw new Error("Vote request failed");
      }

      setTotalCount(data.total);
      if (data.options && typeof data.options === "object") {
        setOptionCounts((prev) => ({
          ...prev,
          ...data.options,
        }));
      }
    } catch {
      // Roll back optimistic increment cleanly on failure
      setHasVoted(prevVoted);
      setTotalCount(prevTotal);
      setOptionCounts(prevOptions);
      safeLocalStorage.removeItem(PORTAL_VOTED_STORAGE_KEY);
      setVoteError("Could not record your vote right now. Please try again.");
    } finally {
      setIsVoting(false);
    }
  };

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);

    const trimmed = waitlistEmail.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmed || !emailRegex.test(trimmed)) {
      setEmailError("Please enter a valid email address.");
      return;
    }

    const safeOptionId = normalizePortalOption(selectedOption);
    const safeOptionLabel = getPortalOptionLabel(safeOptionId);

    setIsSubmittingEmail(true);
    try {
      const [res] = await Promise.all([
        fetch("/api/portal-waitlist", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            email: trimmed,
            option: safeOptionId,
          }),
        }),
        new Promise<void>((resolve) => setTimeout(resolve, 300)),
      ]);
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setEmailError(data?.error || "Unable to save your email right now.");
        return;
      }

      // Trigger non-blocking browser Web3Forms notification ONLY for genuinely new emails
      const web3Key = process.env.NEXT_PUBLIC_WEB3FORMS_KEY?.trim();
      if (data.isNew === true && web3Key) {
        try {
          void fetch("https://api.web3forms.com/submit", {
            method: "POST",
            keepalive: true,
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              access_key: web3Key,
              subject: `[CodePrism] Study Portal Waitlist — ${safeOptionLabel}`,
              from_name: "CodePrism Waitlist",
              email: trimmed,
              option: safeOptionLabel,
              botcheck: false,
            }),
          }).catch((err) => {
            console.error(
              "[portal-waitlist] Background Web3Forms delivery error:",
              err,
            );
          });
        } catch (err) {
          console.error(
            "[portal-waitlist] Failed to dispatch Web3Forms notification:",
            err,
          );
        }
      }

      setWaitlistEmail("");
      setEmailSubmitted(true);
    } catch {
      setEmailError("Network error while saving your email. Please try again.");
    } finally {
      setIsSubmittingEmail(false);
    }
  };

  return (
    <section
      aria-labelledby="portal-vision-heading"
      className="mx-auto w-full max-w-[1120px] px-4 sm:px-6 lg:px-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Expandable Accordion Pillars */}
        <div className="lg:col-span-7 space-y-5 min-w-0">
          <div className="space-y-2">
            <h2
              id="portal-vision-heading"
              className="text-xl sm:text-2xl font-bold tracking-tight text-foreground break-words min-w-0"
            >
              Next: A complete visual DSA study portal.
            </h2>
            <p className="text-xs sm:text-sm text-muted-fg leading-relaxed">
              Expanding from single visualizers into a structured, visual DSA prep workspace in your browser.
            </p>
          </div>

          <div className="divide-y divide-border border-y border-border">
            {ACCORDION_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              const isExpanded = expandedPillarId === pillar.id;
              return (
                <div key={pillar.id} className="min-w-0">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpandedPillarId(isExpanded ? null : pillar.id)
                    }
                    className="w-full min-h-[44px] py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-panel/40 px-2 -mx-2 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-panel ${pillar.iconTone}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-semibold text-foreground">
                          {pillar.title}
                        </div>
                        <div className="text-xs sm:text-sm text-muted-fg leading-relaxed">
                          {pillar.subtitle}
                        </div>
                      </div>
                    </div>
                    <ChevronDown
                      aria-hidden="true"
                      className={`h-4 w-4 shrink-0 text-muted transition-transform duration-150 ${
                        isExpanded ? "rotate-180 text-foreground" : ""
                      }`}
                    />
                  </button>

                  {isExpanded && (
                    <motion.div
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, y: -4 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.16 }
                      }
                      className="pb-4 pl-[50px] pr-2"
                    >
                      <p className="text-xs sm:text-sm text-muted-fg leading-relaxed">
                        {pillar.expanded}
                      </p>
                    </motion.div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Vote & Waitlist Card */}
        <div className="lg:col-span-5 rounded-xl border border-border bg-panel overflow-hidden min-w-0">
          <div
            aria-hidden="true"
            className="h-0.5 w-full"
            style={{
              backgroundImage:
                "linear-gradient(90deg, var(--accent), var(--easy))",
            }}
          />

          <div className="p-5 sm:p-6 space-y-4">
            {/* Header Row with Always-Visible Live Total Badge */}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-base font-semibold text-foreground">
                  Vote for what ships next
                </span>
                <span className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-foreground">
                  {totalCount} interested
                </span>
              </div>
              <p className="text-xs sm:text-sm text-muted-fg">
                Pick the feature you want first and add your vote.
              </p>
            </div>

            {/* 4 Selectable Pattern Rows with Live Per-Option Counts & Proportional Bar */}
            <div
              className="space-y-2"
              role="radiogroup"
              aria-label="Select priority feature"
            >
              {PORTAL_VOTE_OPTIONS.map((option) => {
                const isSelected = selectedOption === option.id;
                const optCount = optionCounts[option.id] ?? 0;
                const share =
                  totalCount > 0 ? Math.min(1, optCount / totalCount) : 0;

                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectOption(option.id)}
                    className={`relative w-full min-h-[44px] rounded-lg border px-3.5 py-2.5 text-left overflow-hidden transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      isSelected
                        ? "border-accent/65 bg-background text-foreground"
                        : "border-border bg-background/60 text-muted-fg hover:bg-panel-hover/60 hover:text-foreground"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      style={{ transform: `scaleX(${share})` }}
                      className={`pointer-events-none absolute inset-0 origin-left transition-transform duration-200 ${
                        isSelected ? "bg-accent/12" : "bg-easy/10"
                      }`}
                    />
                    <span className="relative z-10 flex items-center justify-between gap-3">
                      <span
                        className={`text-xs sm:text-sm ${
                          isSelected
                            ? "font-semibold text-foreground"
                            : "font-medium"
                        }`}
                      >
                        {option.label}
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                        {optCount}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Primary Optimistic Vote Button */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleVote}
                disabled={hasVoted}
                aria-pressed={hasVoted}
                className={`w-full inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-[transform,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  hasVoted
                    ? "border border-easy/45 bg-easy/12 text-easy-text cursor-default"
                    : "bg-accent hover:bg-accent-hover text-accent-fg cursor-pointer active:scale-[0.99]"
                }`}
              >
                {hasVoted ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Voted — Counted you in</span>
                  </>
                ) : (
                  <>
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    <span>I want this</span>
                  </>
                )}
              </button>

              {voteError && (
                <p role="alert" className="text-xs text-error-fg">
                  {voteError}
                </p>
              )}
            </div>

            {/* Unified Single-Frame Notify Me Bar */}
            <div className="pt-3 border-t border-border">
              {emailSubmitted ? (
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    prefersReducedMotion ? { duration: 0 } : { duration: 0.16 }
                  }
                  className="rounded-lg border border-easy/40 bg-easy/12 px-3.5 py-2.5 text-xs font-medium text-easy-text"
                >
                  You are on the list — one email when it launches.
                </motion.div>
              ) : (
                <form
                  onSubmit={handleWaitlistSubmit}
                  noValidate
                  className="space-y-1.5"
                >
                  <label
                    htmlFor="portal-waitlist-email"
                    className="block text-xs text-muted-fg"
                  >
                    Launch email (optional)
                  </label>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <input
                      id="portal-waitlist-email"
                      type="email"
                      disabled={isSubmittingEmail}
                      placeholder="you@domain.com"
                      value={waitlistEmail}
                      onChange={(e) => setWaitlistEmail(e.target.value)}
                      className={`min-h-[44px] flex-1 min-w-0 rounded-lg border bg-background px-3.5 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60 ${
                        hasVoted ? "border-easy/45" : "border-border"
                      }`}
                    />
                    <button
                      type="submit"
                      disabled={isSubmittingEmail}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg border border-foreground/20 bg-background hover:bg-panel-hover px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap text-foreground transition-[transform,opacity] duration-150 cursor-pointer active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {isSubmittingEmail ? (
                        <>
                          <Loader2
                            aria-hidden="true"
                            className={`h-4 w-4 shrink-0 ${
                              prefersReducedMotion ? "" : "animate-spin"
                            }`}
                          />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Bell aria-hidden="true" className="h-4 w-4 shrink-0" />
                          <span>Notify me</span>
                        </>
                      )}
                    </button>
                  </div>
                  {emailError && (
                    <p role="alert" className="text-xs text-error-fg">
                      {emailError}
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
