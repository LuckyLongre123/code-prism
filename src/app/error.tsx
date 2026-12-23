"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Bug,
  LayoutGrid,
  RotateCcw,
} from "lucide-react";
import { Navbar } from "@/components/navbar/Navbar";
import { getSafeErrorDetails } from "@/lib/errors/format-error";

export interface GlobalRouteErrorProps {
  error: unknown;
  retry?: () => void;
  reset?: () => void;
}

export default function AppError({
  error,
  retry,
  reset,
}: GlobalRouteErrorProps) {
  useEffect(() => {
    console.error("[CodePrism App Error Boundary]:", error);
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
    <div className="min-h-screen flex-1 flex flex-col w-full bg-background text-foreground transition-colors duration-200">
      <Navbar />

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-12 sm:py-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-hard/10 text-hard ring-1 ring-hard/25 shadow-sm">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </div>

        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Something Went Wrong
        </h1>

        <p className="mt-2.5 max-w-md text-xs sm:text-sm text-muted leading-relaxed">
          An unexpected runtime error interrupted this page. You can retry
          rendering the route or return to the problem catalogue.
        </p>

        {(message || digest) && (
          <section className="mt-6 w-full rounded-xl border border-border bg-panel p-4 text-left font-mono text-xs text-muted shadow-2xs overflow-x-auto">
            <h2 className="flex items-center gap-1.5 text-hard font-semibold mb-1.5 text-xs">
              <Bug className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Error Details</span>
            </h2>
            {message && (
              <p className="text-foreground/90 break-words leading-relaxed">
                {message}
              </p>
            )}
            {digest && (
              <p className="mt-1.5 text-[11px] text-muted">Digest: {digest}</p>
            )}
          </section>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-2 rounded-lg border border-easy/30 bg-easy/15 px-4 py-2 text-xs sm:text-sm font-semibold text-easy shadow-2xs transition-all hover:bg-easy/25 active:scale-95 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Try Again</span>
          </button>

          <Link
            href="/problems"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-panel px-4 py-2 text-xs sm:text-sm font-medium text-foreground shadow-2xs transition-colors hover:bg-panel-hover"
          >
            <LayoutGrid className="h-4 w-4 text-muted" aria-hidden="true" />
            <span>Browse Problems</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-xs sm:text-sm font-medium text-muted shadow-2xs transition-colors hover:text-foreground hover:bg-panel-hover"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back Home</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
