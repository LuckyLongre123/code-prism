import { describe, it, expect, beforeEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { UniversalDebugger } from "../UniversalDebugger";
import { useExecutionStore } from "@/lib/store/execution-store";
import { Frame, ProblemDef } from "@/types";

describe("Global Universal Debugger (Restored Full-Canvas Layout & Absolute Floating Windows)", () => {
  const mockProblem: ProblemDef = {
    id: "maximum-subarray-sum-with-one-deletion",
    title: "Maximum Subarray Sum with One Deletion",
    difficulty: "Medium",
    category: "Kadane's Algo & Prefix Sum" as any,
    dataStructureCategory: "Array",
    visualizerType: "array-1d",
    description: "Find maximum subarray sum with one deletion.",
    examples: [],
    constraints: [],
    starterCode: `function maximumSubarraySumWithOneDeletion(arr: number[]): number {
  let n = arr.length;
  let noDel = arr[0];
  let oneDel = 0;
  let res = arr[0];
  return res;
}`,
    testCases: [
      {
        id: "case-1",
        name: "Case 1",
        input: { nums: [1, -2, 0, 3] },
        expected: 4,
      },
    ],
    buildInput: () => ({
      type: "implicit",
      initialValue: [1, -2, 0, 3],
      getNext: () => null,
    }),
    validate: () => ({ passed: true }),
  };

  beforeEach(() => {
    useExecutionStore.setState({
      activeTab: "visualizer",
      isDebugMode: false,
      frames: [],
      currentStep: 0,
      breakpoints: [2, 5],
      currentCode: mockProblem.starterCode,
      isFloatingCodeOpen: true,
      isCallStackOpen: true,
      isPlayerOpen: true,
      isTrackerOpen: true,
    });
  });

  it('renders EmptyState ("Ready to Time-Travel?") when isDebugMode is false', () => {
    const html = renderToString(
      <UniversalDebugger problem={mockProblem} activeTab="visualizer" />,
    );
    expect(html).toContain("Ready to Time-Travel?");
    expect(html).toContain(
      "Run your code, then hit Debug to step through execution.",
    );
    expect(html).toContain("Visualizer");
  });

  it("renders full-screen background canvas when isDebugMode is true", () => {
    useExecutionStore.setState({
      isDebugMode: true,
      frames: [
        {
          step: 0,
          line: 2,
          event: "init",
          nodes: {},
          pointers: {},
          variables: { n: 4 },
        },
      ],
      currentStep: 0,
    });

    const html = renderToString(
      <UniversalDebugger
        problem={mockProblem}
        activeTab="visualizer"
        isDebugMode={true}
      />,
    );

    // Canvas container & ReactFlow background render
    expect(html).toContain("react-flow");
    expect(html).toContain("react-flow__background");
    // Does NOT render any linked list nodes
    expect(html).not.toContain("linked-list-node");
    expect(html).not.toContain("pointer-badge");
  });

  it("renders absolute floating windows (CallStack, Code Context, and Player Dock) during debug mode", () => {
    const mockFrames: Frame[] = [
      {
        step: 0,
        line: 2,
        event: "init",
        nodes: {},
        pointers: {},
        variables: { n: 4, noDel: 1 },
        callStack: [
          { name: "maximumSubarraySumWithOneDeletion", callerLine: 1 },
        ],
      },
    ];

    useExecutionStore.setState({
      isDebugMode: true,
      frames: mockFrames,
      currentStep: 0,
      isFloatingCodeOpen: true,
      isCallStackOpen: true,
      isPlayerOpen: true,
      isTrackerOpen: true,
    });

    const html = renderToString(
      <UniversalDebugger
        problem={mockProblem}
        activeTab="visualizer"
        isDebugMode={true}
        frames={mockFrames}
      />,
    );

    // Call Stack Panel floating window is rendered
    expect(html).toContain("Call Stack");
    // Floating Time-Travel Player Dock is rendered
    expect(html).toContain("Time-travel execution player");
    // Draggable / absolute container classes exist for docks
    expect(html).toContain("nodrag absolute");
  });

  it("displays Jump to Crash Frame banner when an error occurs during debugging", () => {
    const executionResult = {
      type: "EXECUTION_RESULT" as const,
      frames: [],
      output: null,
      executionTimeMs: 10,
      error: {
        type: "RuntimeError" as const,
        message: "Cannot read properties of null",
        line: 2,
      },
    };

    useExecutionStore.setState({
      isDebugMode: true,
      frames: [
        {
          step: 0,
          line: 2,
          event: "error",
          nodes: {},
          pointers: {},
          variables: {},
        },
      ],
      currentStep: 0,
      executionResult,
    });

    const rawHtml = renderToString(
      <UniversalDebugger
        problem={mockProblem}
        activeTab="visualizer"
        isDebugMode={true}
        executionResult={executionResult}
      />,
    );
    const html = rawHtml.replace(/<!--.*?-->/g, "");

    expect(html).toContain("Execution encountered an error at step 0");
    expect(html).toContain("Jump to Crash Frame");
  });

  it("strictly renders TimeTravelPlayer in Global Debugger for isVisualizable: false problems with zero breakpoints", () => {
    const nonVisualizableProblem: ProblemDef = {
      ...mockProblem,
      id: "subarray-sum-equals-k",
      title: "Subarray Sum Equals K",
      slug: "subarray-sum-equals-k",
      isVisualizable: false,
    };

    const mockFrames: Frame[] = [
      {
        step: 0,
        line: 1,
        event: "init",
        nodes: {},
        pointers: {},
        variables: {},
      },
      {
        step: 1,
        line: 2,
        event: "line",
        nodes: {},
        pointers: {},
        variables: { sum: 0 },
        message: "Step at line 2",
      },
    ];

    useExecutionStore.setState({
      isDebugMode: true,
      breakpoints: [], // Zero breakpoints set by user!
      frames: mockFrames,
      currentStep: 0,
      isPlayerOpen: true,
      isTrackerOpen: true,
    });

    const html = renderToString(
      <UniversalDebugger
        problem={nonVisualizableProblem}
        activeTab="visualizer"
        isDebugMode={true}
        frames={mockFrames}
      />,
    );

    // Timeline player MUST be rendered even though isVisualizable is false and breakpoints.length === 0
    expect(html).toContain("Time-travel execution player");
    expect(html).toContain("Step <!-- -->0<!-- --> / <!-- -->1");
  });
});
