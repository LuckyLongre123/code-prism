"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, GitFork, Home, RotateCcw } from "lucide-react";
import { getSafeErrorDetails } from "@/lib/errors/format-error";
import "./globals.css";

export interface GlobalErrorProps {
  error: unknown;
  retry?: () => void;
  reset?: () => void;
}

export default function GlobalError({ error, retry, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("[CodePrism Global Error Boundary]:", error);
  }, [error]);

  const { message, digest } = getSafeErrorDetails(error);

  const handleRetry = () => {
    if (retry) {
      retry();
      return;
    }
    if (reset) {
      reset();
      return;
    }
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  return (
    <html
      lang="en"
      className="dark h-full antialiased font-sans"
      suppressHydrationWarning
    >
      <body className="min-h-screen w-full flex flex-col items-center justify-center bg-[#0a0a0a] text-[#eff1f6] font-sans px-4 py-12">
        <title>Application Error | CodePrism</title>

        <main className="mx-auto flex w-full max-w-lg flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1 text-xs font-bold text-white">
            <GitFork
              className="h-3.5 w-3.5 rotate-90 text-amber-400"
              aria-hidden="true"
            />
            <span>
              Code<span className="text-amber-400">Prism</span>
            </span>
          </div>

          <div className="mt-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/25 bg-rose-500/10 text-rose-400 shadow-sm">
            <AlertTriangle className="h-7 w-7" aria-hidden="true" />
          </div>

          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Application Error
          </h1>

          <p className="mt-2.5 max-w-md text-xs sm:text-sm text-zinc-400 leading-relaxed">
            A critical application error prevented the root layout from
            rendering. Try recovering the session or reload the home page.
          </p>

          {(message || digest) && (
            <section className="mt-6 w-full rounded-xl border border-white/10 bg-zinc-900/80 p-4 text-left font-mono text-xs text-zinc-400 overflow-x-auto">
              <h2 className="text-rose-400 font-semibold mb-1.5 text-xs">
                Diagnostics
              </h2>
              {message && (
                <p className="text-zinc-200 break-words leading-relaxed">
                  {message}
                </p>
              )}
              {digest && (
                <p className="mt-1.5 text-[11px] text-zinc-500">
                  Digest: {digest}
                </p>
              )}
            </section>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-4 py-2 text-xs sm:text-sm font-semibold text-emerald-400 transition-all hover:bg-emerald-500/25 active:scale-95 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Try Again</span>
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs sm:text-sm font-medium text-zinc-200 transition-colors hover:bg-white/10"
            >
              <Home className="h-4 w-4 text-zinc-400" aria-hidden="true" />
              <span>Back Home</span>
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
