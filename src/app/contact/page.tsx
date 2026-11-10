"use client";

import { Navbar } from "@/components/navbar/Navbar";
import {
  Bug,
  CheckCircle2,
  Heart,
  HelpCircle,
  Lightbulb,
  Loader2,
  Mail,
  MessageSquare,
  Send,
  Sparkles,
} from "lucide-react";
import React, { useState } from "react";

type TopicCategory = "feature" | "bug" | "problem" | "feedback" | "other";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState<TopicCategory>("feature");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;

    setIsSubmitting(true);
    // Simulate responsive client-side feedback
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
    }, 500);
  };

  const handleReset = () => {
    setName("");
    setEmail("");
    setCategory("feature");
    setMessage("");
    setIsSubmitted(false);
  };

  return (
    <div className="min-h-screen flex flex-col w-full max-w-full overflow-x-hidden bg-background text-foreground transition-colors duration-200">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-16">
        {/* Header Section */}
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Get in <span className="text-accent">Touch</span>
          </h1>

          <p className="text-sm sm:text-base text-muted leading-relaxed">
            Found a bug or have an idea? Let&apos;s make CodePrism better
            together.
          </p>
        </div>

        {/* Content Grid: Form + Quick Channels */}
        <div className="mt-10 sm:mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Form Panel */}
          <div className="md:col-span-2 rounded-xl border border-border bg-panel p-5 sm:p-7 shadow-xs">
            {isSubmitted ? (
              <div className="flex flex-col items-center justify-center text-center py-12 space-y-4 animate-in fade-in duration-200">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-easy/10 text-easy border border-easy/25">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h2 className="text-xl font-bold text-foreground">
                  Message Sent!
                </h2>
                <p className="text-xs sm:text-sm text-muted max-w-md leading-relaxed">
                  Thanks for reaching out! We read every message and will get
                  back to you soon.
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-2 inline-flex items-center gap-2 rounded-md bg-panel-border hover:bg-panel-hover px-4 py-2 text-xs font-semibold text-foreground transition-all active:scale-95 cursor-pointer"
                >
                  <span>Send another message</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
                {/* Name & Email Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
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
                      className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/60 focus:border-easy focus:outline-none focus:ring-1 focus:ring-easy/30 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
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
                      className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/60 focus:border-easy focus:outline-none focus:ring-1 focus:ring-easy/30 transition-colors"
                    />
                  </div>
                </div>

                {/* Topic / Category Pill Selectors */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-foreground">
                    What is this about?
                  </label>
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    {[
                      {
                        id: "feature",
                        label: "Feature Request",
                        icon: Lightbulb,
                      },
                      { id: "bug", label: "Bug Report", icon: Bug },
                      {
                        id: "problem",
                        label: "Problem Request",
                        icon: MessageSquare,
                      },
                      {
                        id: "feedback",
                        label: "General Feedback",
                        icon: Heart,
                      },
                      { id: "other", label: "Other", icon: HelpCircle },
                    ].map((item) => {
                      const Icon = item.icon;
                      const isSelected = category === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setCategory(item.id as TopicCategory)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-all active:scale-95 cursor-pointer ${
                            isSelected
                              ? "bg-easy/15 border border-easy/40 text-easy font-semibold shadow-2xs"
                              : "bg-background border border-border text-muted hover:text-foreground hover:bg-panel-hover"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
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
                    <span className="text-[11px] text-muted font-mono">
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
                    className="w-full rounded-md border border-border bg-background p-3 text-sm text-foreground placeholder:text-muted/60 focus:border-easy focus:outline-none focus:ring-1 focus:ring-easy/30 transition-colors"
                  />
                </div>

                {/* Submit Action Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-md bg-easy hover:bg-easy/90 px-4 py-2.5 text-sm font-semibold text-background transition-all active:scale-98 shadow-sm cursor-pointer ${
                    isSubmitting ? "opacity-75 cursor-not-allowed" : ""
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Send Message</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Quick Channels Sidebar */}
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-panel p-5 space-y-4">
              <h2 className="text-sm font-bold text-foreground">
                Other Channels
              </h2>

              <div className="space-y-3">
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-lg border border-border bg-background p-3 hover:border-accent/40 transition-colors group"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-panel text-foreground shrink-0">
                    <svg
                      className="h-4 w-4 fill-current"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                      />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-foreground group-hover:text-accent transition-colors">
                      GitHub Issues
                    </div>
                    <div className="text-[11px] text-muted truncate">
                      Open-source bug tracking
                    </div>
                  </div>
                </a>

                <div className="flex items-center gap-3 rounded-lg border border-border bg-background p-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-panel text-accent shrink-0">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-foreground">
                      Direct Email
                    </div>
                    <div className="text-[11px] text-muted truncate">
                      support@codeprism.dev
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Tip Box */}
            <div className="rounded-xl border border-border/80 bg-accent/[0.04] p-4 text-xs text-muted leading-relaxed">
              <div className="flex items-center gap-1.5 font-semibold text-foreground mb-1">
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                <span>Contributing Problems</span>
              </div>
              Want to add a new problem to the visualizer? You can use the{" "}
              <span className="font-mono text-accent">
                scripts/add-problem.js
              </span>{" "}
              generator or open an issue on GitHub.
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
