import { beforeEach, afterEach, describe, expect, it } from "bun:test";
import {
  isProblemNonVisualizable,
  useExecutionStore,
} from "../execution-store";
import { resetWorkerDispatchRateLimit } from "@/lib/worker/executor-client";
import { ProblemDef } from "@/types";

describe("Zero-Breakpoint Guard for Non-Visualizable Problems", () => {
  const codeOnlyProblem: ProblemDef = {
    id: "maximum-subarray",
    title: "Maximum Subarray",
    description: "Find the subarray with the largest sum.",
    difficulty: "Medium",
    category: "Kadane's Algo & Prefix Sum",
    dataStructureCategory: "None" as any,
    visualizerType: "code-only" as any,
    examples: [],
    constraints: [],
    buildInput: () => ({ type: "explicit", head: null }) as any,
    validate: () => ({ passed: true }),
    order: 58,
    starterCode: "function maxSubArray(nums) { return 0; }",
    isVisualizable: false,
    engineConfig: {
      fnName: "maxSubArray",
    },
    visualizerConfig: {
      type: "code-only",
      isVisualizable: false,
    },
    testCases: [
      {
        id: "case-1",
        name: "Standard",
        input: { nums: [-2, 1, -3, 4, -1, 2, 1, -5, 4] },
        expected: 6,
      },
    ],
  };

  const visualizableProblem: ProblemDef = {
    id: "linked-list-cycle",
    title: "Linked List Cycle",
    description: "Detect cycle in a linked list.",
    difficulty: "Easy",
    category: "Fast & Slow Pointers",
    dataStructureCategory: "LinkedList",
    visualizerType: "linked-list",
    examples: [],
    constraints: [],
    buildInput: () => ({ type: "explicit", head: null }) as any,
    validate: () => ({ passed: true }),
    order: 1,
    starterCode: "function hasCycle(head) { return false; }",
    isVisualizable: true,
    visualizerConfig: {
      type: "linked-list",
      isVisualizable: true,
    },
    testCases: [
      {
        id: "case-1",
        name: "Standard",
        input: { head: [3, 2, 0, -4], pos: 1 },
        expected: true,
      },
    ],
  };

  beforeEach(() => {
    const target = new EventTarget();
    (globalThis as any).window = target;
    (target as any).dispatchEvent = target.dispatchEvent.bind(target);
    useExecutionStore.setState({
      currentProblem: null,
      breakpoints: [],
      isExecuting: false,
      isRunning: false,
      isDebugMode: false,
      frames: [],
    });
  });

  afterEach(() => {
    delete (globalThis as any).window;
    resetWorkerDispatchRateLimit();
    useExecutionStore.getState().reset();
  });

  it("correctly identifies non-visualizable problems via isProblemNonVisualizable helper", () => {
    expect(isProblemNonVisualizable(codeOnlyProblem)).toBe(true);
    expect(isProblemNonVisualizable(visualizableProblem)).toBe(false);
    expect(isProblemNonVisualizable(null)).toBe(false);
  });

  it("permits triggerDebug on non-visualizable problem even when breakpoints are 0 (Smart Auto-Step fallback)", () => {
    const origRunDebug = useExecutionStore.getState().runDebug;
    let runDebugCalled = false;
    useExecutionStore.setState({
      currentProblem: codeOnlyProblem,
      breakpoints: [],
      runDebug: (async () => {
        runDebugCalled = true;
      }) as any,
    });

    let eventDispatched = false;
    const listener = () => {
      eventDispatched = true;
    };

    window.addEventListener("codeprism:breakpoint-warning", listener);

    useExecutionStore.getState().triggerDebug();

    window.removeEventListener("codeprism:breakpoint-warning", listener);

    // No warning toast should be dispatched; execution should be permitted directly
    expect(eventDispatched).toBe(false);
    expect(useExecutionStore.getState().isExecuting).toBe(true);
    expect(runDebugCalled).toBe(true);

    useExecutionStore.setState({ runDebug: origRunDebug });
  });

  it("permits triggerDebug on non-visualizable problem when at least one breakpoint exists", () => {
    const origRunDebug = useExecutionStore.getState().runDebug;
    let runDebugCalled = false;
    useExecutionStore.setState({
      currentProblem: codeOnlyProblem,
      breakpoints: [10],
      runDebug: (async () => {
        runDebugCalled = true;
      }) as any,
    });

    let eventDispatched = false;
    const listener = () => {
      eventDispatched = true;
    };

    window.addEventListener("codeprism:breakpoint-warning", listener);

    useExecutionStore.getState().triggerDebug();

    window.removeEventListener("codeprism:breakpoint-warning", listener);

    expect(eventDispatched).toBe(false);
    expect(useExecutionStore.getState().isExecuting).toBe(true);
    expect(runDebugCalled).toBe(true);

    useExecutionStore.setState({ runDebug: origRunDebug });
  });

  it("permits triggerDebug on visualizable problems even when breakpoints are empty", () => {
    const origRunDebug = useExecutionStore.getState().runDebug;
    let runDebugCalled = false;
    useExecutionStore.setState({
      currentProblem: visualizableProblem,
      breakpoints: [],
      runDebug: (async () => {
        runDebugCalled = true;
      }) as any,
    });

    let eventDispatched = false;
    const listener = () => {
      eventDispatched = true;
    };

    window.addEventListener("codeprism:breakpoint-warning", listener);

    useExecutionStore.getState().triggerDebug();

    window.removeEventListener("codeprism:breakpoint-warning", listener);

    expect(eventDispatched).toBe(false);
    expect(useExecutionStore.getState().isExecuting).toBe(true);
    expect(runDebugCalled).toBe(true);

    useExecutionStore.setState({ runDebug: origRunDebug });
  });

  it("automatically enables floating code panel and call stack panel on non-visualizable debug layout in Auto-Step mode", async () => {
    useExecutionStore.setState({
      breakpoints: [],
      isFloatingCodeOpen: false,
      isCallStackOpen: false,
    });

    const solution = "function maxSubArray(nums) { return 6; }";
    await useExecutionStore.getState().runDebug(codeOnlyProblem, solution);

    const state = useExecutionStore.getState();
    expect(state.isDebugMode).toBe(true);
    expect(state.isFloatingCodeOpen).toBe(true);
    expect(state.isCallStackOpen).toBe(true);
    expect(state.frames.length).toBeGreaterThan(0);
  });
});
