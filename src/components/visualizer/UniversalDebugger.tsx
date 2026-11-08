"use client";

import React, { useRef } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  ReactFlowProvider,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { ProblemDef, TestCase } from "@/types";
import { useThemeStore } from "@/lib/store/theme-store";
import { EmptyState } from "../workspace/EmptyState";
import { AlertCircle } from "lucide-react";
import { useExecutionStore } from "@/lib/store/execution-store";
import { StandardExecutionPanel } from "./StandardExecutionPanel";

export interface UniversalDebuggerProps {
  problem: ProblemDef;
  activeTab?: "visualizer" | "testcase" | "result";
  isDebugMode?: boolean;
  executionResult?: any;
  frames?: any[];
  isCallStackOpen?: boolean;
  isFloatingCodeOpen?: boolean;
}

function GlobalDebuggerFlowCanvas({
  activeTestCase,
  isDebugMode: propIsDebugMode,
  executionResult: propExecutionResult,
}: {
  problem: ProblemDef;
  activeTestCase?: TestCase;
  allTestCases?: TestCase[];
  isDebugMode?: boolean;
  executionResult?: any;
}) {
  const activeCaseIndex = useExecutionStore(
    (state) => state.activeTestCaseIndex,
  );
  const theme = useThemeStore((state) => state.theme);
  const isDark = theme === "dark";

  const storeIsDebugMode = useExecutionStore((state) => state.isDebugMode);
  const isDebugMode = propIsDebugMode ?? storeIsDebugMode;
  const currentStep = useExecutionStore((state) => state.currentStep);
  const jumpToCrashFrame = useExecutionStore((state) => state.jumpToCrashFrame);
  const storeExecutionResult = useExecutionStore(
    (state) => state.executionResult,
  );
  const executionResult = propExecutionResult ?? storeExecutionResult;
  const flowContainerRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={flowContainerRef}
      className="relative flex-1 min-h-0 h-full w-full overflow-hidden bg-background"
    >
      {/* Subtle Error Step Indicator Banner if execution halted on an error */}
      {executionResult?.error && isDebugMode && (
        <div className="absolute top-2.5 md:top-12 left-2.5 z-20 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 dark:bg-[#281414] dark:border-[#482020] px-3 py-1.5 text-xs text-red-500 dark:text-[#f87171] shadow-xs">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-500 dark:text-[#f87171]" />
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
        key={`global-flow-canvas-${activeTestCase?.id ?? activeCaseIndex}`}
        nodes={[]}
        edges={[]}
        className="flex-1 min-h-0 h-full w-full"
        style={{ width: "100%", height: "100%" }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnDrag={true}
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

/**
 * UniversalDebugger
 * Global fallback and universal debugger for problems without a custom visualizer.
 * Shares the exact full-screen canvas layout as LinkedListVisualizer (ReactFlow background,
 * floating draggable Call Stack, Floating Code Context, and Time-Travel Tracker dock),
 * with the only difference being that data-structure specific nodes (e.g. 1 -> 2) are not drawn.
 */
export function UniversalDebugger({
  problem,
  activeTab,
  isDebugMode: propIsDebugMode,
  executionResult: propExecutionResult,
  frames: propFrames,
  isCallStackOpen: propIsCallStackOpen,
  isFloatingCodeOpen: propIsFloatingCodeOpen,
}: UniversalDebuggerProps) {
  const storeIsDebugMode = useExecutionStore((state) => state.isDebugMode);
  const isDebugMode = propIsDebugMode ?? storeIsDebugMode;
  const storeExecutionResult = useExecutionStore(
    (state) => state.executionResult,
  );
  const executionResult = propExecutionResult ?? storeExecutionResult;
  const storeFrames = useExecutionStore((state) => state.frames);
  const frames = propFrames ?? storeFrames;
  const storeIsCallStackOpen = useExecutionStore(
    (state) => state.isCallStackOpen,
  );
  const isCallStackOpen =
    propIsCallStackOpen !== undefined
      ? propIsCallStackOpen
      : isDebugMode
        ? true
        : storeIsCallStackOpen;
  const storeIsFloatingCodeOpen = useExecutionStore(
    (state) => state.isFloatingCodeOpen,
  );
  const isFloatingCodeOpen =
    propIsFloatingCodeOpen !== undefined
      ? propIsFloatingCodeOpen
      : isDebugMode
        ? true
        : storeIsFloatingCodeOpen;

  return (
    <StandardExecutionPanel
      problem={problem}
      visualizerTabTitle="Visualizer"
      activeTab={activeTab}
      isDebugMode={isDebugMode}
      frames={frames}
      isCallStackOpen={isCallStackOpen}
      isFloatingCodeOpen={isFloatingCodeOpen}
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
              <GlobalDebuggerFlowCanvas
                problem={problem}
                activeTestCase={activeTestCase}
                allTestCases={allTestCases}
                isDebugMode={isDebugMode}
                executionResult={executionResult}
              />
            </ReactFlowProvider>
          </div>
          {!isDebugMode && <EmptyState />}
        </div>
      )}
    </StandardExecutionPanel>
  );
}
