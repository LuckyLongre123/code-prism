"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  Bug,
  CheckCircle2,
  Code2,
  Heart,
  HelpCircle,
  Lightbulb,
  Loader2,
  Mail,
  MessageSquare,
  Send,
} from "lucide-react";
import { SITE_LINKS } from "@/lib/config/site-links";

/**
 * Contact channels derived from shared site links configuration.
 */
export const CONTACT_CONFIG = {
  email: SITE_LINKS.supportEmail,
  githubIssuesUrl: SITE_LINKS.githubIssues,
  githubRepoUrl: SITE_LINKS.githubRepo,
} as const;

export type TopicCategory = "feature" | "bug" | "problem" | "feedback" | "other";

export const TOPIC_OPTIONS: ReadonlyArray<{
  id: TopicCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "feature", label: "Feature Request", icon: Lightbulb },
  { id: "bug", label: "Bug Report", icon: Bug },
  { id: "problem", label: "Problem Request", icon: MessageSquare },
  { id: "feedback", label: "General Feedback", icon: Heart },
  { id: "other", label: "Other", icon: HelpCircle },
];

const VALID_TOPICS = new Set<TopicCategory>([
  "feature",
  "bug",
  "problem",
  "feedback",
  "other",
]);

export function resolveInitialTopic(rawTopic?: string | null): TopicCategory {
  if (!rawTopic) return "feature";
  const normalized = rawTopic.trim().toLowerCase() as TopicCategory;
  return VALID_TOPICS.has(normalized) ? normalized : "feature";
}

