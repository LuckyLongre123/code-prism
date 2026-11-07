"use client";

import { getPointerThemeColor } from "@/lib/graph/frame-layout";
import { PanelResizeGrip, usePanelResize } from "@/lib/hooks/usePanelResize";
import { useExecutionStore } from "@/lib/store/execution-store";
import { NodeData } from "@/types";
import { motion, useDragControls } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Compass,
  Database,
  GripHorizontal,
  Minus,
  Route,
  X,
} from "lucide-react";
import React, { useMemo, useState } from "react";

export interface ResizableNodeInspectorProps {
  containerRef?: React.RefObject<HTMLDivElement | null>;
  nodeId?: string | null;
  frames?: any[];
  currentStep?: number;
  visualizerType?: string;
  visualizerConfig?: { type: string };
}

export interface PathItem {
  label: string;
  isCurrent?: boolean;
  isNull?: boolean;
  isCycle?: boolean;
}

export function computePathPreview(
  startId: string,
  nodes?: Record<string, NodeData>,
): { items: PathItem[]; hasCycle?: boolean } {
  if (!nodes || !nodes[startId]) {
    return { items: [{ label: "N/A" }] };
  }

  const items: PathItem[] = [];
  const visited = new Set<string>();
  let currId: string | null = startId;
  const MAX_HOPS = 5;

  while (currId && nodes[currId]) {
    if (visited.has(currId)) {
      items.push({ label: "[Cycle]", isCycle: true });
      return { items, hasCycle: true };
    }
    visited.add(currId);
    items.push({
      label: String(nodes[currId].value),
      isCurrent: currId === startId,
    });
    currId = nodes[currId].nextId;

    if (items.length >= MAX_HOPS && currId) {
      items.push({ label: "..." });
      return { items };
    }
  }

  items.push({ label: "null", isNull: true });
  return { items };
}

