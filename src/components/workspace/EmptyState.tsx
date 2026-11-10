"use client";

import React, { useRef } from "react";
import {
  useExecutionStore,
  ExecutionStatus,
} from "@/lib/store/execution-store";
import {
  Sparkles,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Bug,
} from "lucide-react";

export interface EmptyStateProps {
  statusOverride?: ExecutionStatus;
  executionResultOverride?: any;
}

export function EmptyState({
  statusOverride,
  executionResultOverride,
}: EmptyStateProps = {}) {
  const storeStatus = useExecutionStore((s) => s.status);
  const storeResult = useExecutionStore((s) => s.executionResult);

  const currentStatus = statusOverride ?? (storeStatus || "idle");
  const executionResult = executionResultOverride ?? storeResult;

  // Preserve previous non-running status while 'running' to avoid flicker
  const lastNonRunningRef = useRef<ExecutionStatus>("idle");
  if (currentStatus !== "running") {
    lastNonRunningRef.current = currentStatus;
  }

  const effectiveStatus = currentStatus;

  // Extract muted details if present
  let detailLine: string | null = null;

  if (effectiveStatus === "wrong_answer" && executionResult?.batchValidation) {
    const bv = executionResult.batchValidation;
    const results = bv.results || [];
    const firstFailIdx = results.findIndex((r: any) => r.passed !== true);
    if (firstFailIdx !== -1 && bv.totalCount) {
      detailLine = `Test ${firstFailIdx + 1} of ${bv.totalCount}`;
    }
  } else if (
    (effectiveStatus === "compile_error" ||
      effectiveStatus === "syntax_error" ||
      effectiveStatus === "runtime_error") &&
    executionResult?.error?.line
  ) {
    detailLine = `line ${executionResult.error.line}`;
  }

  // Render content config based on status
  let heading = "Ready to Time-Travel?";
  let subtext = "Run your code, then hit Debug to step through execution.";
  let IconComponent = Sparkles;
  let isSpinning = false;

  switch (effectiveStatus) {
    case "running":
      heading = "Running…";
      subtext = "Waiting on execution result.";
      IconComponent = Loader2;
      isSpinning = true;
      break;

    case "accepted":
      heading = "Code Accepted";
      subtext =
        "Your logic is flawless. Hit Debug to watch your optimal solution in action.";
      IconComponent = CheckCircle2;
      break;

    case "wrong_answer":
      heading = "Wrong Answer";
      subtext =
        "Test cases failed. Hit Debug to step to the exact failing frame.";
      IconComponent = XCircle;
      break;

    case "compile_error":
    case "syntax_error":
      heading = "Syntax Error";
      subtext =
        "You can't visualize a typo. Fix your syntax before debugging logic.";
      IconComponent = AlertTriangle;
      break;

    case "runtime_error":
      heading = "Runtime Crash";
      subtext =
        "Execution threw an exception. Hit Debug to inspect state at the crash.";
      IconComponent = Bug;
      break;

    case "idle":
    default:
      heading = "Ready to Time-Travel?";
      subtext = "Run your code, then hit Debug to step through execution.";
      IconComponent = Sparkles;
      break;
  }

  return (
    <div
      role="region"
      aria-label="Visualizer Empty State"
      className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 px-8 text-center bg-background pointer-events-auto"
    >
      <IconComponent
        className={`h-5 w-5 sm:h-6 sm:w-6 text-muted-foreground ${
          isSpinning ? "animate-spin" : ""
        }`}
        aria-hidden="true"
      />
      <div className="flex flex-col items-center gap-1">
        <h2 className="text-base font-medium text-foreground">{heading}</h2>
        <p className="max-w-sm text-sm text-muted-foreground leading-relaxed">
          {subtext}
        </p>
        {detailLine && (
          <span className="text-xs text-muted-foreground/80 mt-1 font-mono">
            {detailLine}
          </span>
        )}
      </div>
    </div>
  );
}

export default EmptyState;
