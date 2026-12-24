"use client";

import React, { useEffect, useMemo, useRef } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  ReactFlowProvider,
  useReactFlow,
  NodeTypes,
  EdgeTypes,
  Handle,
  Position,
  NodeProps,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { ProblemDef, TestCase, Frame } from "@/types";
import { useExecutionStore } from "@/lib/store/execution-store";
import { useThemeStore } from "@/lib/store/theme-store";
import { StandardExecutionPanel } from "./StandardExecutionPanel";
import { EmptyState } from "../workspace/EmptyState";
import { PointerBadge } from "./PointerBadge";
import { CycleEdge } from "./CycleEdge";
import { ResizableNodeInspector } from "./ResizableNodeInspector";
import { useSmartViewport } from "../player/useSmartViewport";
import { AlertCircle, Sparkles, Repeat } from "lucide-react";

export interface ImplicitGraphVisualizerProps {
  problem: ProblemDef;
  activeTestCase?: TestCase;
  allTestCases?: TestCase[];
}

function VirtualSequenceNodeComponent({ id, data }: NodeProps) {
  const {
    val,
    pointers = [],
    isHappy,
    isCycle,
    isActive,
    activePointerColor,
    visualizerType = "implicit-graph",
  } = data as any;

  const isDark = useThemeStore((state) => state.theme === "dark");
  const activeBorderColor =
    activePointerColor ||
    (isHappy ? (isDark ? "#10b981" : "#007a6c") : isDark ? "#FFA116" : "#9a5200");

  const baseStyle: React.CSSProperties = isActive
    ? isDark
      ? {
          borderColor: activeBorderColor,
          boxShadow: `0 0 16px ${activeBorderColor}55`,
          transform: "scale(1.04)",
        }
      : {
          borderColor: activeBorderColor,
          boxShadow: `0 0 0 3px ${activeBorderColor}22, 0 4px 12px rgba(31, 35, 40, 0.08)`,
          transform: "scale(1.04)",
        }
    : {};

  let statusClasses = "border-border bg-panel text-foreground shadow-xs dark:shadow-none";
  if (isHappy) {
    statusClasses =
      "border-emerald-600/70 dark:border-emerald-500/80 bg-emerald-500/12 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-400 ring-2 ring-emerald-500/30 dark:ring-emerald-500/40 shadow-sm dark:shadow-[0_0_20px_rgba(16,185,129,0.25)]";
  } else if (isCycle) {
    statusClasses =
      "border-amber-500/80 bg-amber-100/70 text-amber-900 dark:bg-amber-950/30 dark:text-amber-300 ring-1 ring-amber-500/40";
  }

  return (
    <div
      style={baseStyle}
      onClick={() => useExecutionStore.getState().setInspectedNodeId(id)}
      className={`relative flex h-14 w-20 items-center justify-center rounded-xl border font-mono select-none transition-all duration-200 cursor-pointer ${statusClasses}`}
    >
      {/* Floating Pointer Badges dynamically attached above this node */}
      {pointers.length > 0 && (
        <div className="absolute -top-7 flex w-full items-center justify-center gap-1 z-30">
          {pointers.map((pointerName: string) => (
            <PointerBadge
              key={pointerName}
              name={pointerName}
              nodeId={id}
              nodeVal={val}
              visualizerType={visualizerType}
              activePointers={pointers}
            />
          ))}
        </div>
      )}

      {/* Happy State Badge */}
      {isHappy && (
        <span className="absolute -bottom-3 rounded-full bg-emerald-500 px-2 py-0.5 text-[9px] font-sans font-bold text-white shadow-xs flex items-center gap-0.5 tracking-wider uppercase">
          <Sparkles className="h-2.5 w-2.5" /> Happy
        </span>
      )}

      {/* Cycle State Badge */}
      {isCycle && !isHappy && (
        <span className="absolute -bottom-3 rounded-full bg-amber-500/90 px-1.5 py-0.5 text-[9px] font-sans font-medium text-black shadow-xs flex items-center gap-0.5">
          <Repeat className="h-2.5 w-2.5" /> Cycle
        </span>
      )}

      {/* Target Handles */}
      <Handle
        type="target"
        position={Position.Left}
        id="target-left"
        className="!h-2 !w-2 !border-none !bg-border hover:!bg-emerald-400 transition-colors"
      />
      <Handle
        type="target"
        position={Position.Bottom}
        id="target-bottom"
        className="!h-1 !w-1 !border-none !bg-transparent opacity-0 pointer-events-none"
      />

      {/* Centered Monospace Value */}
      <span className="text-base font-bold tracking-tight">{val}</span>

      {/* Source Handles */}
      <Handle
        type="source"
        position={Position.Right}
        id="source-right"
        className="!h-2 !w-2 !border-none !bg-border hover:!bg-emerald-400 transition-colors"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="source-bottom"
        className="!h-1 !w-1 !border-none !bg-transparent opacity-0 pointer-events-none"
      />
    </div>
  );
}

