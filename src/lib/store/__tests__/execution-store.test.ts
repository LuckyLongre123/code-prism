import { describe, it, expect, beforeEach } from "bun:test";
import { useExecutionStore } from "../execution-store";
import { getProblemById } from "@/problems/registry";
import { resetWorkerDispatchRateLimit } from "@/lib/worker/executor-client";

describe("Zustand Execution Store Lifecycle", () => {
  const problem = getProblemById("linked-list-cycle")!;

  beforeEach(() => {
    resetWorkerDispatchRateLimit();
    useExecutionStore.getState().resetExecution();
    useExecutionStore.getState().setActiveTab("testcase");
    useExecutionStore.getState().setCurrentCode("");
    useExecutionStore.getState().setCurrentProblem(null);
    useExecutionStore.getState().setActiveLanguage("typescript");
  });

  it("initializes with clean default execution states", () => {
    const state = useExecutionStore.getState();
    expect(state.isRunning).toBe(false);
    expect(state.frames).toEqual([]);
    expect(state.executionResult).toBeNull();
    expect(state.activeTab).toBe("testcase");
    expect(state.activeTestCaseIndex).toBe(0);
  });

  it("normalizes tab names in setActiveTab", () => {
    const { setActiveTab } = useExecutionStore.getState();

    setActiveTab("visualizer");
    expect(useExecutionStore.getState().activeTab).toBe("visualizer");

    setActiveTab("testcases");
    expect(useExecutionStore.getState().activeTab).toBe("testcase");

    setActiveTab("testresult");
    expect(useExecutionStore.getState().activeTab).toBe("result");

    setActiveTab("result");
    expect(useExecutionStore.getState().activeTab).toBe("result");
  });

  it("updates activeTestCaseIndex correctly", () => {
    const { setActiveTestCaseIndex } = useExecutionStore.getState();
    setActiveTestCaseIndex(2);
    expect(useExecutionStore.getState().activeTestCaseIndex).toBe(2);
  });

  it("executes user code in Run mode: switches tab to result, bypasses frames, and updates executionResult", async () => {
    const solution = `
      function hasCycle(head: ListNode | null): boolean {
        let slow = head;
        let fast = head;
        while (fast !== null && fast.next !== null) {
          slow = slow.next;
          fast = fast.next.next;
          if (slow === fast) return true;
        }
        return false;
      }
    `;

    await useExecutionStore.getState().runExecution(problem, solution);

    const state = useExecutionStore.getState();
    expect(state.isRunning).toBe(false);
    expect(state.activeTab).toBe("result");
    expect(state.isDebugMode).toBe(false);
    // Strict isolation: Run mode bypasses visualizer frames to eliminate UI state bleeding
    expect(state.frames.length).toBe(0);
    expect(state.executionResult).not.toBeNull();
    expect(state.executionResult?.validation?.passed).toBe(true);
    expect(state.executionResult?.batchValidation?.totalCount).toBeGreaterThan(
      0,
    );
  });

  it("intercepts runtime error and translates it safely in executionResult", async () => {
    const faultyCode = `
      function hasCycle(head: ListNode | null): boolean {
        let dummy = null;
        return dummy.next;
      }
    `;

    await useExecutionStore.getState().runExecution(problem, faultyCode);

    const state = useExecutionStore.getState();
    expect(state.isRunning).toBe(false);
    expect(state.activeTab).toBe("result");
    expect(state.executionResult).not.toBeNull();
    expect(state.executionResult?.error).not.toBeNull();
    expect(state.executionResult?.error?.type).toBe("NullPointerError");
  });

  it("resets execution state and activeTab on reset()", () => {
    useExecutionStore.setState({
      frames: [
        {
          step: 1,
          line: 1,
          event: "init",
          nodes: {},
          pointers: {},
          variables: {},
        },
      ],
      isRunning: true,
      activeTab: "result",
      executionResult: {
        type: "EXECUTION_RESULT",
        frames: [],
        output: null,
        executionTimeMs: 10,
        error: null,
      },
      activeTestCaseIndex: 3,
    });

    useExecutionStore.getState().reset();

    const state = useExecutionStore.getState();
    expect(state.frames).toEqual([]);
    expect(state.isRunning).toBe(false);
    expect(state.activeTab).toBe("testcase");
    expect(state.executionResult).toBeNull();
    expect(state.activeTestCaseIndex).toBe(0);
  });

  it("aborts execution and sets CompilationError when Monaco reports critical TS markers", async () => {
    const { setMonaco } = await import("@/lib/monaco/setup");

    // Mock Monaco editor with a critical TypeScript error
    const mockMonaco = {
      editor: {
        getModelMarkers: () => [
          {
            severity: 8, // MarkerSeverity.Error
            message: "Type 'void' is not assignable to type 'boolean'.",
            startLineNumber: 4,
            startColumn: 10,
            code: "2322",
            resource: { path: "/solution.ts" },
          },
        ],
      },
    };

    setMonaco(mockMonaco as any);

    try {
      await useExecutionStore
        .getState()
        .runExecution(problem, "function hasCycle() {}");

      const state = useExecutionStore.getState();
      expect(state.isRunning).toBe(false);
      expect(state.activeTab).toBe("result");
      expect(state.executionResult?.error?.type).toBe("CompilationError");
      expect(state.executionResult?.error?.message).toContain(
        "Type 'void' is not assignable to type 'boolean'",
      );
      expect(state.executionResult?.error?.message).toContain("TS2322");
      expect(state.executionResult?.error?.line).toBe(4);
    } finally {
      setMonaco(null as any);
    }
  });

  describe("Run Button Rate Limiter (Max 2 runs per 5s)", () => {
    it("allows up to 2 runs within 5 seconds without error", () => {
      expect(() => useExecutionStore.getState().triggerRun()).not.toThrow();
      expect(useExecutionStore.getState().runTimestamps.length).toBe(1);

      expect(() => useExecutionStore.getState().triggerRun()).not.toThrow();
      expect(useExecutionStore.getState().runTimestamps.length).toBe(2);
    });

    it("throws RateLimitError on 3rd run within 5 seconds with natural human copy", async () => {
      const { RateLimitError } = await import("../execution-store");

      useExecutionStore.getState().triggerRun();
      useExecutionStore.getState().triggerRun();

      let caughtError: any = null;
      try {
        useExecutionStore.getState().triggerRun();
      } catch (err: any) {
        caughtError = err;
      }

      expect(caughtError).not.toBeNull();
      expect(caughtError).toBeInstanceOf(RateLimitError);
      expect(caughtError.name).toBe("RateLimitError");
      expect(caughtError.message).toBe(
        "Whoa, too fast! Please wait a few seconds.",
      );
      expect(caughtError.secondsRemaining).toBeGreaterThanOrEqual(1);
      expect(caughtError.secondsRemaining).toBeLessThanOrEqual(5);
    });

    it("prunes timestamps older than 5000ms and allows runs after window expires", () => {
      const now = Date.now();
      // Set 2 old timestamps from 6 seconds ago
      useExecutionStore.setState({
        runTimestamps: [now - 6000, now - 5500],
      });

      // Should prune expired timestamps and succeed
      expect(() => useExecutionStore.getState().triggerRun()).not.toThrow();
      const current = useExecutionStore.getState().runTimestamps;
      expect(current.length).toBe(1);
      expect(current[0]).toBeGreaterThanOrEqual(now);
    });

    it("clears runTimestamps on store reset()", () => {
      useExecutionStore.getState().triggerRun();
      expect(useExecutionStore.getState().runTimestamps.length).toBe(1);

      useExecutionStore.getState().reset();
      expect(useExecutionStore.getState().runTimestamps).toEqual([]);
    });

    it("enforces worker dispatch rate limit security layer in executor-client", async () => {
      const { checkWorkerDispatchRateLimit, resetWorkerDispatchRateLimit } =
        await import("@/lib/worker/executor-client");

      resetWorkerDispatchRateLimit();

      // First two dispatches allowed
      expect(checkWorkerDispatchRateLimit()).toBeNull();
      expect(checkWorkerDispatchRateLimit()).toBeNull();

      // Third dispatch within 5s blocked
      const remaining = checkWorkerDispatchRateLimit();
      expect(remaining).not.toBeNull();
      expect(remaining!).toBeGreaterThanOrEqual(1);
      expect(remaining!).toBeLessThanOrEqual(5);

      resetWorkerDispatchRateLimit();
      expect(checkWorkerDispatchRateLimit()).toBeNull();
    });
  });

  describe("C++ Language Support & Execution Fallback", () => {
    it("sets activeLanguage in execution store", () => {
      useExecutionStore.getState().setActiveLanguage("cpp");
      expect(useExecutionStore.getState().activeLanguage).toBe("cpp");

      useExecutionStore.getState().setActiveLanguage("typescript");
      expect(useExecutionStore.getState().activeLanguage).toBe("typescript");
    });

    it("intercepts triggerRun when language is C++ and displays graceful v2 WebAssembly notice", () => {
      useExecutionStore.getState().setActiveLanguage("cpp");
      expect(() => useExecutionStore.getState().triggerRun()).not.toThrow();

      const state = useExecutionStore.getState();
      expect(state.activeTab).toBe("result");
      expect(state.isRunning).toBe(false);
      expect(state.executionResult).not.toBeNull();
      expect(state.executionResult?.error?.message).toBe(
        "C++ execution requires WebAssembly and is coming in v2. Editor and auto-save are fully active.",
      );
      expect(state.executionResult?.error?.hint).toContain(
        "Switch to TypeScript or JavaScript",
      );
    });

    it("intercepts runExecution when language is C++ without invoking Web Worker", async () => {
      useExecutionStore.getState().setActiveLanguage("cpp");
      await useExecutionStore
        .getState()
        .runExecution(problem, "class Solution {};");

      const state = useExecutionStore.getState();
      expect(state.activeTab).toBe("result");
      expect(state.isRunning).toBe(false);
      expect(state.executionResult?.error?.message).toBe(
        "C++ execution requires WebAssembly and is coming in v2. Editor and auto-save are fully active.",
      );
    });
  });

  describe("Custom Test Cases & Input Overrides Synchronization", () => {
    it("stores custom test cases and input overrides in Zustand store", () => {
      const customCase = {
        id: "custom-case-5",
        name: "Case 5",
        input: { list: [1, 2, 3], pos: -1 },
        expected: false,
      };

      useExecutionStore.getState().setCustomTestCases([customCase]);
      expect(useExecutionStore.getState().customTestCases).toHaveLength(1);

      useExecutionStore.getState().setTestCaseInputOverride("custom-case-5", {
        list: [1, 1, 1, 1, 1],
        pos: -1,
      });
      expect(
        useExecutionStore.getState().testCaseInputOverrides["custom-case-5"],
      ).toEqual({
        list: [1, 1, 1, 1, 1],
        pos: -1,
      });

      const effective = useExecutionStore
        .getState()
        .getEffectiveTestCases(problem);
      expect(effective).toHaveLength(problem.testCases.length + 1);
      const case5 = effective.find((c) => c.id === "custom-case-5");
      expect(case5?.input).toEqual({ list: [1, 1, 1, 1, 1], pos: -1 });
    });

    it("executes custom test case with overridden input and accurately reports failure when output mismatches", async () => {
      useExecutionStore.getState().setCurrentProblem(problem);
      const customCase = {
        id: "custom-5",
        name: "Case 5",
        input: { list: [], pos: -1 },
        expected: false,
      };

      useExecutionStore.getState().setCustomTestCases([customCase]);
      useExecutionStore.getState().setTestCaseInputOverride("custom-5", {
        list: [1, 1, 1, 1, 1],
        pos: -1,
      });

      // User code always returns true (which is wrong for Case 5 since pos is -1)
      const faultyCode = `
        function hasCycle(head: ListNode | null): boolean {
          return true;
        }
      `;

      useExecutionStore
        .getState()
        .setActiveTestCaseIndex(problem.testCases.length); // Select Custom Case
      await useExecutionStore.getState().runExecution(problem, faultyCode);

      const state = useExecutionStore.getState();
      expect(state.executionResult).not.toBeNull();
      expect(state.executionResult?.batchValidation).toBeDefined();

      const batch = state.executionResult?.batchValidation!;
      expect(batch.totalCount).toBe(problem.testCases.length + 1);

      const case5Result = batch.results.find(
        (r) => r.testCaseId === "custom-5",
      );
      expect(case5Result).toBeDefined();
      expect(case5Result?.passed).toBe(false); // expected false, output was true
    });
  });

  describe("Breakpoint Management & Navigation", () => {
    it("toggles breakpoints and maintains sorted order", () => {
      const { toggleBreakpoint, clearBreakpoints } =
        useExecutionStore.getState();
      clearBreakpoints();

      toggleBreakpoint(15);
      expect(useExecutionStore.getState().breakpoints).toEqual([15]);

      toggleBreakpoint(5);
      expect(useExecutionStore.getState().breakpoints).toEqual([5, 15]);

      toggleBreakpoint(10);
      expect(useExecutionStore.getState().breakpoints).toEqual([5, 10, 15]);

      // Toggling 10 again removes it
      toggleBreakpoint(10);
      expect(useExecutionStore.getState().breakpoints).toEqual([5, 15]);

      clearBreakpoints();
      expect(useExecutionStore.getState().breakpoints).toEqual([]);
    });

    it("jumps to next and previous breakpoints based on frame execution line numbers", () => {
      const mockFrames = [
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
          line: 5,
          event: "pointer_move",
          nodes: {},
          pointers: {},
          variables: {},
        },
        {
          step: 2,
          line: 8,
          event: "var_change",
          nodes: {},
          pointers: {},
          variables: {},
        },
        {
          step: 3,
          line: 5,
          event: "pointer_move",
          nodes: {},
          pointers: {},
          variables: {},
        },
        {
          step: 4,
          line: 12,
          event: "return",
          nodes: {},
          pointers: {},
          variables: {},
        },
      ];

      useExecutionStore.setState({
        frames: mockFrames as any,
        currentStep: 0,
        breakpoints: [5],
      });

      // From step 0, next breakpoint is at step 1 (line 5)
      useExecutionStore.getState().jumpToNextBreakpoint();
      expect(useExecutionStore.getState().currentStep).toBe(1);

      // From step 1, next breakpoint is at step 3 (line 5)
      useExecutionStore.getState().jumpToNextBreakpoint();
      expect(useExecutionStore.getState().currentStep).toBe(3);

      // From step 3, previous breakpoint is at step 1
      useExecutionStore.getState().jumpToPreviousBreakpoint();
      expect(useExecutionStore.getState().currentStep).toBe(1);

      // From step 1, there are no earlier breakpoints, so currentStep safely remains 1
      useExecutionStore.getState().jumpToPreviousBreakpoint();
      expect(useExecutionStore.getState().currentStep).toBe(1);
    });

    it("toggles floating code panel state", () => {
      expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(false);

      useExecutionStore.getState().toggleFloatingCode();
      expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(true);

      useExecutionStore.getState().toggleFloatingCode();
      expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(false);

      useExecutionStore.getState().setIsFloatingCodeOpen(true);
      expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(true);
    });
  });

  describe("Strict Debug Mode & Exit Debugging State Machine", () => {
    it("sets isDebugMode to true and opens player on runDebug, and completely resets on stopDebugging()", async () => {
      expect(useExecutionStore.getState().isDebugMode).toBe(false);

      const solution = `
        function hasCycle(head: ListNode | null): boolean {
          return false;
        }
      `;

      await useExecutionStore.getState().runDebug(problem, solution);

      const debugState = useExecutionStore.getState();
      expect(debugState.isDebugMode).toBe(true);
      expect(debugState.isPlayerOpen).toBe(true);
      expect(debugState.frames.length).toBeGreaterThan(0);

      // Stop debugging
      debugState.stopDebugging();

      const stoppedState = useExecutionStore.getState();
      expect(stoppedState.isDebugMode).toBe(false);
      expect(stoppedState.isPlayerOpen).toBe(false);
      expect(stoppedState.isPlaying).toBe(false);
      expect(stoppedState.currentStep).toBe(0);
      expect(stoppedState.frames).toEqual([]);
      expect(stoppedState.executionResult).toBeNull();
    });

    it("exits isDebugMode when normal runExecution is launched", async () => {
      useExecutionStore.setState({ isDebugMode: true, isPlayerOpen: true });
      expect(useExecutionStore.getState().isDebugMode).toBe(true);

      const solution = `
        function hasCycle(head: ListNode | null): boolean {
          return false;
        }
      `;

      await useExecutionStore.getState().runExecution(problem, solution);
      expect(useExecutionStore.getState().isDebugMode).toBe(false);
      expect(useExecutionStore.getState().isPlayerOpen).toBe(false);
      expect(useExecutionStore.getState().isTrackerOpen).toBe(false);
    });

    it("closing tracker dock via setIsTrackerOpen(false) or setIsPlayerOpen(false) hides dock but STRICTLY keeps isDebugMode true", () => {
      useExecutionStore.setState({
        isDebugMode: true,
        isTrackerOpen: true,
        isPlayerOpen: true,
      });
      expect(useExecutionStore.getState().isDebugMode).toBe(true);
      expect(useExecutionStore.getState().isTrackerOpen).toBe(true);

      // Close the dock via 'X' action
      useExecutionStore.getState().setIsTrackerOpen(false);

      const state = useExecutionStore.getState();
      expect(state.isTrackerOpen).toBe(false);
      expect(state.isPlayerOpen).toBe(false);
      // Debugging must NOT stop when dock is closed
      expect(state.isDebugMode).toBe(true);

      // Restore the dock
      useExecutionStore.getState().setIsTrackerOpen(true);
      expect(useExecutionStore.getState().isTrackerOpen).toBe(true);
      expect(useExecutionStore.getState().isDebugMode).toBe(true);
    });

    it("swaps active frames instantly from framesMap on setActiveTestCaseIndex without re-running worker or triggering rate limiter", async () => {
      const solution = `
        function hasCycle(head: ListNode | null): boolean {
          return false;
        }
      `;

      await useExecutionStore.getState().runDebug(problem, solution, 0);

      const stateAfterDebug = useExecutionStore.getState();
      expect(stateAfterDebug.isDebugMode).toBe(true);
      expect(Object.keys(stateAfterDebug.framesMap).length).toBeGreaterThan(1);

      const case0Frames = stateAfterDebug.frames;
      expect(case0Frames.length).toBeGreaterThan(0);

      // Rapidly switch between cases multiple times within milliseconds
      // (Under the old code this would have triggered the 2-runs-per-5s rate limit and worker re-runs)
      useExecutionStore.getState().setActiveTestCaseIndex(1);
      const stateCase1 = useExecutionStore.getState();
      expect(stateCase1.activeTestCaseIndex).toBe(1);
      expect(stateCase1.currentStep).toBe(0);
      expect(stateCase1.isDebugMode).toBe(true);

      useExecutionStore.getState().setActiveTestCaseIndex(2);
      const stateCase2 = useExecutionStore.getState();
      expect(stateCase2.activeTestCaseIndex).toBe(2);
      expect(stateCase2.currentStep).toBe(0);
      expect(stateCase2.isDebugMode).toBe(true);

      useExecutionStore.getState().setActiveTestCaseIndex(0);
      const stateCase0Again = useExecutionStore.getState();
      expect(stateCase0Again.activeTestCaseIndex).toBe(0);
      expect(stateCase0Again.frames).toEqual(case0Frames);
      expect(stateCase0Again.isDebugMode).toBe(true);
    });
  });
});