export function ContactContent() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const searchParams = useSearchParams();
  const topicParam = searchParams.get("topic");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState<TopicCategory>(() =>
    resolveInitialTopic(topicParam),
  );
  const [message, setMessage] = useState("");
  const [botcheck, setBotcheck] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (topicParam) {
      setCategory(resolveInitialTopic(topicParam));
    }
  }, [topicParam]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setErrorMessage("Please fill out your name, email, and message.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    const accessKey = process.env.NEXT_PUBLIC_WEB3FORMS_KEY?.trim();
    if (!accessKey) {
      setErrorMessage(
        "Email delivery is not configured yet (missing NEXT_PUBLIC_WEB3FORMS_KEY). Please reach out via Direct Email or GitHub Issues.",
      );
      return;
    }

    const selectedTopicLabel =
      TOPIC_OPTIONS.find((item) => item.id === category)?.label ?? category;

    setIsSubmitting(true);
    try {
      try {
        void fetch("https://api.web3forms.com/submit", {
          method: "POST",
          keepalive: true,
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            access_key: accessKey,
            subject: `[CodePrism] ${selectedTopicLabel} from ${trimmedName}`,
            from_name: "CodePrism Contact Form",
            name: trimmedName,
            email: trimmedEmail,
            topic: category,
            message: trimmedMessage,
            botcheck,
          }),
        })
          .then(async (response) => {
            if (!response.ok) {
              const errData = await response.json().catch(() => null);
              console.error(
                "[contact] Background Web3Forms delivery error:",
                response.status,
                errData,
              );
            }
          })
          .catch((error) => {
            console.error(
              "[contact] Background Web3Forms network failure:",
              error,
            );
          });
      } catch (error) {
        console.error(
          "[contact] Failed to dispatch Web3Forms background request:",
          error,
        );
      }

      await new Promise((r) => setTimeout(r, 300));

      setName("");
      setEmail("");
      setMessage("");
      setBotcheck(false);
      setIsSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setName("");
    setEmail("");
    setMessage("");
    setBotcheck(false);
    setErrorMessage(null);
    setIsSubmitted(false);
  };

  return (
    <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Main Form Panel */}
      <div className="md:col-span-2 rounded-xl border border-border bg-panel p-5 sm:p-7 min-w-0">
        {isSubmitted ? (
          <div className="flex flex-col items-center justify-center text-center py-12 space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-easy/12 text-easy-text border border-easy/30">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Message sent</h2>
            <p className="text-xs sm:text-sm text-muted-fg max-w-md leading-relaxed">
              Thanks for reaching out. We read every note and will reply to your
              email soon.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border bg-background hover:bg-panel-hover px-4 py-2 text-xs font-semibold text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Send another message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4 sm:space-y-5">
            {/* Hidden Honeypot Anti-Spam Field */}
            <input
              type="checkbox"
              name="botcheck"
              checked={botcheck}
              onChange={(e) => setBotcheck(e.target.checked)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
            />

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-error-border bg-error-surface px-3.5 py-2.5 text-xs text-error-fg"
              >
                <AlertCircle
                  className="h-4 w-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span className="leading-relaxed">{errorMessage}</span>
              </div>
            )}

            {/* Name & Email Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 min-w-0">
                <label
                  htmlFor="contact-name"
                  className="block text-xs font-medium text-foreground"
                >
                  Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/70 focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent transition-colors"
                />
              </div>

              <div className="space-y-1.5 min-w-0">
                <label
                  htmlFor="contact-email"
                  className="block text-xs font-medium text-foreground"
                >
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  placeholder="you@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/70 focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent transition-colors"
                />
              </div>
            </div>

            {/* Topic Pill Selectors */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-foreground">
                What is this about?
              </span>
              <div
                className="flex flex-wrap gap-2 pt-0.5"
                role="group"
                aria-label="Contact topic"
              >
                {TOPIC_OPTIONS.map((item) => {
                  const Icon = item.icon;
                  const isSelected = category === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setCategory(item.id)}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        isSelected
                          ? "bg-easy/12 border-easy/40 text-easy-text font-semibold"
                          : "bg-background border-border text-muted-fg hover:text-foreground hover:bg-panel-hover"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Message Textarea */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-medium text-foreground"
                >
                  Message
                </label>
                <span className="text-[11px] text-muted font-mono tabular-nums">
                  {message.length} / 1000
                </span>
              </div>
              <textarea
                id="contact-message"
                required
                maxLength={1000}
                rows={5}
                placeholder="Tell us what's on your mind — whether it's a bug, a problem suggestion, or thoughts on the visualizer..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-md border border-border bg-background p-3 text-sm text-foreground placeholder:text-muted/70 focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent transition-colors"
              />
            </div>

            {/* Primary Amber Submit CTA */}
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-accent hover:bg-accent-hover px-4 py-2.5 text-sm font-semibold text-accent-fg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                isSubmitting ? "opacity-75 cursor-not-allowed" : ""
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className={`h-4 w-4 ${
                      prefersReducedMotion ? "" : "animate-spin"
                    }`}
                    aria-hidden="true"
                  />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Send Message</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* Sidebar: Hairline-divided Other Channels + Neutral Tip Box */}
      <div className="space-y-4 min-w-0">
        <div className="rounded-xl border border-border bg-panel p-5 space-y-3">
          <h2 className="text-sm font-bold text-foreground">Other Channels</h2>

          <div className="divide-y divide-border border-t border-border">
            <a
              href={CONTACT_CONFIG.githubIssuesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] items-center gap-3 py-3 px-2 -mx-2 rounded-md hover:bg-panel-hover transition-colors group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <svg
                className="h-4 w-4 fill-current text-muted-fg group-hover:text-foreground shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                />
              </svg>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-foreground group-hover:text-accent-text transition-colors">
                  GitHub Issues
                </div>
                <div className="text-[11px] text-muted truncate">
                  Open-source bug tracking
                </div>
              </div>
            </a>

            <a
              href={`mailto:${CONTACT_CONFIG.email}`}
              className="flex min-h-[44px] items-center gap-3 py-3 px-2 -mx-2 rounded-md hover:bg-panel-hover transition-colors group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Mail
                className="h-4 w-4 text-accent-text shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-foreground group-hover:text-accent-text transition-colors">
                  Direct Email
                </div>
                <div className="text-[11px] text-muted truncate">
                  {CONTACT_CONFIG.email}
                </div>
              </div>
            </a>
          </div>
        </div>

        {/* Contributing Problems Box */}
        <div className="rounded-xl border border-border bg-panel p-4 text-xs text-muted-fg leading-relaxed">
          <div className="flex items-center gap-1.5 font-semibold text-foreground mb-1">
            <Code2 className="h-3.5 w-3.5 text-muted-fg shrink-0" aria-hidden="true" />
            <span>Contributing Problems</span>
          </div>
          Want to add a new problem to the visualizer? You can use the{" "}
          <code className="font-mono text-accent-text">
            scripts/add-problem.js
          </code>{" "}
          generator or{" "}
          <a
            href={CONTACT_CONFIG.githubIssuesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground underline underline-offset-4 hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
          >
            open an issue on GitHub
          </a>
          .
        </div>
      </div>
    </div>
  );
}