const NODE_TYPES: NodeTypes = {
  virtualSequenceNode: VirtualSequenceNodeComponent,
};

const EDGE_TYPES: EdgeTypes = {
  cycleEdge: CycleEdge,
};

export interface ComputeImplicitGraphParams {
  problem: ProblemDef;
  activeTestCase?: TestCase;
  frames?: Frame[];
  currentStep: number;
  currentVars?: Record<string, any>;
  isDark?: boolean;
}

export function computeImplicitGraph({
  problem,
  activeTestCase,
  frames,
  currentStep,
  currentVars: explicitVars,
  isDark = true,
}: ComputeImplicitGraphParams) {
  const defaultEdgeColor = isDark ? "#8A8A8A" : "#6e7681";
  const cycleEdgeColor = isDark ? "#FFA116" : "#d97706";
  const currentFrame =
    frames && frames.length > 0 && currentStep < frames.length
      ? frames[currentStep]
      : null;
  const currentVars =
    explicitVars || (currentFrame?.variables as Record<string, any>) || {};

  const initialN =
    activeTestCase?.input?.n ??
    activeTestCase?.input?.num ??
    activeTestCase?.input?.val ??
    (Array.isArray((activeTestCase as any)?.inputs) &&
    typeof (activeTestCase as any).inputs[0] === "number"
      ? (activeTestCase as any).inputs[0]
      : undefined) ??
    (typeof activeTestCase?.input === "number"
      ? activeTestCase.input
      : undefined);

  if (!frames || frames.length === 0) {
    if (initialN !== undefined) {
      return {
        nodes: [
          {
            id: `vnode-${initialN}`,
            type: "virtualSequenceNode",
            position: { x: 40, y: 120 },
            zIndex: 10,
            data: {
              val: initialN,
              pointers: ["n"],
              isHappy: initialN === 1,
              isCycle: false,
              isActive: true,
              visualizerType:
                problem.visualizerConfig?.type ||
                problem.visualizerType ||
                "implicit-graph",
            },
          },
        ],
        edges: [],
      };
    }
    return { nodes: [], edges: [] };
  }

  const maxStep = Math.min(currentStep, frames.length - 1);
  const isHappyProblem =
    problem.id === "happy-number" || problem.slug === "happy-number";

  // Collect all reached scalar values up to maxStep
  const reachedValues = new Set<number>();
  for (let i = 0; i <= maxStep; i++) {
    const f = frames[i];
    if (!f || !f.variables) continue;
    for (const v of Object.values(f.variables)) {
      if (typeof v === "number") {
        reachedValues.add(v);
      }
    }
  }

  const sequenceValues: number[] = [];
  const seen = new Set<number>();
  let cycleSourceVal: number | null = null;
  let cycleTargetVal: number | null = null;

  if (isHappyProblem && initialN !== undefined) {
    // Check if any single variable has repeated a value in its history (e.g. fast looping back to 4)
    let hasRepeatedInHistory = false;
    const varHistories = new Map<string, number[]>();
    for (let i = 0; i <= maxStep; i++) {
      const f = frames[i];
      if (!f || !f.variables) continue;
      for (const [k, v] of Object.entries(f.variables)) {
        if (typeof v === "number") {
          if (!varHistories.has(k)) varHistories.set(k, []);
          const hist = varHistories.get(k)!;
          if (hist.length === 0 || hist[hist.length - 1] !== v) {
            if (hist.includes(v)) {
              hasRepeatedInHistory = true;
            }
            hist.push(v);
          }
        }
      }
    }

    const isFinalFrame = maxStep >= frames.length - 1;
    const canFormCycle = isFinalFrame || hasRepeatedInHistory;

    // For Happy Number, strictly follow the single-step sequence chain: 19 -> 82 -> 68 -> 100 -> 1
    let curr = initialN;
    sequenceValues.push(curr);
    seen.add(curr);

    while (sequenceValues.length < 50) {
      const next = getSumOfSquares(curr);

      if (!reachedValues.has(next)) {
        // Probe downstream: check if next can reach an unseen reached value
        let canReachUnseenReached = false;
        let canReachCycleClosure = false;

        // 1. Can next reach an unseen value that has been reached by any pointer?
        for (const rv of reachedValues) {
          if (!seen.has(rv)) {
            let probe = next;
            const probeSeen = new Set<number>();
            while (
              probe !== 1 &&
              !probeSeen.has(probe) &&
              probeSeen.size < 50
            ) {
              probeSeen.add(probe);
              if (probe === rv) {
                canReachUnseenReached = true;
                break;
              }
              probe = getSumOfSquares(probe);
            }
            if (canReachUnseenReached) break;
          }
        }

        // 2. If a cycle was traversed in variable histories or on the final frame, allow closing the cycle
        if (!canReachUnseenReached && canFormCycle) {
          let probe = next;
          const probeSeen = new Set<number>();
          while (probe !== 1 && !probeSeen.has(probe) && probeSeen.size < 50) {
            probeSeen.add(probe);
            if (seen.has(probe)) {
              canReachCycleClosure = true;
              break;
            }
            probe = getSumOfSquares(probe);
          }
        }

        if (!canReachUnseenReached && !canReachCycleClosure) {
          break;
        }
      }

      if (seen.has(next)) {
        cycleSourceVal = curr;
        cycleTargetVal = next;
        break;
      }

      seen.add(next);
      sequenceValues.push(next);
      curr = next;

      if (curr === 1) {
        break; // Terminal happy state
      }
    }
  } else {
    // Generic tracked sequence variable deduplication
    const trackedSeqVar = getTrackedSequenceVariable(frames, initialN);
    const startVal =
      initialN !== undefined
        ? initialN
        : typeof frames[0]?.variables?.[trackedSeqVar] === "number"
          ? (frames[0].variables[trackedSeqVar] as number)
          : undefined;

    if (startVal !== undefined) {
      sequenceValues.push(startVal);
      seen.add(startVal);
    }

    for (let i = 0; i <= maxStep; i++) {
      const f = frames[i];
      if (!f || !f.variables) continue;
      const val = f.variables[trackedSeqVar];
      if (typeof val === "number") {
        const lastVal =
          sequenceValues.length > 0
            ? sequenceValues[sequenceValues.length - 1]
            : undefined;
        if (lastVal === undefined) {
          sequenceValues.push(val);
          seen.add(val);
        } else if (val !== lastVal) {
          if (seen.has(val)) {
            cycleSourceVal = lastVal;
            cycleTargetVal = val;
          } else {
            seen.add(val);
            sequenceValues.push(val);
          }
        }
      }
    }
  }

  // Dynamic variable mapping: attach WHATEVER scalar variables are in currentFrame.variables
  const matchingPointersMap = new Map<number, string[]>();
  for (const [varName, varVal] of Object.entries(currentVars)) {
    if (typeof varVal === "number") {
      if (!matchingPointersMap.has(varVal)) {
        matchingPointersMap.set(varVal, []);
      }
      matchingPointersMap.get(varVal)!.push(varName);
    }
  }

  const flowNodes: any[] = [];
  const flowEdges: any[] = [];

  const COL_SPACING = 220;
  const ROW_Y = 120;

  sequenceValues.forEach((val, colIdx) => {
    const ptrs = matchingPointersMap.get(val) || [];
    const isHappy = val === 1;
    const isCycle = cycleTargetVal === val;
    const isActive = ptrs.length > 0;

    flowNodes.push({
      id: `vnode-${val}`,
      type: "virtualSequenceNode",
      position: { x: colIdx * COL_SPACING + 40, y: ROW_Y },
      zIndex: 10,
      data: {
        val,
        pointers: ptrs,
        isHappy,
        isCycle,
        isActive,
        visualizerType:
          problem.visualizerConfig?.type ||
          problem.visualizerType ||
          "implicit-graph",
      },
    });
  });

  // Forward smoothstep edges between consecutive values
  for (let i = 0; i < sequenceValues.length - 1; i++) {
    const fromVal = sequenceValues[i];
    const toVal = sequenceValues[i + 1];
    const isTraversed =
      currentVars.slow === toVal || currentVars.fast === toVal;

    flowEdges.push({
      id: `e-${fromVal}-${toVal}`,
      source: `vnode-${fromVal}`,
      target: `vnode-${toVal}`,
      sourceHandle: "source-right",
      targetHandle: "target-left",
      type: "smoothstep",
      pathOptions: { borderRadius: 12, offset: 24 },
      zIndex: 1,
      animated: isTraversed,
      style: isTraversed
        ? { stroke: "#10B981", strokeWidth: 3 }
        : { stroke: defaultEdgeColor, strokeWidth: 2 },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: isTraversed ? "#10B981" : defaultEdgeColor,
        width: 14,
        height: 14,
      },
    });
  }

  // Cycle back-edge if a topological cycle loop is formed
  if (
    cycleSourceVal !== null &&
    cycleTargetVal !== null &&
    sequenceValues.includes(cycleSourceVal) &&
    sequenceValues.includes(cycleTargetVal)
  ) {
    flowEdges.push({
      id: `e-cycle-${cycleSourceVal}-${cycleTargetVal}`,
      source: `vnode-${cycleSourceVal}`,
      target: `vnode-${cycleTargetVal}`,
      sourceHandle: "source-bottom",
      targetHandle: "target-bottom",
      type: "cycleEdge",
      zIndex: 1,
      animated: true,
      style: { stroke: cycleEdgeColor, strokeWidth: 2.5 },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: cycleEdgeColor,
        width: 16,
        height: 16,
      },
    });
  }

  return { nodes: flowNodes, edges: flowEdges };
}

