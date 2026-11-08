import { describe, it, expect, beforeEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { StandardExecutionPanel } from "../StandardExecutionPanel";
import { TimelineScrubber } from "@/components/player/TimelineScrubber";
import { useExecutionStore } from "@/lib/store/execution-store";
import { Frame, ProblemDef } from "@/types";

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

describe("Responsive Architecture, Panel Sync & Slider Alignment (Task 115)", () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  it("centers step dots and mutation indicators on the slider track using top 50% and translate(-50%, -50%)", () => {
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
        event: "mutation",
        nodes: {},
        pointers: {},
        variables: {},
      },
      {
        step: 2,
        line: 3,
        event: "return",
        nodes: {},
        pointers: {},
        variables: {},
      },
    ];

    useExecutionStore.setState({
      frames: mockFrames,
      currentStep: 0,
    });

    const html = renderToString(<TimelineScrubber frames={mockFrames} />);

    // Must use top: 50% and translate(-50%, -50%) for exact vertical alignment
    expect(html).toContain("top:50%");
    expect(html).toContain("transform:translate(-50%, -50%)");
  });

  it("enforces mutual exclusivity for auxiliary panels on medium screens (768px - 1024px)", () => {
    // Mock window with innerWidth = 850px (Medium screen)
    const prevWindow = (globalThis as any).window;
    (globalThis as any).window = { innerWidth: 850 };

    // 1. Open Code and Call Stack
    useExecutionStore.getState().setIsFloatingCodeOpen(true);
    useExecutionStore.getState().setIsCallStackOpen(true);

    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(true);
    expect(useExecutionStore.getState().isCallStackOpen).toBe(true);
    expect(useExecutionStore.getState().isFloatingVariablesOpen).toBe(false);
    expect(useExecutionStore.getState().isFloatingHashMapOpen).toBe(false);

    // 2. Open Variables -> Call Stack MUST auto-close, Code remains OPEN
    useExecutionStore.getState().setIsFloatingVariablesOpen(true);

    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(true);
    expect(useExecutionStore.getState().isCallStackOpen).toBe(false);
    expect(useExecutionStore.getState().isFloatingVariablesOpen).toBe(true);
    expect(useExecutionStore.getState().isFloatingHashMapOpen).toBe(false);

    // 3. Open HashMaps -> Variables MUST auto-close, Code remains OPEN
    useExecutionStore.getState().setIsFloatingHashMapOpen(true);

    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(true);
    expect(useExecutionStore.getState().isCallStackOpen).toBe(false);
    expect(useExecutionStore.getState().isFloatingVariablesOpen).toBe(false);
    expect(useExecutionStore.getState().isFloatingHashMapOpen).toBe(true);

    (globalThis as any).window = prevWindow;
  });

  it("allows simultaneous auxiliary panels on desktop screens (> 1024px)", () => {
    // Mock window with innerWidth = 1440px (Desktop)
    const prevWindow = (globalThis as any).window;
    (globalThis as any).window = { innerWidth: 1440 };

    useExecutionStore.getState().setIsFloatingCodeOpen(true);
    useExecutionStore.getState().setIsCallStackOpen(true);
    useExecutionStore.getState().setIsFloatingVariablesOpen(true);
    useExecutionStore.getState().setIsFloatingHashMapOpen(true);

    // All can remain open on desktop
    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(true);
    expect(useExecutionStore.getState().isCallStackOpen).toBe(true);
    expect(useExecutionStore.getState().isFloatingVariablesOpen).toBe(true);
    expect(useExecutionStore.getState().isFloatingHashMapOpen).toBe(true);

    (globalThis as any).window = prevWindow;
  });

  it("hides TimeTravelPlayer when isTrackerOpen is false and shows 'Show Tracker' pill", () => {
    const mockFrames: Frame[] = [
      {
        step: 0,
        line: 1,
        event: "init",
        nodes: {},
        pointers: {},
        variables: {},
      },
    ];

    useExecutionStore.setState({
      isDebugMode: true,
      frames: mockFrames,
      isTrackerOpen: false,
      isPlayerOpen: false,
    });

    const html = renderToString(
      <StandardExecutionPanel
        problem={mockProblem}
        activeTab="visualizer"
        isDebugMode={true}
        frames={mockFrames}
      >
        <div>Canvas Area</div>
      </StandardExecutionPanel>,
    );

    // Main player dock MUST NOT be rendered
    expect(html).not.toContain("Time-travel execution player");
    // Floating 'Show Tracker' pill MUST appear
    expect(html).toContain("Show Tracker");
  });
});
