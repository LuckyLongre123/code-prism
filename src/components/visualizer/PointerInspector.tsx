"use client";

import { getPointerThemeColor } from "@/lib/graph/frame-layout";
import { PanelResizeGrip, usePanelResize } from "@/lib/hooks/usePanelResize";
import { useExecutionStore } from "@/lib/store/execution-store";
import { Frame, NodeData } from "@/types";
import { motion, useDragControls } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Compass,
  CornerDownRight,
  GripHorizontal,
  Minus,
  Target,
  X,
} from "lucide-react";
import React, { useMemo, useState } from "react";

export interface PointerInspectorProps {
  pointerName?: string;
  frames?: Frame[];
  currentStep?: number;
  containerRef?: React.RefObject<HTMLDivElement | null>;
}

export interface PointerHistoryInfo {
  currentTargetId: string | null;
  currentNode: NodeData | null;
  lastReassignedStep: number;
  lastReassignedLine: number;
  previousTargetId: string | null | undefined;
  previousNode: NodeData | null;
}

/**
 * Computes the active target, previous target, and the exact step/line
 * where the given pointer was last reassigned by scanning frames backwards.
 */
export function computePointerHistory(
  pointerName: string,
  frames: Frame[],
  currentStep: number,
): PointerHistoryInfo | null {
  if (
    !frames ||
    frames.length === 0 ||
    currentStep < 0 ||
    currentStep >= frames.length
  ) {
    return null;
  }

  const activeFrame = frames[currentStep];
  const pointerKeys = Object.keys(activeFrame.pointers || {});

  // Exact match or case-insensitive match
  const matchedKey =
    pointerKeys.find((k) => k === pointerName) ??
    pointerKeys.find((k) => k.toLowerCase() === pointerName.toLowerCase()) ??
    pointerName;

  const currentTargetId = activeFrame.pointers?.[matchedKey] ?? null;
  const currentNode =
    currentTargetId && activeFrame.nodes
      ? (activeFrame.nodes[currentTargetId] ?? null)
      : null;

  let lastReassignedStep = activeFrame.step;
  let lastReassignedLine = activeFrame.line;
  let previousTargetId: string | null | undefined = undefined;
  let previousNode: NodeData | null = null;

  for (let i = currentStep; i >= 0; i--) {
    const f = frames[i];
    const fTarget = f.pointers?.[matchedKey] ?? null;

    if (i === 0) {
      lastReassignedStep = f.step;
      lastReassignedLine = f.line;
      previousTargetId = null;
      break;
    }

    const prevF = frames[i - 1];
    const prevTarget = prevF.pointers?.[matchedKey] ?? null;

    if (fTarget !== prevTarget) {
      lastReassignedStep = f.step;
      lastReassignedLine = f.line;
      previousTargetId = prevTarget;
      if (prevTarget && prevF.nodes?.[prevTarget]) {
        previousNode = prevF.nodes[prevTarget];
      }
      break;
    }
  }

  return {
    currentTargetId,
    currentNode,
    lastReassignedStep,
    lastReassignedLine,
    previousTargetId,
    previousNode,
  };
}

