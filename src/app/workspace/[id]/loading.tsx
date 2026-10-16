import React from 'react';

/**
 * Workspace Skeleton Loader
 * Supports responsive layouts:
 * - Mobile (< lg): 'flex lg:hidden' 3-row vertical stack (Description -> Editor -> Visualizer/Testcases)
 * - Desktop (>= lg): 'hidden lg:flex' 3-panel split-pane layout
 */
export default function WorkspaceSkeleton() {
  return (
    <div className="flex h-screen w-full flex-col bg-background text-foreground animate-pulse overflow-hidden">
      {/* Navbar Skeleton */}
      <div className="flex h-11 sm:h-12 items-center justify-between border-b border-border bg-panel px-3 sm:px-4 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="h-6 w-6 sm:h-7 sm:w-7 rounded-md bg-border" />
          <div className="h-4 w-20 sm:w-28 rounded bg-border/70" />
          <div className="h-4 w-[1px] bg-border mx-1" />
          <div className="h-6 w-16 sm:w-24 rounded bg-border/50" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-6 w-14 sm:h-7 sm:w-16 rounded bg-border/80" />
          <div className="h-6 w-14 sm:h-7 sm:w-16 rounded bg-border/60" />
          <div className="h-6 w-6 sm:h-7 sm:w-7 rounded bg-border/50" />
        </div>
      </div>

      {/* 
        Mobile Responsive Skeleton (< lg): 
        Mimics 3-row vertical stack:
        1. Top: Problem Description
        2. Middle: Monaco Editor
        3. Bottom: Visualizer & Testcases
      */}
      <div className="flex lg:hidden flex-1 flex-col overflow-y-auto p-2 gap-2 divide-y divide-border">
        {/* Row 1: Problem Description Skeleton (order-1) */}
        <div className="order-1 min-h-[300px] rounded-lg border border-border bg-panel p-3.5 space-y-3.5 shrink-0">
          <div className="flex gap-3 border-b border-border pb-2">
            <div className="h-4 w-20 rounded bg-border" />
            <div className="h-4 w-16 rounded bg-border/60" />
            <div className="h-4 w-20 rounded bg-border/60" />
          </div>
          <div className="h-6 w-3/4 rounded bg-border" />
          <div className="h-4 w-16 rounded bg-easy/30" />
          <div className="space-y-2 pt-2">
            <div className="h-3 w-full rounded bg-border/60" />
            <div className="h-3 w-5/6 rounded bg-border/60" />
            <div className="h-3 w-4/6 rounded bg-border/60" />
          </div>
        </div>

        {/* Row 2: Monaco Editor Skeleton (order-2) */}
        <div className="order-2 h-[45vh] min-h-[320px] rounded-lg border border-border bg-panel p-3 space-y-3 shrink-0">
          <div className="flex justify-between items-center border-b border-border pb-2">
            <div className="h-4 w-24 rounded bg-border" />
            <div className="flex gap-2">
              <div className="h-4 w-12 rounded bg-border/60" />
              <div className="h-4 w-12 rounded bg-border/60" />
            </div>
          </div>
          <div className="space-y-2.5 pt-2">
            <div className="h-3 w-1/3 rounded bg-border/50 font-mono" />
            <div className="h-3 w-1/2 rounded bg-border/50 font-mono" />
            <div className="h-3 w-2/3 rounded bg-border/50 font-mono" />
            <div className="h-3 w-1/4 rounded bg-border/50 font-mono" />
          </div>
        </div>

        {/* Row 3: Visualizer / Testcases Skeleton (order-3) */}
        <div className="order-3 h-[45vh] min-h-[320px] rounded-lg border border-border bg-panel p-3 space-y-3 shrink-0">
          <div className="flex justify-between items-center border-b border-border pb-2">
            <div className="flex gap-3">
              <div className="h-4 w-16 rounded bg-border" />
              <div className="h-4 w-16 rounded bg-border/60" />
            </div>
            <div className="h-4 w-12 rounded bg-border/60" />
          </div>
          <div className="flex gap-2 pt-1">
            <div className="h-6 w-14 rounded-full bg-border/60" />
            <div className="h-6 w-14 rounded-full bg-border/40" />
          </div>
          <div className="flex items-center justify-center h-28 border border-dashed border-border/60 rounded-md">
            <div className="h-4 w-36 rounded bg-border/40" />
          </div>
        </div>
      </div>

      {/* 
        Desktop Responsive Skeleton (>= lg): 
        Mimics LeetCode 3-panel split layout:
        Left (40%): Description | Right (60%): Editor (55%) & Visualizer (45%)
      */}
      <div className="hidden lg:flex flex-1 overflow-hidden p-2 gap-2">
        {/* Left Panel Skeleton */}
        <div className="w-[40%] h-full rounded-lg border border-border bg-panel p-4 space-y-4">
          <div className="flex gap-4 border-b border-border pb-2">
            <div className="h-4 w-20 rounded bg-border" />
            <div className="h-4 w-16 rounded bg-border/60" />
            <div className="h-4 w-24 rounded bg-border/60" />
          </div>
          <div className="h-6 w-48 rounded bg-border" />
          <div className="h-4 w-16 rounded bg-easy/30" />
          <div className="space-y-2 pt-2">
            <div className="h-3 w-full rounded bg-border/60" />
            <div className="h-3 w-5/6 rounded bg-border/60" />
            <div className="h-3 w-4/6 rounded bg-border/60" />
          </div>
        </div>

        {/* Right Columns Skeleton */}
        <div className="flex-1 flex flex-col gap-2 h-full">
          {/* Top-Right Editor Skeleton */}
          <div className="h-[55%] rounded-lg border border-border bg-panel p-3 space-y-3">
            <div className="flex justify-between items-center border-b border-border pb-2">
              <div className="h-5 w-28 rounded bg-border" />
              <div className="h-5 w-16 rounded bg-border" />
            </div>
            <div className="space-y-2">
              <div className="h-3 w-1/3 rounded bg-border/50" />
              <div className="h-3 w-1/2 rounded bg-border/50" />
              <div className="h-3 w-2/3 rounded bg-border/50" />
            </div>
          </div>

          {/* Bottom-Right Visualizer Skeleton */}
          <div className="h-[45%] rounded-lg border border-border bg-panel p-3 space-y-3">
            <div className="flex justify-between items-center border-b border-border pb-2">
              <div className="h-5 w-32 rounded bg-border" />
              <div className="h-5 w-24 rounded bg-border" />
            </div>
            <div className="flex items-center justify-center h-24">
              <div className="h-4 w-40 rounded bg-border/40" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
