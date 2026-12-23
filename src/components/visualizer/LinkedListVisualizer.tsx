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
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { ProblemDef, TestCase } from "@/types";
import { useThemeStore } from "@/lib/store/theme-store";
import { computeInitialGraph } from "@/lib/graph/layout";
import { computeFrameGraph } from "@/lib/graph/frame-layout";
import { useSmartViewport } from "../player/useSmartViewport";
import { LinkedListNode } from "./LinkedListNode";
import { CycleEdge } from "./CycleEdge";
import { EmptyState } from "../workspace/EmptyState";
import { AlertCircle, GitBranch, Layers } from "lucide-react";
import { useExecutionStore } from "@/lib/store/execution-store";
import { ResizableNodeInspector } from "./ResizableNodeInspector";
import { PointerInspector } from "./PointerInspector";
import {
  StandardExecutionPanel,
  getTestCaseVariables,
  getRawSourceLines,
  formatVariableValue,
} from "./StandardExecutionPanel";

export { getTestCaseVariables, getRawSourceLines, formatVariableValue };

interface LinkedListVisualizerProps {
  problem: ProblemDef;
}

const NODE_TYPES: NodeTypes = {
  linkedListNode: LinkedListNode,
};

const EDGE_TYPES: EdgeTypes = {
  cycleEdge: CycleEdge,
};

function VisualizerFlowCanvas({
  problem,
  activeTestCase,
}: {
  problem: ProblemDef;
  activeTestCase?: TestCase;
  allTestCases?: TestCase[];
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
  const layoutMode = useExecutionStore((state) => state.layoutMode);
  const toggleLayoutMode = useExecutionStore((state) => state.toggleLayoutMode);

  const { fitView } = useReactFlow();
  const flowContainerRef = useRef<HTMLDivElement>(null);

  // Smart Viewport Auto-Follow: Camera smoothly follows the active node during stepping
  const { onMoveStart } = useSmartViewport(flowContainerRef);

  const { nodes, edges } = useMemo(() => {
    if (frames && frames.length > 0 && currentStep < frames.length) {
      const frame = frames[currentStep];
      const prevFrame = currentStep > 0 ? frames[currentStep - 1] : undefined;
      const result = computeFrameGraph(frame, problem, prevFrame, layoutMode);
      return { nodes: result.nodes, edges: result.edges, truncated: false };
    }
    if (!activeTestCase) {
      return { nodes: [], edges: [], truncated: false };
    }
    return computeInitialGraph(problem, activeTestCase);
  }, [frames, currentStep, problem, activeTestCase, layoutMode]);

  // Re-fit view smoothly whenever test case changes, active index changes, frames update, or player opens/closes
  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: 0.25, duration: 400 });
    }, 50);
    return () => clearTimeout(timer);
  }, [
    activeTestCase?.id,
    activeCaseIndex,
    frames,
    isPlayerOpen,
    layoutMode,
    fitView,
  ]);

  // Canvas Auto-Layout: When node count changes in the current frame, refit the view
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
      {/* Subtle Error Step Indicator Banner if execution halted on an error */}
      {executionResult?.error && isDebugMode && (
        <div className="absolute top-2.5 md:top-12 left-2.5 z-20 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 dark:bg-error-surface dark:border-error-border px-3 py-1.5 text-xs text-red-500 dark:text-error-fg shadow-xs">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-500 dark:text-error-fg" />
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

      {/* Layout Mode Quick Toggle Button */}
      {isDebugMode && (
        <div
          className={`absolute ${executionResult?.error ? "top-14" : "top-2.5"} left-2.5 z-20 flex items-center gap-1.5 rounded-lg border border-border/80 bg-panel/90 backdrop-blur-xs px-2.5 py-1 text-xs text-foreground shadow-xs select-none`}
        >
          <span className="text-[11px] text-muted font-medium">Layout:</span>
          <button
            type="button"
            onClick={toggleLayoutMode}
            title={`Current: ${layoutMode === "dynamic-hierarchical" ? "Dynamic-Hierarchical" : "Contiguous-Tape"}. Click to toggle.`}
            className="inline-flex items-center gap-1 rounded bg-secondary/80 hover:bg-secondary px-2 py-0.5 text-[11px] font-semibold text-foreground transition-all cursor-pointer active:scale-95 border border-border/50"
          >
            {layoutMode === "dynamic-hierarchical" ? (
              <>
                <GitBranch className="h-3 w-3 text-emerald-500" />
                <span>Dynamic</span>
              </>
            ) : (
              <>
                <Layers className="h-3 w-3 text-amber-500" />
                <span>Tape</span>
              </>
            )}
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
        minZoom={0.65}
        maxZoom={2}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={true}
        panOnDrag={true}
        onMoveStart={onMoveStart}
        zoomOnPinch={true}
        zoomOnDoubleClick={true}
        preventScrolling={false}
        proOptions={{ hideAttribution: true }}
      >
        <Background color={isDark ? "#303030" : "#E5E5E5"} gap={16} size={1} />
        <Controls
          showInteractive={false}
          position="bottom-right"
          className="!absolute !bottom-2 !right-2 !left-auto !top-auto !m-0 !bg-panel !border-border !fill-foreground !shadow-md [&>button]:!bg-panel [&>button]:!border-border [&>button]:!fill-foreground [&>button:hover]:!bg-panel-hover scale-90 sm:scale-100 origin-bottom-right"
        />
      </ReactFlow>
    </div>
  );
}

export function LinkedListVisualizer({ problem }: LinkedListVisualizerProps) {
  const isDebugMode = useExecutionStore((state) => state.isDebugMode);

  return (
    <StandardExecutionPanel
      problem={problem}
      visualizerTabTitle="Visualizer"
      extraDocks={(containerRef) => (
        <>
          {isDebugMode && (
            <ResizableNodeInspector
              containerRef={containerRef}
              visualizerType={problem.visualizerConfig?.type || "linked-list"}
              visualizerConfig={problem.visualizerConfig}
            />
          )}
          {isDebugMode && <PointerInspector containerRef={containerRef} />}
        </>
      )}
    >
      {({ activeTestCase, allTestCases }) => (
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
              <VisualizerFlowCanvas
                problem={problem}
                activeTestCase={activeTestCase}
                allTestCases={allTestCases}
              />
            </ReactFlowProvider>
          </div>
          {!isDebugMode && <EmptyState />}
        </div>
      )}
    </StandardExecutionPanel>
  );
}