export function PointerInspector({
  pointerName: propPointerName,
  frames: propFrames,
  currentStep: propStep,
  containerRef,
}: PointerInspectorProps = {}) {
  const storePointerName = useExecutionStore(
    (state) => state.inspectedPointerName,
  );
  const storeFrames = useExecutionStore((state) => state.frames);
  const storeCurrentStep = useExecutionStore((state) => state.currentStep);
  const setInspectedPointerName = useExecutionStore(
    (state) => state.setInspectedPointerName,
  );
  const setInspectedNodeId = useExecutionStore(
    (state) => state.setInspectedNodeId,
  );

  const inspectedPointerName = propPointerName ?? storePointerName;
  const frames = propFrames ?? storeFrames;
  const currentStep = propStep ?? storeCurrentStep;

  const [isMinimized, setIsMinimized] = useState(false);
  const dragControls = useDragControls();

  const isMobileScreen =
    typeof window !== "undefined" && window.innerWidth < 640;
  const defaultWidth =
    typeof window !== "undefined"
      ? isMobileScreen
        ? Math.min(320, window.innerWidth - 24)
        : 320
      : 320;
  const defaultHeight = isMobileScreen ? 200 : 210;

  const containerW =
    containerRef?.current?.clientWidth ??
    (typeof window !== "undefined" ? window.innerWidth * 0.5 : 800);

  const defaultX =
    typeof window !== "undefined"
      ? isMobileScreen
        ? Math.max(12, Math.round((window.innerWidth - defaultWidth) / 2))
        : Math.max(
            20,
            Math.min(320, Math.round(containerW - defaultWidth - 30)),
          )
      : 320;
  const defaultY = isMobileScreen ? 16 : 24;

  const {
    size,
    handleResizeRight,
    handleResizeBottom,
    handleResizeBottomRight,
  } = usePanelResize({
    initialWidth: defaultWidth,
    initialHeight: defaultHeight,
    minWidth: 260,
    minHeight: 140,
    maxWidth: 600,
    maxHeight: 600,
  });

  const history = useMemo(() => {
    if (!inspectedPointerName || !frames || frames.length === 0) return null;
    return computePointerHistory(inspectedPointerName, frames, currentStep);
  }, [inspectedPointerName, frames, currentStep]);

  if (!inspectedPointerName) return null;

  const themeColor = getPointerThemeColor(inspectedPointerName);
  const displayName = inspectedPointerName.toUpperCase();

  return (
    <motion.div
      key={`pointer-inspector-${inspectedPointerName}`}
      drag
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragConstraints={containerRef}
      dragElastic={0}
      className="nodrag absolute z-[70] select-none shadow-2xl pointer-events-auto"
      style={{
        top: defaultY,
        left: defaultX,
        width: isMobileScreen
          ? Math.min(
              size.width,
              typeof window !== "undefined"
                ? window.innerWidth - 24
                : size.width,
            )
          : size.width,
        height: isMinimized ? "auto" : size.height,
        maxWidth: "calc(100% - 24px)",
        maxHeight: "calc(100% - 32px)",
      }}
    >
      <div className="flex h-full flex-col rounded-lg border border-[#3A3A3A] bg-[#1e1e24]/95 backdrop-blur-md text-foreground font-mono overflow-hidden shadow-2xl pointer-events-auto">
        {/* Header with Drag Handle, Title & Window Controls */}
        <div
          onPointerDown={(e) => {
            const target = e.target as HTMLElement;
            if (target.closest('button, input, select, [role="button"]'))
              return;
            dragControls.start(e);
          }}
          style={{ touchAction: "none" }}
          className="pointer-inspector-drag-handle flex items-center justify-between border-b border-[#3A3A3A] bg-black/40 px-3 py-2 text-xs cursor-grab active:cursor-grabbing pointer-events-auto select-none gap-2"
        >
          <div className="flex items-center gap-2 min-w-0">
            <GripHorizontal className="h-3.5 w-3.5 text-muted shrink-0 pointer-events-none" />
            <Compass className="h-3.5 w-3.5 text-emerald-400 shrink-0 pointer-events-none" />
            <span className="font-semibold text-foreground truncate pointer-events-none">
              {`Pointer: ${displayName}`}
            </span>
            <span
              className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded border shrink-0 pointer-events-none"
              style={{
                color: themeColor,
                borderColor: `${themeColor}40`,
                backgroundColor: `${themeColor}15`,
              }}
            >
              Stack Var
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0 pointer-events-auto z-20">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMinimized(!isMinimized);
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                setIsMinimized(!isMinimized);
              }}
              className="rounded-md p-2 sm:p-1 text-muted hover:bg-white/10 hover:text-foreground active:bg-white/20 transition-colors cursor-pointer touch-manipulation pointer-events-auto"
              title={isMinimized ? "Expand" : "Minimize"}
              aria-label={isMinimized ? "Expand" : "Minimize"}
            >
              <Minus className="h-4 w-4 sm:h-3 sm:w-3" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setInspectedPointerName(null);
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                setInspectedPointerName(null);
              }}
              className="rounded-md p-2 sm:p-1 text-muted hover:bg-white/10 hover:text-red-400 active:bg-red-500/20 active:text-red-400 transition-colors cursor-pointer touch-manipulation pointer-events-auto relative z-30"
              title="Close Pointer Inspector"
              aria-label="Close Pointer Inspector"
            >
              <X className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            </button>
          </div>
        </div>

        {/* Inspector Body Content */}
        {!isMinimized && (
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2 text-xs">
            {/* 1. Current Target Section */}
            <div className="rounded-md border border-[#3A3A3A] bg-black/20 p-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] uppercase font-bold text-muted flex items-center gap-1">
                  <Target className="h-3 w-3 text-emerald-400" />
                  <span>Current Target</span>
                </span>
                {history?.currentTargetId && (
                  <span className="text-[10px] text-muted/60 font-mono">
                    {history.currentTargetId}
                  </span>
                )}
              </div>

              {history?.currentNode ? (
                <div className="flex items-center justify-between mt-1">
                  <span className="font-bold text-sm text-foreground">
                    {`Target: Node(Value: ${history.currentNode.value})`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (history.currentTargetId) {
                        setInspectedNodeId(history.currentTargetId);
                      }
                    }}
                    className="flex items-center gap-1 text-[10.5px] text-emerald-400 hover:text-emerald-300 font-semibold px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 transition-colors cursor-pointer"
                    title="Inspect heap node"
                  >
                    <span>Inspect Node</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 mt-1">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-bold bg-red-950/40 text-red-400 border border-red-800/50">
                    null
                  </span>
                  <span className="text-[11px] text-muted/70 italic">
                    (Target is null or unassigned)
                  </span>
                </div>
              )}
            </div>

            {/* 2. Last Reassigned Section */}
            <div className="rounded-md border border-[#3A3A3A] bg-black/20 p-2">
              <span className="text-[10px] uppercase font-bold text-muted flex items-center gap-1 mb-1">
                <Clock className="h-3 w-3 text-teal-400" />
                <span>Last Reassigned</span>
              </span>
              <div className="text-xs text-foreground mt-0.5">
                {history ? (
                  <span>
                    Last reassigned at{" "}
                    <span className="font-semibold text-teal-300">{`Line ${history.lastReassignedLine}`}</span>{" "}
                    <span className="text-muted">{`(Step ${history.lastReassignedStep})`}</span>
                  </span>
                ) : (
                  <span className="text-muted italic">
                    No reassignment recorded
                  </span>
                )}
              </div>
            </div>

            {/* 3. Previous Target Section */}
            <div className="rounded-md border border-[#3A3A3A] bg-black/20 p-2">
              <span className="text-[10px] uppercase font-bold text-muted flex items-center gap-1 mb-1">
                <CornerDownRight className="h-3 w-3 text-cyan-400" />
                <span>Previous Target</span>
              </span>
              <div className="text-xs text-foreground mt-0.5">
                {history?.previousNode ? (
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-muted-fg">
                      {`Previously: Node(Value: ${history.previousNode.value})`}
                    </span>
                    {history.previousTargetId && (
                      <span className="text-[10px] text-muted/50 font-mono">
                        {history.previousTargetId}
                      </span>
                    )}
                  </div>
                ) : history?.previousTargetId === null ? (
                  <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[11px] font-mono font-bold bg-red-950/30 text-red-400/80 border border-red-800/30">
                    null
                  </span>
                ) : (
                  <span className="text-muted/60 italic">
                    Initial assignment (no previous target)
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Panel Resize Handles */}
        {!isMinimized && (
          <PanelResizeGrip
            onResizeRight={handleResizeRight}
            onResizeBottom={handleResizeBottom}
            onResizeBottomRight={handleResizeBottomRight}
          />
        )}
      </div>
    </motion.div>
  );
}
