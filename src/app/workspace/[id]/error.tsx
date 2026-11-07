"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  RotateCcw,
  ArrowLeft,
  Bug,
  Loader2,
} from "lucide-react";
import { Navbar } from "@/components/navbar/Navbar";
import { safeLocalStorage } from "@/lib/storage/safe-storage";

interface WorkspaceErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function WorkspaceError({ error, reset }: WorkspaceErrorProps) {
  const router = useRouter();
  const [recoveryState, setRecoveryState] = useState<
    "recovering" | "redirecting" | "error"
  >("recovering");

  useEffect(() => {
    // Log error to console for debugging
    console.error("[AlgoTrace Workspace Error Boundary]:", error);

    try {
      if (typeof window === "undefined") return;

      const rawCount = safeLocalStorage.getItem("workspace_crash_count");
      const count = rawCount ? parseInt(rawCount, 10) : 0;
      const validCount = Number.isNaN(count) ? 0 : count;

      if (validCount < 3) {
        // Auto-reload logic (attempts 1 to 3)
        setRecoveryState("recovering");
        safeLocalStorage.setItem(
          "workspace_crash_count",
          String(validCount + 1),
        );
        window.location.reload();
      } else {
        // Infinite loop detected (3 or more consecutive crashes without successful mount)
        setRecoveryState("redirecting");
        safeLocalStorage.setItem("workspace_crash_count", "0");
        router.push("/");
      }
    } catch {
      // Silently fall back to manual recovery without logging storage errors
      setRecoveryState("error");
    }
  }, [error, router]);

  const handleTryAgain = () => {
    safeLocalStorage.setItem("workspace_crash_count", "0");
    reset();
  };

  if (recoveryState === "recovering") {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center px-4 py-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-easy/10 text-easy ring-1 ring-easy/25 shadow-sm animate-pulse">
          <Loader2 className="h-7 w-7 animate-spin text-easy" />
        </div>
        <h2 className="mt-5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Recovering workspace...
        </h2>
        <p className="mt-2 text-xs text-muted sm:text-sm max-w-sm">
          Refreshing session to restore editor and visualizer state.
        </p>
      </div>
    );
  }

  if (recoveryState === "redirecting") {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center px-4 py-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-medium/10 text-medium ring-1 ring-medium/25 shadow-sm animate-pulse">
          <Loader2 className="h-7 w-7 animate-spin text-medium" />
        </div>
        <h2 className="mt-5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Redirecting to problems...
        </h2>
        <p className="mt-2 text-xs text-muted sm:text-sm max-w-sm">
          Multiple recovery attempts failed. Returning safely to the problem
          library.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200">
      <Navbar />

      <main className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
        {/* Error Icon Badge */}
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-hard/10 text-hard ring-1 ring-hard/25 shadow-sm">
          <AlertTriangle className="h-7 w-7" />
        </div>

        {/* Error Header */}
        <h1 className="mt-5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Workspace Error
        </h1>
        <p className="mt-2 text-xs text-muted sm:text-sm max-w-md">
          An unexpected error occurred while loading this problem workspace. The
          visualizer and editor instances have been safely contained.
        </p>

        {/* Error Details Card */}
        {error?.message && (
          <div className="mt-5 w-full rounded-lg border border-border bg-panel p-3.5 text-left font-mono text-xs text-muted shadow-2xs overflow-x-auto">
            <div className="flex items-center gap-1.5 text-hard font-semibold mb-1">
              <Bug className="h-3.5 w-3.5" />
              <span>Details:</span>
            </div>
            <p className="text-foreground/90 break-words">{error.message}</p>
            {error.digest && (
              <p className="mt-1 text-[10px] text-muted/60">
                Digest: {error.digest}
              </p>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleTryAgain}
            className="inline-flex items-center gap-2 rounded-md bg-easy/15 border border-easy/30 hover:bg-easy/25 px-4 py-2 text-xs font-semibold text-easy transition-all active:scale-95 shadow-2xs cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Try Again</span>
          </button>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md bg-panel border border-border hover:bg-panel-hover px-4 py-2 text-xs font-medium text-foreground transition-colors shadow-2xs"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-muted" />
            <span>Return to Problems</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
