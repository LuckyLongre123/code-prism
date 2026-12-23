import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { RateLimitError, useExecutionStore } from "@/lib/store/execution-store";
import { resetWorkerDispatchRateLimit } from "@/lib/worker/executor-client";
import { TimeTravelPlayer } from "@/components/player/TimeTravelPlayer";
import { StandardExecutionPanel } from "../StandardExecutionPanel";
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

const mockFrames: Frame[] = [
  {
    step: 0,
    line: 2,
    event: "init",
    nodes: {
      node_0: { id: "node_0", val: 3, value: 3, next: "node_1", nextId: "node_1" },
      node_1: { id: "node_1", val: 2, value: 2, next: null, nextId: null },
    },
    pointers: { head: "node_0" },
    variables: { slow: "node_0" },
    _maps: {
      seen: [{ key: "3", keyType: "number", val: true, valType: "boolean" }],
    },
    callStack: [{ name: "hasCycle", callerLine: 1 }],
  },
];

describe("Surgical Bug Fixes Regression Suite (261213-jao)", () => {
  beforeEach(() => {
    resetWorkerDispatchRateLimit();
    useExecutionStore.getState().reset();
    useExecutionStore.setState({ activeLanguage: "typescript" });
  });

  afterEach(() => {
    useExecutionStore.getState().reset();
    useExecutionStore.setState({ activeLanguage: "typescript" });
  });

  describe("Bug 1: Ctrl+Enter / Cmd+Enter & Run Button Flow Parity (requestRun)", () => {
    it("syncs activeEditor code, exits fullscreen/focus overlays, switches activeTab to 'result', maximizes bottom panel, and triggers run", () => {
      const dispatchedEvents: string[] = [];
      const prevWindow = (globalThis as any).window;
      (globalThis as any).window = {
        innerWidth: 1280,
        dispatchEvent: (evt: Event) => {
          dispatchedEvents.push(evt.type);
          return true;
        },
      };

      try {
        useExecutionStore.setState({
          activeTab: "testcase",
          currentCode: "stale code",
          editorFullscreen: true,
          isFocusMode: true,
          visualizerFullscreen: true,
          isFullScreen: true,
          activeEditor: {
            getValue: () => "function hasCycle(head) { return false; }",
          },
        });

        const beforeTrigger = useExecutionStore.getState().runTrigger;
        useExecutionStore.getState().requestRun();

        const state = useExecutionStore.getState();
        expect(state.currentCode).toBe(
          "function hasCycle(head) { return false; }",
        );
        expect(state.editorFullscreen).toBe(false);
        expect(state.isFocusMode).toBe(false);
        expect(state.visualizerFullscreen).toBe(false);
        expect(state.isFullScreen).toBe(false);
        expect(state.activeTab).toBe("result");
        expect(state.runTrigger).toBe(beforeTrigger + 1);
        expect(state.isExecuting).toBe(true);
        expect(dispatchedEvents).toContain("codeprism:maximize-bottom-panel");
      } finally {
        (globalThis as any).window = prevWindow;
      }
    });

    it("returns early when isRunning or isExecuting is already true", () => {
      useExecutionStore.setState({
        activeTab: "visualizer",
        isExecuting: true,
        runTrigger: 3,
      });

      useExecutionStore.getState().requestRun();
      expect(useExecutionStore.getState().runTrigger).toBe(3);
      expect(useExecutionStore.getState().activeTab).toBe("visualizer");

      useExecutionStore.setState({
        isExecuting: false,
        isRunning: true,
        activeTab: "testcase",
      });

      useExecutionStore.getState().requestRun();
      expect(useExecutionStore.getState().runTrigger).toBe(3);
      expect(useExecutionStore.getState().activeTab).toBe("testcase");
    });

    it("dispatches codeprism:rate-limit and rethrows RateLimitError on 3rd run within 5s without switching activeTab or maximizing panel", () => {
      const dispatchedEvents: Array<{ type: string; detail?: any }> = [];
      const prevWindow = (globalThis as any).window;
      (globalThis as any).window = {
        innerWidth: 1280,
        dispatchEvent: (evt: CustomEvent) => {
          dispatchedEvents.push({ type: evt.type, detail: evt.detail });
          return true;
        },
      };

      try {
        useExecutionStore.getState().triggerRun();
        useExecutionStore.setState({ isExecuting: false, isRunning: false });
        useExecutionStore.getState().triggerRun();
        useExecutionStore.setState({
          isExecuting: false,
          isRunning: false,
          activeTab: "testcase",
        });

        let caught: unknown = null;
        try {
          useExecutionStore.getState().requestRun();
        } catch (err) {
          caught = err;
        }

        expect(caught).toBeInstanceOf(RateLimitError);
        expect(useExecutionStore.getState().activeTab).toBe("testcase");
        expect(
          dispatchedEvents.some((e) => e.type === "codeprism:rate-limit"),
        ).toBe(true);
        expect(
          dispatchedEvents.some(
            (e) => e.type === "codeprism:maximize-bottom-panel",
          ),
        ).toBe(false);
      } finally {
        (globalThis as any).window = prevWindow;
      }
    });

    it("handles activeLanguage === 'cpp' cleanly: exits overlays, maximizes bottom panel, and keeps activeTab === 'result'", () => {
      const dispatchedEvents: string[] = [];
      const prevWindow = (globalThis as any).window;
      (globalThis as any).window = {
        innerWidth: 1280,
        dispatchEvent: (evt: Event) => {
          dispatchedEvents.push(evt.type);
          return true;
        },
      };

      try {
        useExecutionStore.setState({
          activeLanguage: "cpp",
          activeTab: "testcase",
          editorFullscreen: true,
          isFocusMode: true,
          visualizerFullscreen: true,
          isFullScreen: true,
        });

        useExecutionStore.getState().requestRun();

        const state = useExecutionStore.getState();
        expect(state.editorFullscreen).toBe(false);
        expect(state.isFocusMode).toBe(false);
        expect(state.visualizerFullscreen).toBe(false);
        expect(state.isFullScreen).toBe(false);
        expect(state.activeTab).toBe("result");
        expect(dispatchedEvents).toContain("codeprism:cpp-notice");
        expect(dispatchedEvents).toContain("codeprism:maximize-bottom-panel");
      } finally {
        (globalThis as any).window = prevWindow;
      }
    });
  });

  describe("Bug 2: Full-Screen Exit Overlay Cleanup & Tracker Split-View Centering", () => {
    it("closes all floating debug overlay panels on fullscreen true -> false exit while preserving debug session and tracker", () => {
      const seedState = {
        isDebugMode: true,
        isTrackerOpen: true,
        isPlayerOpen: true,
        isFullScreen: true,
        visualizerFullscreen: true,
        isFloatingCodeOpen: true,
        isCallStackOpen: true,
        isFloatingVariablesOpen: true,
        isFloatingHashMapOpen: true,
      };

      // 1. setIsFullScreen(false)
      useExecutionStore.setState(seedState);
      useExecutionStore.getState().setIsFullScreen(false);
      let state = useExecutionStore.getState();
      expect(state.isFullScreen).toBe(false);
      expect(state.visualizerFullscreen).toBe(false);
      expect(state.isFloatingCodeOpen).toBe(false);
      expect(state.isCallStackOpen).toBe(false);
      expect(state.isFloatingVariablesOpen).toBe(false);
      expect(state.isFloatingHashMapOpen).toBe(false);
      expect(state.isDebugMode).toBe(true);
      expect(state.isTrackerOpen).toBe(true);
      expect(state.isPlayerOpen).toBe(true);

      // 2. setVisualizerFullscreen(false)
      useExecutionStore.setState(seedState);
      useExecutionStore.getState().setVisualizerFullscreen(false);
      state = useExecutionStore.getState();
      expect(state.isFloatingCodeOpen).toBe(false);
      expect(state.isCallStackOpen).toBe(false);
      expect(state.isFloatingVariablesOpen).toBe(false);
      expect(state.isFloatingHashMapOpen).toBe(false);
      expect(state.isDebugMode).toBe(true);
      expect(state.isTrackerOpen).toBe(true);

      // 3. toggleFullScreen()
      useExecutionStore.setState(seedState);
      useExecutionStore.getState().toggleFullScreen();
      state = useExecutionStore.getState();
      expect(state.isFullScreen).toBe(false);
      expect(state.isFloatingCodeOpen).toBe(false);
      expect(state.isCallStackOpen).toBe(false);
      expect(state.isFloatingVariablesOpen).toBe(false);
      expect(state.isFloatingHashMapOpen).toBe(false);
      expect(state.isDebugMode).toBe(true);

      // 4. toggleVisualizerFullscreen()
      useExecutionStore.setState(seedState);
      useExecutionStore.getState().toggleVisualizerFullscreen();
      state = useExecutionStore.getState();
      expect(state.visualizerFullscreen).toBe(false);
      expect(state.isFloatingCodeOpen).toBe(false);
      expect(state.isCallStackOpen).toBe(false);
      expect(state.isFloatingVariablesOpen).toBe(false);
      expect(state.isFloatingHashMapOpen).toBe(false);
      expect(state.isDebugMode).toBe(true);
    });

    it("allows manual reopening of floating panels via Panels toggles after exiting full-screen", () => {
      useExecutionStore.setState({
        isDebugMode: true,
        isFullScreen: true,
        visualizerFullscreen: true,
        isFloatingCodeOpen: true,
        isCallStackOpen: true,
        isFloatingVariablesOpen: true,
        isFloatingHashMapOpen: true,
      });

      useExecutionStore.getState().setIsFullScreen(false);
      expect(useExecutionStore.getState().isCallStackOpen).toBe(false);

      useExecutionStore.getState().toggleCallStack();
      useExecutionStore.getState().toggleFloatingCode();
      useExecutionStore.getState().toggleFloatingVariables();
      useExecutionStore.getState().toggleFloatingHashMap();

      const state = useExecutionStore.getState();
      expect(state.isCallStackOpen).toBe(true);
      expect(state.isFloatingCodeOpen).toBe(true);
      expect(state.isFloatingVariablesOpen).toBe(true);
      expect(state.isFloatingHashMapOpen).toBe(true);
    });

    it("centers TimeTravelPlayer within split-view container bounds without left-edge clipping", () => {
      useExecutionStore.setState({
        isDebugMode: true,
        isTrackerOpen: true,
        isPlayerOpen: true,
        frames: mockFrames,
        currentStep: 0,
      });

      for (const containerW of [900, 520, 400, 320]) {
        const containerRef = {
          current: {
            clientWidth: containerW,
            clientHeight: 420,
          } as unknown as HTMLDivElement,
        };

        const html = renderToString(
          <TimeTravelPlayer
            isOpen={true}
            containerRef={containerRef}
            frames={mockFrames}
          />,
        );

        const leftMatch = html.match(/left:(\d+)px/);
        const widthMatch = html.match(/width:(\d+)px/);
        expect(leftMatch).not.toBeNull();
        expect(widthMatch).not.toBeNull();

        const left = Number(leftMatch![1]);
        const width = Number(widthMatch![1]);

        expect(left).toBeGreaterThanOrEqual(16);
        expect(left + width).toBeLessThanOrEqual(containerW - 16);
      }
    });
  });

  describe("Bug 3: Strict Visualizer Tab Overlay Scoping", () => {
    it("renders overlays and TimeTravelPlayer ONLY when activeTab === 'visualizer', hiding them on 'result' and 'testcase' without losing state", () => {
      useExecutionStore.setState({
        isDebugMode: true,
        frames: mockFrames,
        currentStep: 0,
        isTrackerOpen: true,
        isPlayerOpen: true,
        isFloatingCodeOpen: true,
        isCallStackOpen: true,
        isFloatingVariablesOpen: true,
        isFloatingHashMapOpen: true,
      });

      const extraDocks = () => (
        <div data-testid="mock-extra-dock">Extra Inspector Dock</div>
      );

      // 1. Visualizer tab active -> all controlled debug overlays and tracker MUST render
      const visHtml = renderToString(
        <StandardExecutionPanel
          problem={mockProblem}
          activeTab="visualizer"
          isDebugMode={true}
          isTrackerOpen={true}
          isPlayerOpen={true}
          isCallStackOpen={true}
          frames={mockFrames}
          extraDocks={extraDocks}
        >
          <div>Canvas Area</div>
        </StandardExecutionPanel>,
      );

      expect(visHtml).toContain("Time-travel execution player");
      expect(visHtml).toContain("Close Call Stack");
      expect(visHtml).toContain("Extra Inspector Dock");

      // 2. Result tab active -> NONE of the overlays or tracker may render
      const resultHtml = renderToString(
        <StandardExecutionPanel
          problem={mockProblem}
          activeTab="result"
          isDebugMode={true}
          isTrackerOpen={true}
          isPlayerOpen={true}
          isCallStackOpen={true}
          frames={mockFrames}
          extraDocks={extraDocks}
        >
          <div>Canvas Area</div>
        </StandardExecutionPanel>,
      );

      expect(resultHtml).not.toContain("Time-travel execution player");
      expect(resultHtml).not.toContain("Show Tracker");
      expect(resultHtml).not.toContain("Close floating code panel");
      expect(resultHtml).not.toContain("Close Call Stack");
      expect(resultHtml).not.toContain("Close Variables Panel");
      expect(resultHtml).not.toContain("Close HashMap Panel");
      expect(resultHtml).not.toContain("Extra Inspector Dock");

      // 3. Testcase tab active -> NONE of the overlays or tracker may render
      const testcaseHtml = renderToString(
        <StandardExecutionPanel
          problem={mockProblem}
          activeTab="testcase"
          isDebugMode={true}
          isTrackerOpen={true}
          isPlayerOpen={true}
          isCallStackOpen={true}
          frames={mockFrames}
          extraDocks={extraDocks}
        >
          <div>Canvas Area</div>
        </StandardExecutionPanel>,
      );

      expect(testcaseHtml).not.toContain("Time-travel execution player");
      expect(testcaseHtml).not.toContain("Show Tracker");
      expect(testcaseHtml).not.toContain("Close floating code panel");
      expect(testcaseHtml).not.toContain("Close Call Stack");
      expect(testcaseHtml).not.toContain("Close Variables Panel");
      expect(testcaseHtml).not.toContain("Close HashMap Panel");
      expect(testcaseHtml).not.toContain("Extra Inspector Dock");

      // 4. Zustand debug state MUST remain preserved across tab switches
      const preserved = useExecutionStore.getState();
      expect(preserved.isDebugMode).toBe(true);
      expect(preserved.frames).toEqual(mockFrames);
      expect(preserved.currentStep).toBe(0);
      expect(preserved.isTrackerOpen).toBe(true);
      expect(preserved.isPlayerOpen).toBe(true);
      expect(preserved.isFloatingCodeOpen).toBe(true);
      expect(preserved.isCallStackOpen).toBe(true);
      expect(preserved.isFloatingVariablesOpen).toBe(true);
      expect(preserved.isFloatingHashMapOpen).toBe(true);

      // 5. Switching back to Visualizer restores rendering
      const restoredHtml = renderToString(
        <StandardExecutionPanel
          problem={mockProblem}
          activeTab="visualizer"
          isDebugMode={true}
          isTrackerOpen={true}
          isPlayerOpen={true}
          isCallStackOpen={true}
          frames={mockFrames}
          extraDocks={extraDocks}
        >
          <div>Canvas Area</div>
        </StandardExecutionPanel>,
      );

      expect(restoredHtml).toContain("Time-travel execution player");
      expect(restoredHtml).toContain("Close Call Stack");
      expect(restoredHtml).toContain("Extra Inspector Dock");
    });

    it("hides 'Show Tracker' pill on Result and Testcase tabs when tracker dock is closed", () => {
      useExecutionStore.setState({
        isDebugMode: true,
        frames: mockFrames,
        isTrackerOpen: false,
        isPlayerOpen: false,
      });

      const visHtml = renderToString(
        <StandardExecutionPanel
          problem={mockProblem}
          activeTab="visualizer"
          isDebugMode={true}
          frames={mockFrames}
        >
          <div>Canvas Area</div>
        </StandardExecutionPanel>,
      );
      expect(visHtml).toContain("Show Tracker");

      const resultHtml = renderToString(
        <StandardExecutionPanel
          problem={mockProblem}
          activeTab="result"
          isDebugMode={true}
          frames={mockFrames}
        >
          <div>Canvas Area</div>
        </StandardExecutionPanel>,
      );
      expect(resultHtml).not.toContain("Show Tracker");

      const testcaseHtml = renderToString(
        <StandardExecutionPanel
          problem={mockProblem}
          activeTab="testcase"
          isDebugMode={true}
          frames={mockFrames}
        >
          <div>Canvas Area</div>
        </StandardExecutionPanel>,
      );
      expect(testcaseHtml).not.toContain("Show Tracker");
    });
  });
});
