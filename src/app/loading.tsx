import React from "react";
import { FloatingNavbarSkeleton } from "@/components/skeletons/PageSkeletons";

/**
 * Root Loading UI for Next.js App Router
 * Renders an instant, theme-aware skeleton mirroring the floating pill navbar and Problem Library layout.
 */
export default function RootLoading() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading page"
      className="min-h-screen flex flex-col w-full max-w-full overflow-x-hidden bg-background text-foreground"
    >
      <FloatingNavbarSkeleton />

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-3 sm:px-6 sm:py-5 space-y-6 animate-pulse motion-reduce:animate-none">
        {/* Header Skeleton */}
        <div className="space-y-2">
          <div className="h-8 w-64 rounded-md bg-border" />
          <div className="h-4 w-96 max-w-full rounded bg-border/60" />
        </div>

        {/* Filter Bar Skeleton */}
        <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
          <div className="flex gap-2">
            <div className="h-7 w-24 rounded-full bg-border" />
            <div className="h-7 w-28 rounded-full bg-border/60" />
            <div className="h-7 w-32 rounded-full bg-border/60" />
          </div>
          <div className="h-8 w-full sm:w-64 rounded-md bg-border/70" />
        </div>

        {/* Problem Table Skeleton */}
        <div className="rounded-lg border border-border bg-panel overflow-hidden divide-y divide-border">
          <div className="h-10 bg-panel border-b border-border px-4 flex items-center gap-4">
            <div className="h-4 w-8 rounded bg-border/40" />
            <div className="h-4 w-40 rounded bg-border/40" />
            <div className="h-4 w-24 rounded bg-border/40 ml-auto" />
            <div className="h-4 w-20 rounded bg-border/40" />
            <div className="h-4 w-16 rounded bg-border/40" />
          </div>
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-12 px-4 flex items-center gap-4">
              <div className="h-4 w-4 rounded-full bg-border/40 shrink-0" />
              <div className="h-4 w-48 rounded bg-border/70" />
              <div className="h-5 w-24 rounded-full bg-border/40 ml-auto" />
              <div className="h-5 w-16 rounded-full bg-border/40" />
              <div className="h-7 w-16 rounded-md bg-border/60" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