export function ResizableNodeInspector({
  containerRef,
  nodeId: propNodeId,
  frames: propFrames,
  currentStep: propStep,
  visualizerType: propVisualizerType,
  visualizerConfig,
}: ResizableNodeInspectorProps = {}) {
  const storeNodeId = useExecutionStore((state) => state.inspectedNodeId);
  const setInspectedNodeId = useExecutionStore(
    (state) => state.setInspectedNodeId,
  );
  const storeFrames = useExecutionStore((state) => state.frames);
  const storeCurrentStep = useExecutionStore((state) => state.currentStep);

  const inspectedNodeId = propNodeId !== undefined ? propNodeId : storeNodeId;
  const frames = propFrames ?? storeFrames;
  const currentStep = propStep ?? storeCurrentStep;

  const mode = visualizerConfig?.type ?? propVisualizerType ?? "linked-list";
  const isImplicitGraph =
    mode === "implicit-graph" ||
    (inspectedNodeId?.startsWith("vnode-") ?? false);

  const [isMinimized, setIsMinimized] = useState(false);
  const dragControls = useDragControls();

  const isMobileScreen =
    typeof window !== "undefined" && window.innerWidth < 640;
  const defaultWidth =
    typeof window !== "undefined"
      ? isMobileScreen
        ? Math.min(340, window.innerWidth - 24)
        : 340
      : 340;
  const defaultHeight = isMobileScreen ? 230 : 240;

  const containerW =
    containerRef?.current?.clientWidth ??
    (typeof window !== "undefined" ? window.innerWidth * 0.5 : 800);

  const defaultX =
    typeof window !== "undefined"
      ? isMobileScreen
        ? Math.max(12, Math.round((window.innerWidth - defaultWidth) / 2))
        : Math.max(
            20,
            Math.min(350, Math.round(containerW - defaultWidth - 20)),
          )
      : 350;
  const defaultY = isMobileScreen ? 16 : 20;

  const {
    size,
    handleResizeRight,
    handleResizeBottom,
    handleResizeBottomRight,
  } = usePanelResize({
    initialWidth: defaultWidth,
    initialHeight: defaultHeight,
    minWidth: 260,
    minHeight: 160,
    maxWidth: 700,
    maxHeight: 700,
  });

  const activeFrame =
    frames && frames.length > 0 ? frames[currentStep] : undefined;
  const node = inspectedNodeId
    ? activeFrame?.nodes?.[inspectedNodeId]
    : undefined;
  const nextNode = node?.nextId ? activeFrame?.nodes?.[node.nextId] : null;

  const virtualVal = inspectedNodeId?.startsWith("vnode-")
    ? Number(inspectedNodeId.replace("vnode-", ""))
    : undefined;

  // Find all pointers currently referencing this node
  const activePointers = useMemo(() => {
    if (!inspectedNodeId) return [];
    if (
      isImplicitGraph &&
      virtualVal !== undefined &&
      !isNaN(virtualVal) &&
      activeFrame?.variables
    ) {
      return Object.entries(activeFrame.variables)
        .filter(([, v]) => v === virtualVal)
        .map(([name]) => name);
    }
    const pointers = activeFrame?.pointers ?? {};
    return Object.entries(pointers)
      .filter(([, targetId]) => targetId === inspectedNodeId)
      .map(([name]) => name);
  }, [
    inspectedNodeId,
    isImplicitGraph,
    virtualVal,
    activeFrame?.pointers,
    activeFrame?.variables,
  ]);

  // Compute Path Preview from current node
  const pathPreview = useMemo(() => {
    if (isImplicitGraph || !inspectedNodeId || !activeFrame?.nodes) {
      return { items: [{ label: "N/A" }] };
    }
    return computePathPreview(inspectedNodeId, activeFrame.nodes);
  }, [inspectedNodeId, activeFrame?.nodes, isImplicitGraph]);

  // Find the last frame up to currentStep that mutated this node (O(1) fast lookup with fallback)
  const lastMutation = useMemo(() => {
    if (!node) return null;
    if (node.lastMutated) {
      return node.lastMutated;
    }
    if (!inspectedNodeId || !frames || frames.length === 0 || currentStep < 0)
      return null;
    let lastStep = -1;
    let lastLine = -1;
    let prevVal: number | undefined;
    let prevNext: string | null | undefined;

    for (let i = 0; i <= currentStep; i++) {
      const f = frames[i];
      const n = f.nodes?.[inspectedNodeId];
      if (!n) continue;

      if (
        prevVal === undefined ||
        n.value !== prevVal ||
        n.nextId !== prevNext
      ) {
        prevVal = n.value;
        prevNext = n.nextId;
        lastStep = f.step;
        lastLine = f.line;
      }
    }

    if (lastStep >= 0 && lastLine > 0) {
      return { step: lastStep, line: lastLine };
    }
    return null;
  }, [node, inspectedNodeId, frames, currentStep]);

  if (!inspectedNodeId) return null;

  const panelTitle = isImplicitGraph
    ? virtualVal !== undefined && !isNaN(virtualVal)
      ? `Node (Value: ${virtualVal})`
      : "Virtual Node Inspector"
    : node !== undefined
      ? `Node (Value: ${node.value})`
      : "Node Inspector";

  return (
    <motion.div
      key={`node-inspector-${inspectedNodeId}`}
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
      <div className="flex h-full flex-col rounded-lg border border-[#3A3A3A] bg-[#262626]/95 backdrop-blur-md text-foreground font-mono overflow-hidden shadow-2xl pointer-events-auto">
        {/* Header with Drag Handle, Title & Window Controls */}
        <div
          onPointerDown={(e) => {
            const target = e.target as HTMLElement;
            if (target.closest('button, input, select, [role="button"]'))
              return;
            dragControls.start(e);
          }}
          style={{ touchAction: "none" }}
          className="node-inspector-drag-handle flex items-center justify-between border-b border-[#3A3A3A] bg-black/40 px-3 py-2 text-xs cursor-grab active:cursor-grabbing pointer-events-auto select-none gap-2"
        >
          <div className="flex items-center gap-2 min-w-0">
            <GripHorizontal className="h-3.5 w-3.5 text-muted shrink-0 pointer-events-none" />
            <Database className="h-3.5 w-3.5 text-easy shrink-0 pointer-events-none" />
            <span className="font-semibold text-foreground truncate pointer-events-none">
              {panelTitle}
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
                setInspectedNodeId(null);
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                setInspectedNodeId(null);
              }}
              className="rounded-md p-2 sm:p-1 text-muted hover:bg-white/10 hover:text-red-400 active:bg-red-500/20 active:text-red-400 transition-colors cursor-pointer touch-manipulation pointer-events-auto relative z-30"
              title="Close Inspector"
              aria-label="Close Inspector"
            >
              <X className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            </button>
          </div>
        </div>

        {/* Inspector Body Content */}
        {!isMinimized && (
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 text-xs">
            {/* Primary Properties */}
            {isImplicitGraph ? (
              <div className="rounded-md border border-[#3A3A3A] bg-black/20 p-2">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-[10px] uppercase font-bold text-muted">
                    Scalar Value
                  </span>
                  <span className="text-[10px] text-zinc-400 font-mono">
                    {inspectedNodeId}
                  </span>
                </div>
                <span className="text-base font-bold text-foreground">
                  Value:{" "}
                  {virtualVal !== undefined && !isNaN(virtualVal)
                    ? virtualVal
                    : "N/A"}
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                <div className="rounded-md border border-[#3A3A3A] bg-black/20 p-1.5">
                  <span className="text-[10px] uppercase font-bold text-muted block mb-0.5">
                    Value (.val)
                  </span>
                  <span className="text-sm font-bold text-foreground">
                    {node !== undefined ? node.value : "N/A"}
                  </span>
                </div>

                <div className="rounded-md border border-[#3A3A3A] bg-black/20 p-1.5">
                  <span className="text-[10px] uppercase font-bold text-muted block mb-0.5">
                    Next Pointer (.next)
                  </span>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground truncate min-h-[20px]">
                    {node?.nextId ? (
                      <>
                        <ArrowRight className="h-3 w-3 text-easy shrink-0" />
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-easy/15 border border-easy/40 text-easy text-[11px] font-mono font-semibold">
                          Node({nextNode ? nextNode.value : "?"})
                        </span>
                      </>
                    ) : (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-white/10 border border-white/20 text-muted/70 text-[11px] font-mono font-medium">
                        null
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Last Mutated Info */}
            <div className="flex items-center justify-between rounded-md border border-[#3A3A3A] bg-black/20 px-2 py-1 text-xs">
              <span className="text-[10px] uppercase font-bold text-muted flex items-center gap-1.5">
                <Clock className="h-3 w-3 text-amber-400 shrink-0" />
                <span>Last Mutated</span>
              </span>
              <span className="text-xs font-mono font-semibold text-amber-300">
                {lastMutation ? (
                  lastMutation.step <= 1 ? (
                    `Initial Input (Line ${lastMutation.line})`
                  ) : (
                    `Line ${lastMutation.line} (Step ${lastMutation.step})`
                  )
                ) : (
                  <span className="text-muted/60 italic">Unchanged</span>
                )}
              </span>
            </div>

            {/* Active Pointers */}
            <div>
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase text-muted mb-1">
                <Compass className="h-3 w-3 text-easy" />
                <span>Active Pointers</span>
              </div>
              {activePointers.length === 0 ? (
                <div className="rounded-md border border-[#3A3A3A]/60 bg-black/10 px-2 py-1.5 text-center text-muted/60 italic text-[10.5px]">
                  No pointers currently targeting this node
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {activePointers.map((pName) => {
                    const color = getPointerThemeColor(pName);
                    return (
                      <span
                        key={pName}
                        className="px-1.5 py-0.5 rounded text-[10.5px] font-bold uppercase tracking-wider border shadow-xs"
                        style={{
                          color,
                          backgroundColor: `${color}18`,
                          borderColor: `${color}40`,
                        }}
                      >
                        {pName}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Path Preview - Hidden in implicit-graph mode */}
            {!isImplicitGraph && (
              <div>
                <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase text-muted mb-1">
                  <Route className="h-3 w-3 text-sky-400" />
                  <span>Path Preview</span>
                </div>
                <div className="rounded-md border border-[#3A3A3A] bg-black/20 p-1.5 font-mono text-xs text-foreground overflow-x-auto whitespace-nowrap scrollbar-hide">
                  <div className="flex items-center gap-1.5">
                    {pathPreview.items.map((item, idx) => (
                      <React.Fragment key={idx}>
                        {idx > 0 && (
                          <span className="text-muted/50 select-none">→</span>
                        )}
                        {item.isCycle ? (
                          <span className="px-1.5 py-0.5 rounded bg-red-500/20 border border-red-500/40 text-red-400 font-bold text-[11px]">
                            [Cycle]
                          </span>
                        ) : item.isNull ? (
                          <span className="px-1.5 py-0.5 rounded bg-white/10 text-muted/70 text-[11px] font-mono">
                            null
                          </span>
                        ) : item.isCurrent ? (
                          <span className="px-1.5 py-0.5 rounded bg-easy/20 border border-easy/40 text-easy font-bold text-[11px]">
                            {item.label}
                          </span>
                        ) : (
                          <span className="text-foreground/90 font-medium text-[11px]">
                            {item.label}
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      {!isMinimized && (
        <PanelResizeGrip
          onResizeBottomRight={handleResizeBottomRight}
          onResizeRight={handleResizeRight}
          onResizeBottom={handleResizeBottom}
        />
      )}
    </motion.div>
  );
}
