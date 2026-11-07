import React from "react";

/**
 * Description Panel Skeleton
 * Displays placeholder header tabs, title, difficulty badge, and description lines.
 */
export function DescriptionSkeleton({
  className = "",
}: {
  className?: string;
}) {
  return (
    <div
      className={`h-full w-full bg-panel p-4 space-y-4 animate-pulse overflow-hidden ${className}`}
    >
      {/* Header tabs */}
      <div className="flex gap-4 border-b border-border pb-2 shrink-0">
        <div className="h-4 w-20 rounded bg-border" />
        <div className="h-4 w-16 rounded bg-border/60" />
        <div className="h-4 w-24 rounded bg-border/60" />
      </div>
      {/* Title */}
      <div className="h-6 w-48 max-w-[75%] rounded bg-border shrink-0" />
      {/* Difficulty badge */}
      <div className="h-4 w-16 rounded bg-easy/30 shrink-0" />
      {/* Body lines */}
      <div className="space-y-2.5 pt-2">
        <div className="h-3 w-full rounded bg-border/60" />
        <div className="h-3 w-5/6 rounded bg-border/60" />
        <div className="h-3 w-4/6 rounded bg-border/60" />
        <div className="h-3 w-3/4 rounded bg-border/50" />
        <div className="h-3 w-2/3 rounded bg-border/40" />
      </div>
    </div>
  );
}

/**
 * Code Editor Skeleton
 * Displays placeholder toolbar and indented code lines.
 */
export function EditorSkeleton({
  showToolbar = true,
  className = "",
}: {
  showToolbar?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`h-full w-full ${showToolbar ? "bg-panel" : "bg-background"} flex flex-col p-3 space-y-3 animate-pulse overflow-hidden ${className}`}
    >
      {/* Top Toolbar Placeholder */}
      {showToolbar && (
        <div className="flex justify-between items-center border-b border-border pb-2 shrink-0">
          <div className="flex items-center gap-2">
            <div className="h-5 w-24 rounded bg-border" />
            <div className="h-5 w-12 rounded bg-border/60" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-5 w-16 rounded bg-border/60" />
            <div className="h-5 w-16 rounded bg-border" />
          </div>
        </div>
      )}
      {/* Code line placeholders */}
      <div className="flex-1 space-y-2.5 pt-2">
        <div className="h-3.5 w-1/3 rounded bg-border/50 font-mono" />
        <div className="h-3.5 w-1/2 rounded bg-border/50 font-mono" />
        <div className="h-3.5 w-2/3 rounded bg-border/50 font-mono" />
        <div className="h-3.5 w-1/4 rounded bg-border/50 font-mono" />
        <div className="h-3.5 w-3/5 rounded bg-border/40 font-mono" />
        <div className="h-3.5 w-2/5 rounded bg-border/40 font-mono" />
      </div>
    </div>
  );
}

/**
 * Bottom Panel (Visualizer / Testcase / Result) Skeleton
 * Displays placeholder tabs and canvas/result region.
 */
export function BottomPanelSkeleton({
  className = "",
}: {
  className?: string;
}) {
  return (
    <div
      className={`h-full w-full bg-panel flex flex-col p-3 space-y-3 animate-pulse overflow-hidden ${className}`}
    >
      {/* Tabs bar */}
      <div className="flex justify-between items-center border-b border-border pb-2 shrink-0">
        <div className="flex gap-3">
          <div className="h-5 w-20 rounded bg-border" />
          <div className="h-5 w-16 rounded bg-border/60" />
          <div className="h-5 w-16 rounded bg-border/60" />
        </div>
        <div className="h-5 w-10 rounded bg-border/60" />
      </div>
      {/* Test cases or Visualizer controls */}
      <div className="flex gap-2 pt-1 shrink-0">
        <div className="h-6 w-14 rounded-full bg-border/60" />
        <div className="h-6 w-14 rounded-full bg-border/40" />
        <div className="h-6 w-14 rounded-full bg-border/40" />
      </div>
      {/* Canvas / Content Placeholder */}
      <div className="flex-1 min-h-[100px] flex items-center justify-center border border-dashed border-border/60 rounded-md">
        <div className="h-4 w-36 rounded bg-border/40" />
      </div>
    </div>
  );
}

/**
 * Right Column Combined Skeleton (Top Editor + Bottom Panel)
 */
export function WorkspaceRightSkeleton({
  className = "",
}: {
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col gap-2 h-full w-full overflow-hidden ${className}`}
    >
      <div className="h-[60%] rounded-lg border border-border bg-panel overflow-hidden shadow-xs flex flex-col">
        <EditorSkeleton />
      </div>
      <div className="h-[40%] rounded-lg border border-border bg-panel overflow-hidden shadow-xs flex flex-col">
        <BottomPanelSkeleton />
      </div>
    </div>
  );
}

/**
 * Workspace Skeleton Loader (Full Page Fallback)
 * Supports responsive layouts:
 * - Mobile (< lg): 3-row vertical stack with clean panel gaps
 * - Desktop (>= lg): 3-panel split layout matching exact 40/60 and 60/40 proportions
 */
export function WorkspaceSkeleton() {
  return (
    <div className="flex h-screen w-full flex-col bg-background text-foreground animate-pulse overflow-hidden">
      {/* Navbar Skeleton */}
      <div className="flex h-12 items-center justify-between border-b border-border bg-panel px-3 sm:px-4 shrink-0">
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

      {/* Mobile Responsive Skeleton (< lg) */}
      <div className="flex lg:hidden flex-1 flex-col overflow-y-auto p-2 gap-2">
        <div className="order-1 min-h-[300px] rounded-lg border border-border bg-panel overflow-hidden shadow-xs shrink-0">
          <DescriptionSkeleton />
        </div>
        <div className="order-2 h-[45vh] min-h-[320px] rounded-lg border border-border bg-panel overflow-hidden shadow-xs shrink-0">
          <EditorSkeleton />
        </div>
        <div className="order-3 h-[45vh] min-h-[320px] rounded-lg border border-border bg-panel overflow-hidden shadow-xs shrink-0">
          <BottomPanelSkeleton />
        </div>
      </div>

      {/* Desktop Responsive Skeleton (>= lg) */}
      <div className="hidden lg:flex flex-1 overflow-hidden p-2 gap-2">
        <div className="w-[40%] h-full rounded-lg border border-border bg-panel overflow-hidden shadow-xs">
          <DescriptionSkeleton />
        </div>
        <div className="flex-1 h-full overflow-hidden">
          <WorkspaceRightSkeleton />
        </div>
      </div>
    </div>
  );
}

export default WorkspaceSkeleton;