function ImplicitGraphFlowCanvas({
  problem,
  activeTestCase,
}: {
  problem: ProblemDef;
  activeTestCase?: TestCase;
}) {
  const activeCaseIndex = useExecutionStore(
    (state) => state.activeTestCaseIndex,
  );
  const theme = useThemeStore((state) => state.theme);
  const isDark = theme === "dark";

  const isDebugMode = useExecutionStore((state) => state.isDebugMode);
  const isFullScreen = useExecutionStore((state) => state.isFullScreen);
  const frames = useExecutionStore((state) => state.frames);
  const currentStep = useExecutionStore((state) => state.currentStep);
  const isPlayerOpen = useExecutionStore((state) => state.isPlayerOpen);
  const jumpToCrashFrame = useExecutionStore((state) => state.jumpToCrashFrame);
  const executionResult = useExecutionStore((state) => state.executionResult);

  const { fitView } = useReactFlow();
  const flowContainerRef = useRef<HTMLDivElement>(null);

  // Smart Viewport Auto-Follow
  const { onMoveStart } = useSmartViewport(flowContainerRef);

  const currentFrame =
    frames && frames.length > 0 && currentStep < frames.length
      ? frames[currentStep]
      : null;

  const { nodes, edges } = useMemo(() => {
    const currentVars = (currentFrame?.variables as Record<string, any>) || {};
    return computeImplicitGraph({
      problem,
      activeTestCase,
      frames,
      currentStep,
      currentVars,
      isDark,
    });
  }, [problem, activeTestCase, frames, currentStep, currentFrame, isDark]);

  // Smooth fitView on testcase, frame, or step change
  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: 0.25, duration: 400 });
    }, 50);
    return () => clearTimeout(timer);
  }, [activeTestCase?.id, activeCaseIndex, frames, isPlayerOpen, fitView]);

  const nodeCount = nodes.length;
  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: 0.25, duration: 300 });
    }, 30);
    return () => clearTimeout(timer);
  }, [nodeCount, fitView]);

  // Re-fit view when container resizes (e.g. split view allotment resize or fullscreen exit)
  useEffect(() => {
    const el = flowContainerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const observer = new ResizeObserver(() => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        fitView({ padding: 0.25, duration: 300 });
      }, 100);
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      if (debounceTimer) clearTimeout(debounceTimer);
    };
  }, [fitView]);

  // Re-fit view after fullscreen transition completes (~300ms allotment transition)
  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: 0.25, duration: 350 });
    }, 320);
    return () => clearTimeout(timer);
  }, [isFullScreen, fitView]);

  return (
    <div
      ref={flowContainerRef}
      className="relative flex-1 min-h-0 h-full w-full overflow-hidden bg-background"
    >
      {/* Error Banner */}
      {executionResult?.error && isDebugMode && (
        <div className="absolute top-2.5 md:top-12 left-2.5 z-20 flex items-center gap-2 rounded-lg border border-error-border bg-error-surface px-3 py-1.5 text-xs text-error-fg shadow-xs">
          <AlertCircle className="h-4 w-4 shrink-0 text-error-fg" />
          <span>Execution encountered an error at step {currentStep}</span>
          <button
            type="button"
            onClick={jumpToCrashFrame}
            className="shrink-0 rounded-md bg-red-600 hover:bg-red-500 px-2.5 py-1 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer active:scale-95 whitespace-nowrap"
          >
            Jump to Crash Frame
          </button>
        </div>
      )}

      <ReactFlow
        key={`flow-canvas-${activeTestCase?.id ?? activeCaseIndex}`}
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        className="flex-1 min-h-0 h-full w-full"
        style={{ width: "100%", height: "100%" }}
        defaultEdgeOptions={{
          type: "smoothstep",
          zIndex: 1,
        }}
        fitView
        fitViewOptions={{ padding: 0.25, minZoom: 0.75, maxZoom: 1.2 }}
        minZoom={0.5}
        maxZoom={2}
        nodesDraggable={true}
        nodesConnectable={false}
        elementsSelectable={true}
        panOnDrag={true}
        zoomOnPinch={true}
        zoomOnDoubleClick={true}
        preventScrolling={false}
        proOptions={{ hideAttribution: true }}
        onMoveStart={onMoveStart}
      >
        <Background color={isDark ? "#303030" : "#cfd4dc"} gap={16} size={1} />
        <Controls
          showInteractive={false}
          position="bottom-right"
          className="!absolute !bottom-2 !right-2 !left-auto !top-auto !m-0 !bg-panel !border-border !fill-foreground !shadow-md [&>button]:!bg-panel [&>button]:!border-border [&>button]:!fill-foreground [&>button:hover]:!bg-panel-hover scale-90 sm:scale-100 origin-bottom-right"
        />
      </ReactFlow>

      {/* Floating Resizable Node Inspector adapted for Implicit Graphs */}
      {isDebugMode && (
        <ResizableNodeInspector
          containerRef={flowContainerRef}
          visualizerType={
            problem.visualizerConfig?.type ||
            problem.visualizerType ||
            "implicit-graph"
          }
          visualizerConfig={problem.visualizerConfig}
        />
      )}
    </div>
  );
}

