"use client";

import React from "react";
import { Bug, Play } from "lucide-react";
import { useExecutionStore, RateLimitError } from "@/lib/store/execution-store";

interface VisualizerEmptyStateProps {
  onStartDebug?: () => void;
  className?: string;
}

/**
 * Premium Empty State Overlay for Visualizer
 * Displayed when there is no active debug session while preserving
 * background pre-loading of the actual canvas.
 */
export function VisualizerEmptyState({
  onStartDebug,
  className = "",
}: VisualizerEmptyStateProps) {
  const isRunning = useExecutionStore((state) => state.isRunning);
  const isExecuting = useExecutionStore((state) => state.isExecuting);
  const runMessage = useExecutionStore((state) => state.runMessage);
  const isDebugTracing =
    (isRunning || isExecuting) && Boolean(runMessage?.includes("Tracing"));

  const handleDebug = () => {
    if (onStartDebug) {
      onStartDebug();
      return;
    }
    try {
      useExecutionStore.getState().triggerDebug();
    } catch (err: any) {
      if (err instanceof RateLimitError || err?.name === "RateLimitError") {
        const remaining = err.secondsRemaining ?? 3;
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("codeprism:rate-limit", {
              detail: { secondsRemaining: remaining },
            }),
          );
        }
      }
    }
  };

  return (
    <div
      className={`absolute inset-0 z-10 flex h-full w-full flex-col items-center justify-center gap-3 bg-background p-6 text-center select-none animate-in fade-in duration-150 ${className}`}
      data-testid="visualizer-empty-state"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-panel border border-border/80 shadow-xs text-muted-fg">
        <Bug className="h-6 w-6 text-muted/70" />
      </div>

      <div className="space-y-1">
        <h2 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
          No Active Debug Session
        </h2>
        <p className="text-xs text-muted max-w-xs sm:max-w-sm mx-auto leading-relaxed">
          Click <span className="font-semibold text-foreground">Debug</span> to
          visualize data structures step-by-step.
        </p>
      </div>

      <button
        type="button"
        onClick={handleDebug}
        disabled={isDebugTracing}
        className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-panel border border-border hover:bg-panel-hover hover:border-easy/40 px-3 py-1.5 text-xs font-medium text-foreground transition-all active:scale-95 cursor-pointer shadow-xs"
        title="Start Debugging (Ctrl+Shift+Enter)"
        aria-label="Start Debugging"
      >
        <Play className="h-3.5 w-3.5 text-easy fill-current" />
        <span>Start Debugging</span>
        <span className="hidden sm:inline-block text-[10px] text-muted font-mono ml-1 px-1 py-0.2 rounded bg-background border border-border/60">
          Ctrl+Shift+Enter
        </span>
      </button>
    </div>
  );
}
