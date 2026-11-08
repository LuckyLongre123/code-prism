"use client";

import React, { useCallback, useMemo, useState } from "react";
import { motion, useDragControls } from "framer-motion";
import {
  Layers,
  GripHorizontal,
  Minus,
  Square,
  X,
  AlertCircle,
} from "lucide-react";
import { useExecutionStore } from "@/lib/store/execution-store";
import { usePanelResize, PanelResizeGrip } from "@/lib/hooks/usePanelResize";
import { CallStackFrame, ProblemDef } from "@/types";

export interface CallStackPanelProps {
  problem?: ProblemDef;
  containerRef?: React.RefObject<HTMLDivElement | null>;
  isDebugMode?: boolean;
  isCallStackOpen?: boolean;
  onClose?: () => void;
}

export interface CollapsedParentFrame {
  name: string;
  callerLine: number;
  count: number;
}

export function CallStackPanel({
  problem,
  containerRef,
  isDebugMode: propIsDebugMode,
  isCallStackOpen: propIsCallStackOpen,
  onClose,
}: CallStackPanelProps) {
  const storeIsCallStackOpen = useExecutionStore(
    (state) => state.isCallStackOpen,
  );
  const isCallStackOpen =
    propIsCallStackOpen !== undefined
      ? propIsCallStackOpen
      : storeIsCallStackOpen;
  const setIsCallStackOpen = useExecutionStore(
    (state) => state.setIsCallStackOpen,
  );
  const storeIsDebugMode = useExecutionStore((state) => state.isDebugMode);
  const isDebugMode = propIsDebugMode ?? storeIsDebugMode;
  const frames = useExecutionStore((state) => state.frames);
  const currentStep = useExecutionStore((state) => state.currentStep);

  const [isMinimized, setIsMinimized] = useState(false);
  const dragControls = useDragControls();

  // Extract function signature from problem starterCode or ID
  const functionSignature = useMemo(() => {
    if (!problem) return "solve()";
    const code = problem.starterCodes?.typescript || problem.starterCode || "";
    const match = code.match(/function\s+([a-zA-Z0-9_$]+)\s*\(([^)]*)\)/);
    if (match) {
      const fnName = match[1];
      const params = match[2]
        .trim()
        .split(",")
        .map((p) => p.split(":")[0].trim())
        .filter(Boolean)
        .join(", ");
      return `${fnName}(${params})`;
    }
    return `${problem.id.replace(/-/g, "_")}()`;
  }, [problem]);

  const activeFrame =
    frames && frames.length > 0 ? frames[currentStep] || frames[0] : undefined;
  const currentLine = activeFrame?.line ?? 1;
  const hasError = Boolean(
    activeFrame?.error || activeFrame?.event === "error",
  );
  const errorMsg = activeFrame?.error
    ? typeof activeFrame.error === "string"
      ? activeFrame.error
      : activeFrame.error.message
    : null;

  // Extract live call stack array from current frame (Requirement 2 & Patch 4)
  const rawStack: CallStackFrame[] = useMemo(() => {
    return activeFrame?.callStack ?? [];
  }, [activeFrame?.callStack]);

  // Format display name for functions (e.g. hasCycle(head), dfs(), <anonymous>())
  const formatFnName = useCallback(
    (name: string): string => {
      if (name === "<anonymous>") return "<anonymous>()";
      if (problem && functionSignature.startsWith(`${name}(`)) {
        return functionSignature;
      }
      if (!name.endsWith("()") && !name.endsWith(")")) {
        return `${name}()`;
      }
      return name;
    },
    [problem, functionSignature],
  );

  // Stack analysis: separate active top frame and collapse consecutive identical parent frames (Patch 5)
  const { topFrameName, collapsedParents, totalStackCount } = useMemo(() => {
    if (rawStack.length === 0) {
      return {
        topFrameName: null,
        collapsedParents: [] as CollapsedParentFrame[],
        totalStackCount: 1, // Only <global> execution frame
      };
    }

    const top = rawStack[rawStack.length - 1];
    const topName = formatFnName(top.name);
    const parentFrames = rawStack.slice(0, -1);

    const parents: CollapsedParentFrame[] = [];
    for (const p of parentFrames) {
      const last = parents[parents.length - 1];
      if (last && last.name === p.name) {
        last.count += 1;
        last.callerLine = p.callerLine;
      } else {
        parents.push({
          name: p.name,
          callerLine: p.callerLine,
          count: 1,
        });
      }
    }

    // Calculate exact stack depth accounting for potential truncation marker (... X frames ...)
    const exactStackDepth = rawStack.reduce((acc, f) => {
      const match = f.name.match(/\.\.\.\s+(\d+)\s+frames\s+\.\.\./);
      return acc + (match ? parseInt(match[1], 10) : 1);
    }, 0);

    return {
      topFrameName: topName,
      collapsedParents: parents,
      totalStackCount: exactStackDepth + 1, // Active frame + all suspended frames + <global>
    };
  }, [rawStack, formatFnName]);

  // Responsive dimensions & initial spawn position (bottom-left, above timeline player dock)
  const defaultWidth = 280;
  const defaultHeight = 185;

  const containerH =
    containerRef?.current?.clientHeight ??
    (typeof window !== "undefined" ? window.innerHeight * 0.6 : 600);

  // Position above player controls (~70-80px tall) with breathing room
  const defaultX = 20;
  const defaultY = Math.max(20, Math.round(containerH - defaultHeight - 75));

  const {
    size,
    handleResizeRight,
    handleResizeBottom,
    handleResizeBottomRight,
  } = usePanelResize({
    initialWidth: defaultWidth,
    initialHeight: defaultHeight,
    minWidth: 220,
    minHeight: 120,
    maxWidth: 480,
    maxHeight: 400,
  });

  // Only render during active debug mode when user has not closed the panel
  if (!isDebugMode || !isCallStackOpen) {
    return null;
  }

  return (
    <motion.div
      key="call-stack-panel"
      drag
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragConstraints={containerRef}
      dragElastic={0}
      className="nodrag absolute z-[65] select-none shadow-2xl pointer-events-auto hidden md:flex flex-col"
      style={{
        top: defaultY,
        left: defaultX,
        width: size.width,
        height: isMinimized ? "auto" : size.height,
        maxWidth: "calc(100% - 24px)",
        maxHeight: "calc(100% - 32px)",
      }}
    >
      <div className="flex h-full w-full flex-col rounded-xl border border-border/80 bg-panel/95 backdrop-blur-md text-foreground font-sans overflow-hidden shadow-2xl pointer-events-auto transition-colors">
        {/* Header with Drag Handle, Title, Stack Depth Counter & Window Controls */}
        <div
          onPointerDown={(e) => {
            const target = e.target as HTMLElement;
            if (target.closest('button, input, select, [role="button"]'))
              return;
            dragControls.start(e);
          }}
          style={{ touchAction: "none" }}
          className="call-stack-drag-handle flex items-center justify-between border-b border-border/70 bg-background/50 px-3 py-1.5 text-xs cursor-grab active:cursor-grabbing pointer-events-auto select-none gap-2 shrink-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <GripHorizontal className="h-3.5 w-3.5 text-muted shrink-0 pointer-events-none" />
            <Layers className="h-3.5 w-3.5 text-easy shrink-0 pointer-events-none" />
            <span className="font-semibold text-foreground text-xs truncate pointer-events-none">
              Call Stack
            </span>
            <span
              className="rounded-full bg-easy/20 border border-easy/40 text-easy px-1.5 py-0.2 text-[10px] font-mono font-medium shrink-0"
              title={`Total stack frames: ${totalStackCount}`}
            >
              {totalStackCount}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0 pointer-events-auto z-20">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMinimized((prev) => !prev);
              }}
              className="rounded p-1 text-muted hover:bg-panel-hover hover:text-foreground transition-colors cursor-pointer"
              title={isMinimized ? "Expand panel" : "Minimize panel"}
              aria-label={isMinimized ? "Expand panel" : "Minimize panel"}
            >
              {isMinimized ? (
                <Square className="h-3 w-3" />
              ) : (
                <Minus className="h-3 w-3" />
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsCallStackOpen(false);
                onClose?.();
              }}
              className="rounded p-1 text-muted hover:bg-hard/20 hover:text-hard transition-colors cursor-pointer"
              title="Close Call Stack (S)"
              aria-label="Close Call Stack"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Stack Frames Body */}
        {!isMinimized && (
          <div className="flex-1 flex flex-col overflow-y-auto p-2 gap-1.5 font-mono text-xs">
            {/* Top Frame: Currently Executing Active Function */}
            {topFrameName && (
              <div
                className={`flex flex-col gap-1 rounded-lg border p-2 transition-all ${
                  hasError
                    ? "border-hard/50 bg-hard/10 text-hard"
                    : "border-easy/40 bg-easy/5 text-foreground"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        hasError
                          ? "bg-hard animate-pulse"
                          : "bg-easy animate-pulse"
                      }`}
                    />
                    <span
                      className="font-semibold text-xs truncate text-foreground"
                      title={topFrameName}
                    >
                      {topFrameName}
                    </span>
                  </div>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium border shrink-0 ${
                      hasError
                        ? "bg-hard/20 border-hard/40 text-hard"
                        : "bg-easy/20 border-easy/40 text-easy"
                    }`}
                  >
                    {hasError ? "Error" : "Active"}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-muted pl-3.5">
                  <span>Line {currentLine}</span>
                  <span className="text-[10px] text-muted/70">
                    step {currentStep}
                  </span>
                </div>

                {hasError && errorMsg && (
                  <div className="mt-1 flex items-start gap-1 rounded bg-hard/15 px-2 py-1 text-[10px] text-hard font-sans">
                    <AlertCircle className="h-3 w-3 shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{errorMsg}</span>
                  </div>
                )}
              </div>
            )}

            {/* Suspended Parent Frames (Reversed order: newest caller to oldest) */}
            {collapsedParents
              .slice()
              .reverse()
              .map((parent, idx) => {
                // If it's the truncated marker (Patch 4)
                if (parent.name.startsWith("...")) {
                  return (
                    <div
                      key={`truncated-${idx}`}
                      className="flex items-center justify-center py-1 text-[11px] font-mono text-muted/60 italic border-y border-dashed border-border/40 my-0.5 select-none"
                    >
                      {parent.name}
                    </div>
                  );
                }

                const pName = formatFnName(parent.name);
                return (
                  <div
                    key={`${parent.name}-${parent.callerLine}-${idx}`}
                    className="flex flex-col gap-1 rounded-lg border border-border/60 bg-background/30 p-2 text-muted hover:border-border transition-colors"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="h-2 w-2 rounded-full bg-muted/40 shrink-0" />
                        <span
                          className="font-medium text-xs truncate text-foreground/80"
                          title={pName}
                        >
                          {pName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="rounded bg-accent/20 border border-accent/40 text-accent px-1.5 py-0.2 text-[10px] font-mono font-semibold">
                          {parent.count > 1
                            ? `× ${parent.count} frames`
                            : "1 frame"}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono border border-border bg-panel text-muted">
                          Suspended
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-muted/70 pl-3.5">
                      <span>Line {parent.callerLine}</span>
                      <span className="text-[10px] text-muted/50">caller</span>
                    </div>
                  </div>
                );
              })}

            {/* Bottom Frame: Global Execution Context */}
            <div
              className={`flex flex-col gap-1 rounded-lg border p-2 transition-colors ${
                hasError && !topFrameName
                  ? "border-hard/50 bg-hard/10 text-hard"
                  : "border-border/60 bg-background/20 text-muted hover:border-border"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      hasError && !topFrameName
                        ? "bg-hard animate-pulse"
                        : "bg-muted/50"
                    }`}
                  />
                  <span
                    className={`font-medium text-xs truncate ${
                      hasError && !topFrameName ? "text-hard" : "text-muted"
                    }`}
                  >
                    &lt;global&gt;
                  </span>
                </div>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono border shrink-0 ${
                    hasError && !topFrameName
                      ? "bg-hard/20 border-hard/40 text-hard"
                      : "border-border bg-panel text-muted"
                  }`}
                >
                  {hasError && !topFrameName ? "Error" : "Global"}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-muted/70 pl-3.5">
                <span>Line {hasError && !topFrameName ? currentLine : 1}</span>
                <span className="text-[10px] text-muted/50">
                  {hasError && !topFrameName
                    ? `step ${currentStep}`
                    : "script entry"}
                </span>
              </div>

              {hasError && !topFrameName && errorMsg && (
                <div className="mt-1 flex items-start gap-1 rounded bg-hard/15 px-2 py-1 text-[10px] text-hard font-sans">
                  <AlertCircle className="h-3 w-3 shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{errorMsg}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Resizing grips */}
        {!isMinimized && (
          <PanelResizeGrip
            onResizeBottomRight={handleResizeBottomRight}
            onResizeRight={handleResizeRight}
            onResizeBottom={handleResizeBottom}
          />
        )}
      </div>
    </motion.div>
  );
}

export default CallStackPanel;