function getSumOfSquares(n: number): number {
  let sum = 0;
  let num = Math.abs(n);
  while (num > 0) {
    const digit = num % 10;
    sum += digit * digit;
    num = Math.floor(num / 10);
  }
  return sum;
}

function getTrackedSequenceVariable(
  frames: Frame[],
  _initialVal?: number,
): string {
  if (!frames || frames.length === 0) return "n";

  const varValueCounts = new Map<string, Set<number>>();
  for (const f of frames) {
    if (!f.variables) continue;
    for (const [k, v] of Object.entries(f.variables)) {
      if (typeof v === "number") {
        if (!varValueCounts.has(k)) {
          varValueCounts.set(k, new Set());
        }
        varValueCounts.get(k)!.add(v);
      }
    }
  }

  if ((varValueCounts.get("n")?.size ?? 0) > 1) return "n";
  if ((varValueCounts.get("slow")?.size ?? 0) > 1) return "slow";
  if ((varValueCounts.get("tortoise")?.size ?? 0) > 1) return "tortoise";
  if ((varValueCounts.get("curr")?.size ?? 0) > 1) return "curr";
  if ((varValueCounts.get("current")?.size ?? 0) > 1) return "current";

  for (const [varName, values] of varValueCounts.entries()) {
    if (values.size > 1 && varName !== "fast" && varName !== "hare") {
      return varName;
    }
  }

  const firstVars = frames[0]?.variables || {};
  if ("n" in firstVars) return "n";
  if ("slow" in firstVars) return "slow";
  if ("curr" in firstVars) return "curr";

  return "n";
}

export function ImplicitGraphVisualizer({
  problem,
}: ImplicitGraphVisualizerProps) {
  const isDebugMode = useExecutionStore((state) => state.isDebugMode);

  return (
    <StandardExecutionPanel
      problem={problem}
      visualizerTabTitle="Sequence Visualizer"
    >
      {({ activeTestCase }) => (
        <div className="relative flex-1 min-h-0 h-full w-full overflow-hidden flex flex-col">
          <div
            aria-hidden={!isDebugMode}
            className={
              !isDebugMode
                ? "invisible pointer-events-none opacity-0 transition-opacity duration-150 absolute inset-0"
                : "relative flex-1 min-h-0 h-full w-full flex flex-col"
            }
          >
            <ReactFlowProvider>
              <ImplicitGraphFlowCanvas
                problem={problem}
                activeTestCase={activeTestCase}
              />
            </ReactFlowProvider>
          </div>
          {!isDebugMode && <EmptyState />}
        </div>
      )}
    </StandardExecutionPanel>
  );
}
