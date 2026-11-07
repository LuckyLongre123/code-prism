"use client";

import React from "react";

/**
 * LeetCode-style Skeleton Loader for Test Result tab.
 * Renders during code execution when `useExecutionStore().isRunning` is true.
 */
export function TestResultSkeleton() {
  return (
    <div
      data-testid="test-result-skeleton"
      className="flex h-full flex-col overflow-y-auto p-4 sm:p-5 font-sans bg-panel animate-pulse space-y-5 select-none"
    >
      {/* 1. One medium rectangular block at top left (Status/Runtime header) */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-3">
          {/* Status header block */}
          <div className="h-5 sm:h-6 w-28 sm:w-36 rounded-md bg-panel-border/80 dark:bg-[#303030]" />
          {/* Subtle Runtime metric block */}
          <div className="h-3.5 w-20 rounded bg-panel-border/40 dark:bg-[#262626]" />
        </div>
      </div>

      {/* 2. Row of 3 small pill-shaped blocks (Case 1, Case 2 tabs) */}
      <div className="flex items-center gap-2 pb-1">
        <div className="h-7 w-20 rounded-lg bg-panel-border/80 dark:bg-[#303030]" />
        <div className="h-7 w-20 rounded-lg bg-panel-border/40 dark:bg-[#262626]" />
        <div className="h-7 w-20 rounded-lg bg-panel-border/40 dark:bg-[#262626]" />
      </div>

      {/* 3. Large, full-width rectangular block: Input Section */}
      <div className="space-y-1.5">
        <div className="h-3 w-10 rounded bg-panel-border/40 dark:bg-[#262626]" />
        <div className="space-y-2">
          <div className="h-14 w-full rounded-lg bg-panel-border/40 dark:bg-[#262626]" />
          <div className="h-12 w-full rounded-lg bg-panel-border/40 dark:bg-[#262626]" />
        </div>
      </div>

      {/* 4. Large, full-width rectangular block: Output Section */}
      <div className="space-y-1.5">
        <div className="h-3 w-12 rounded bg-panel-border/40 dark:bg-[#262626]" />
        <div className="h-12 w-full rounded-lg bg-panel-border/40 dark:bg-[#262626]" />
      </div>

      {/* 5. Large, full-width rectangular block: Expected Section */}
      <div className="space-y-1.5">
        <div className="h-3 w-14 rounded bg-panel-border/40 dark:bg-[#262626]" />
        <div className="h-12 w-full rounded-lg bg-panel-border/40 dark:bg-[#262626]" />
      </div>

      {/* 6. Subtle footer action placeholder */}
      <div className="pt-2">
        <div className="h-3.5 w-32 rounded bg-panel-border/40 dark:bg-[#262626]" />
      </div>
    </div>
  );
}
