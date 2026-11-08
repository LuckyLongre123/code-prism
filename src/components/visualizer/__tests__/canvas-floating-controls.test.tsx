import { describe, it, expect, beforeEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { StandardExecutionPanel } from "../StandardExecutionPanel";
import { useExecutionStore } from "@/lib/store/execution-store";
import { ProblemDef } from "@/types";

const mockProblem: ProblemDef = {
  id: "linked-list-cycle",
  slug: "linked-list-cycle",
  title: "Linked List Cycle",
  difficulty: "Easy",
  category: "Two Pointers",
  dataStructureCategory: "LinkedList",
  description: "Detect cycle in a linked list",
  examples: [],
  constraints: [],
  starterCode: "function hasCycle(head: ListNode | null): boolean {}",
  testCases: [
    {
      id: "tc1",
      name: "Case 1",
      input: { list: [3, 2, 0, -4], pos: 1 },
      expected: true,
    },
  ],
} as unknown as ProblemDef;

describe("Canvas Floating Controls & Header Redundancy Removal (UI/UX Refactor)", () => {
  beforeEach(() => {
    useExecutionStore.setState({
      activeTab: "visualizer",
      isDebugMode: true,
      isFullScreen: false,
      visualizerFullscreen: false,
      isFloatingCodeOpen: false,
      isCallStackOpen: false,
    });
  });

  it("strictly removes Code and Stack toggle buttons from the top tabs header", () => {
    const html = renderToString(
      <StandardExecutionPanel
        problem={mockProblem}
        activeTab="visualizer"
        isDebugMode={true}
      >
        <div>Canvas Area</div>
      </StandardExecutionPanel>,
    );

    // Header buttons MUST NOT exist
    expect(html).not.toContain('id="header-toggle-code-btn"');
    expect(html).not.toContain('id="header-toggle-stack-btn"');
  });

  it("renders sleek consolidated Panels dropdown inside canvas area in Max Size Mode", () => {
    useExecutionStore.setState({ isFullScreen: false, isDebugMode: true });

    const html = renderToString(
      <StandardExecutionPanel
        problem={mockProblem}
        activeTab="visualizer"
        isDebugMode={true}
      >
        <div>Canvas Area</div>
      </StandardExecutionPanel>,
    );

    // Canvas floating controls MUST exist
    expect(html).toContain('id="panels-dropdown-btn"');
    expect(html).toContain("Panels");
    expect(html).toContain('id="enter-fullscreen-btn"');

    // Container theme: sleek semi-transparent design
    expect(html).toContain("bg-zinc-800/80");
    expect(html).toContain("backdrop-blur");
    expect(html).toContain("border-zinc-700");
  });

  it("renders sleek consolidated Panels dropdown inside canvas area in Full Size Mode", () => {
    useExecutionStore.setState({
      isFullScreen: true,
      visualizerFullscreen: true,
      isDebugMode: true,
    });

    const html = renderToString(
      <StandardExecutionPanel
        problem={mockProblem}
        activeTab="visualizer"
        isDebugMode={true}
        isFullScreen={true}
      >
        <div>Canvas Area</div>
      </StandardExecutionPanel>,
    );

    // Fullscreen floating controls MUST exist
    expect(html).toContain('id="panels-dropdown-btn"');
    expect(html).toContain("Panels");
    expect(html).toContain('id="exit-fullscreen-btn"');

    // Container theme: sleek semi-transparent design
    expect(html).toContain("bg-zinc-800/80");
    expect(html).toContain("backdrop-blur");
    expect(html).toContain("border-zinc-700");
  });

  it("renders Panels dropdown button with sleek layout grid icon", () => {
    const html = renderToString(
      <StandardExecutionPanel
        problem={mockProblem}
        activeTab="visualizer"
        isDebugMode={true}
      >
        <div>Canvas Area</div>
      </StandardExecutionPanel>,
    );

    // Displays Panels label and layout-grid icon
    expect(html).toContain('id="panels-dropdown-btn"');
    expect(html).toContain("Panels");
    expect(html).toContain("lucide-layout-grid");
  });

  it("displays active count pill on Panels dropdown when floating panels are active", () => {
    // 1. Inactive State (0 open)
    const inactiveHtml = renderToString(
      <StandardExecutionPanel
        problem={mockProblem}
        activeTab="visualizer"
        isDebugMode={true}
        isFullScreen={false}
        isFloatingCodeOpen={false}
        isCallStackOpen={false}
      >
        <div>Canvas Area</div>
      </StandardExecutionPanel>,
    );

    // Active pill should not appear when count is 0
    expect(inactiveHtml).not.toContain("rounded-full bg-easy/20");

    // 2. Active State (2 open)
    const activeHtml = renderToString(
      <StandardExecutionPanel
        problem={mockProblem}
        activeTab="visualizer"
        isDebugMode={true}
        isFullScreen={false}
        isFloatingCodeOpen={true}
        isCallStackOpen={true}
      >
        <div>Canvas Area</div>
      </StandardExecutionPanel>,
    );

    // Active pill with count 2
    expect(activeHtml).toContain("rounded-full bg-easy/20");
    expect(activeHtml).toContain(">2<");
  });

  it("resets floating variables panel on stopDebugging and reset", () => {
    useExecutionStore.getState().setIsFloatingVariablesOpen(true);
    expect(useExecutionStore.getState().isFloatingVariablesOpen).toBe(true);

    useExecutionStore.getState().stopDebugging();
    expect(useExecutionStore.getState().isFloatingVariablesOpen).toBe(false);

    useExecutionStore.getState().setIsFloatingVariablesOpen(true);
    useExecutionStore.getState().reset();
    expect(useExecutionStore.getState().isFloatingVariablesOpen).toBe(false);
  });
});
