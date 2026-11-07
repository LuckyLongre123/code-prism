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

  it("renders sleek floating toggle controls inside canvas area in Max Size Mode", () => {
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

    // Canvas floating buttons MUST exist
    expect(html).toContain('id="canvas-toggle-code-btn"');
    expect(html).toContain('id="canvas-toggle-stack-btn"');
    expect(html).toContain('id="canvas-toggle-vars-btn"');
    expect(html).toContain('id="enter-fullscreen-btn"');

    // Container theme: sleek semi-transparent design
    expect(html).toContain("bg-zinc-800/80");
    expect(html).toContain("backdrop-blur");
    expect(html).toContain("border-zinc-700");
  });

  it("renders sleek floating toggle controls inside canvas area in Full Size Mode", () => {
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

    // Fullscreen floating buttons MUST exist
    expect(html).toContain('id="fullscreen-toggle-code-btn"');
    expect(html).toContain('id="fullscreen-toggle-stack-btn"');
    expect(html).toContain('id="fullscreen-toggle-vars-btn"');
    expect(html).toContain('id="exit-fullscreen-btn"');

    // Container theme: sleek semi-transparent design
    expect(html).toContain("bg-zinc-800/80");
    expect(html).toContain("backdrop-blur");
    expect(html).toContain("border-zinc-700");
  });

  it('fixes icon typo: displays single clean Code icon and text "Code" without duplicated "</> </>"', () => {
    const html = renderToString(
      <StandardExecutionPanel
        problem={mockProblem}
        activeTab="visualizer"
        isDebugMode={true}
      >
        <div>Canvas Area</div>
      </StandardExecutionPanel>,
    );

    // The text should cleanly be "Code"
    expect(html).toContain("Code</span>");
    // Must NOT contain the duplicated literal "</> Code" or "</>"
    expect(html).not.toContain("&lt;/&gt; Code");
    expect(html).not.toContain("&lt;/&gt;");
  });

  it("applies inactive vs active AlgoTrace teal/cyan theme styling to floating toggle buttons", () => {
    // 1. Inactive State (both closed)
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

    expect(inactiveHtml).toContain("text-zinc-400");
    expect(inactiveHtml).toContain("hover:text-zinc-100");

    // 2. Active State (both toggled open)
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

    // Active state uses AlgoTrace teal/cyan accent (bg-easy/20, text-easy, glowing border)
    expect(activeHtml).toContain("bg-easy/20");
    expect(activeHtml).toContain("text-easy");
    expect(activeHtml).toContain("border-easy/50");
    expect(activeHtml).toContain("shadow-[0_0_8px_rgba(0,184,163,0.3)]");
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
