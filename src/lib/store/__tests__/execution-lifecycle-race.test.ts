import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { useExecutionStore } from "../execution-store";
import {
  cancelActiveExecution,
  checkWorkerDispatchRateLimit,
  executeCode,
  resetWorkerDispatchRateLimit,
  terminateWorker,
} from "@/lib/worker/executor-client";
import { executeSandbox } from "@/lib/worker/executor.worker";
import { getProblemById } from "@/problems/registry";
import { ListNode, Node, TreeNode } from "@/types";

interface MockWorkerInstance {
  onmessage: ((event: MessageEvent<any>) => void) | null;
  onerror: ((err: ErrorEvent) => void) | null;
  terminated: boolean;
  postedMessages: any[];
  postMessage: (msg: any) => void;
  terminate: () => void;
}

function installMockWorkerHarness() {
  const instances: MockWorkerInstance[] = [];
  const prevWindow = (globalThis as any).window;
  const prevWorker = (globalThis as any).Worker;

  const target = new EventTarget();
  (target as any).innerWidth = 1280;
  (globalThis as any).window = target;

  class MockWorker implements MockWorkerInstance {
    onmessage: ((event: MessageEvent<any>) => void) | null = null;
    onerror: ((err: ErrorEvent) => void) | null = null;
    terminated = false;
    postedMessages: any[] = [];

    constructor() {
      instances.push(this);
    }

    postMessage(msg: any) {
      this.postedMessages.push(msg);
    }

    terminate() {
      this.terminated = true;
    }
  }

  (globalThis as any).Worker = MockWorker;

  return {
    instances,
    restore: () => {
      cancelActiveExecution();
      terminateWorker();
      if (prevWindow === undefined) {
        delete (globalThis as any).window;
      } else {
        (globalThis as any).window = prevWindow;
      }
      if (prevWorker === undefined) {
        delete (globalThis as any).Worker;
      } else {
        (globalThis as any).Worker = prevWorker;
      }
    },
  };
}

describe("Surgical Execution Lifecycle Race & Mode Isolation", () => {
  const problem = getProblemById("linked-list-cycle")!;
  const validSolution = `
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

  beforeEach(() => {
    resetWorkerDispatchRateLimit();
    useExecutionStore.getState().reset();
    useExecutionStore.getState().setCurrentProblem(problem);
    useExecutionStore.getState().setCurrentCode(validSolution);
    useExecutionStore.getState().setActiveLanguage("typescript");
  });

  afterEach(() => {
    cancelActiveExecution();
    terminateWorker();
    resetWorkerDispatchRateLimit();
    useExecutionStore.getState().reset();
  });

  describe("Task 1: Worker Client RequestId Correlation, Termination & Global Isolation", () => {
    it("terminates busy worker and settles superseded promise with cancelled: true when a new executeCode or cancelActiveExecution occurs", async () => {
      const harness = installMockWorkerHarness();
      try {
        const firstPromise = executeCode({
          type: "RUN",
          mode: "run",
          code: validSolution,
          problemId: problem.id,
          problemDef: problem,
          activeTestCase: problem.testCases[0],
          allTestCases: problem.testCases,
          bypassRateLimit: true,
        });

        expect(harness.instances).toHaveLength(1);
        const w1 = harness.instances[0];
        expect(w1.postedMessages).toHaveLength(1);
        expect(w1.postedMessages[0].mode).toBe("run");
        expect(typeof w1.postedMessages[0].requestId).toBe("string");

        // Dispatch a second request (Debug) while first Run is still in-flight
        const secondPromise = executeCode({
          type: "EXECUTE",
          mode: "debug",
          code: validSolution,
          problemId: problem.id,
          problemDef: problem,
          activeTestCase: problem.testCases[0],
          allTestCases: problem.testCases,
          bypassRateLimit: true,
        });

        const firstResult = await firstPromise;
        expect(firstResult.cancelled).toBe(true);
        expect(w1.terminated).toBe(true);

        expect(harness.instances).toHaveLength(2);
        const w2 = harness.instances[1];
        expect(w2.terminated).toBe(false);
        expect(w2.postedMessages).toHaveLength(1);
        expect(w2.postedMessages[0].mode).toBe("debug");

        // Now cancel explicitly
        cancelActiveExecution();
        const secondResult = await secondPromise;
        expect(secondResult.cancelled).toBe(true);
        expect(w2.terminated).toBe(true);
      } finally {
        harness.restore();
      }
    });

    it("ignores stale EXECUTION_START / EXECUTION_RESULT messages with mismatched requestId and discards errored workers", async () => {
      const harness = installMockWorkerHarness();
      try {
        const execPromise = executeCode({
          type: "EXECUTE",
          mode: "debug",
          code: validSolution,
          problemId: problem.id,
          problemDef: problem,
          activeTestCase: problem.testCases[0],
          allTestCases: problem.testCases,
          bypassRateLimit: true,
        });

        const w1 = harness.instances[0];
        const activeReqId = w1.postedMessages[0].requestId;

        // Mismatched requestId should be completely ignored
        w1.onmessage?.({
          data: {
            type: "EXECUTION_RESULT",
            requestId: "stale_req_999",
            frames: [],
            framesMap: {},
            output: "stale",
            executionTimeMs: 5,
            error: null,
          },
        } as MessageEvent);

        // Trigger worker crash (onerror) — must settle with error AND terminate w1
        w1.onerror?.({ message: "Worker script crashed" } as ErrorEvent);

        const crashRes = await execPromise;
        expect(crashRes.error).not.toBeNull();
        expect(w1.terminated).toBe(true);

        // Subsequent executeCode creates a fresh worker instance
        const nextPromise = executeCode({
          type: "EXECUTE",
          mode: "debug",
          code: validSolution,
          problemId: problem.id,
          problemDef: problem,
          activeTestCase: problem.testCases[0],
          allTestCases: problem.testCases,
          bypassRateLimit: true,
        });

        expect(harness.instances).toHaveLength(2);
        const w2 = harness.instances[1];
        const req2Id = w2.postedMessages[0].requestId;
        expect(req2Id).not.toBe(activeReqId);

        w2.onmessage?.({
          data: {
            type: "EXECUTION_START",
            requestId: req2Id,
          },
        } as MessageEvent);

        w2.onmessage?.({
          data: {
            type: "EXECUTION_RESULT",
            requestId: req2Id,
            frames: [
              {
                step: 0,
                line: 2,
                event: "init",
                nodes: {},
                pointers: {},
                variables: {},
              },
            ],
            framesMap: {},
            output: true,
            executionTimeMs: 12,
            error: null,
          },
        } as MessageEvent);

        const okRes = await nextPromise;
        expect(okRes.error).toBeNull();
        expect(okRes.frames).toHaveLength(1);
      } finally {
        harness.restore();
      }
    });

    it("enforces explicit mode='debug' over type='RUN' and restores worker global constructors after Debug runs", async () => {
      const debugRes = await executeSandbox({
        type: "RUN",
        mode: "debug",
        requestId: "req_explicit_debug",
        code: validSolution,
        problemId: problem.id,
        problemDef: problem,
        activeTestCase: problem.testCases[0],
        allTestCases: [problem.testCases[0]],
      });

      expect(debugRes.requestId).toBe("req_explicit_debug");
      expect(debugRes.error).toBeNull();
      expect(debugRes.frames.length).toBeGreaterThan(0);

      // Verify worker globals were cleanly restored after Debug instrumentation
      expect((globalThis as any).ListNode).toBe(ListNode);
      expect((globalThis as any).TreeNode).toBe(TreeNode);
      expect((globalThis as any).Node).toBe(Node);
      expect((globalThis as any).__pushFrame).toBeUndefined();
      expect((globalThis as any).__popFrame).toBeUndefined();
      expect((globalThis as any).__recordErrorStack).toBeUndefined();

      // Subsequent Run -> Debug continues cleanly
      const runRes = await executeSandbox({
        type: "RUN",
        mode: "run",
        requestId: "req_followup_run",
        code: validSolution,
        problemId: problem.id,
        problemDef: problem,
        activeTestCase: problem.testCases[0],
        allTestCases: [problem.testCases[0]],
      });
      expect(runRes.requestId).toBe("req_followup_run");
      expect(runRes.frames).toEqual([]);
      expect(runRes.validation?.passed).toBe(true);
    });

    it("skips duplicate client rate limiting when bypassRateLimit is true while preserving standalone checkWorkerDispatchRateLimit", async () => {
      const harness = installMockWorkerHarness();
      try {
        resetWorkerDispatchRateLimit();
        expect(checkWorkerDispatchRateLimit()).toBeNull();
        expect(checkWorkerDispatchRateLimit()).toBeNull();
        // 3rd standalone check is rate limited
        expect(checkWorkerDispatchRateLimit()).not.toBeNull();

        // Store-authorized dispatch with bypassRateLimit: true succeeds anyway
        const p = executeCode({
          type: "EXECUTE",
          mode: "debug",
          code: validSolution,
          problemId: problem.id,
          problemDef: problem,
          activeTestCase: problem.testCases[0],
          allTestCases: [problem.testCases[0]],
          bypassRateLimit: true,
        });

        const w = harness.instances[0];
        const reqId = w.postedMessages[0].requestId;
        w.onmessage?.({
          data: {
            type: "EXECUTION_RESULT",
            requestId: reqId,
            frames: [],
            framesMap: {},
            output: false,
            executionTimeMs: 1,
            error: null,
          },
        } as MessageEvent);

        const res = await p;
        expect(res.error).toBeNull();
      } finally {
        harness.restore();
      }
    });
  });

  describe("Task 2: Store Mode-Explicit Lifecycle, Token Cancellation & Zero-Frame Guard", () => {
    it("transitions deterministically through Run -> Debug -> Stop Debug -> Debug", async () => {
      // 1. Run
      await useExecutionStore
        .getState()
        .runExecution(problem, validSolution, undefined, undefined, "run");

      let state = useExecutionStore.getState();
      expect(state.isDebugMode).toBe(false);
      expect(state.activeTab).toBe("result");
      expect(state.frames).toEqual([]);

      // 2. Debug (directly following Run)
      await useExecutionStore
        .getState()
        .runExecution(problem, validSolution, undefined, undefined, "debug");

      state = useExecutionStore.getState();
      expect(state.isDebugMode).toBe(true);
      expect(state.activeTab).toBe("visualizer");
      expect(state.visualizerFullscreen).toBe(true);
      expect(state.isFullScreen).toBe(true);
      expect(state.isPlayerOpen).toBe(true);
      expect(state.isTrackerOpen).toBe(true);
      expect(state.frames.length).toBeGreaterThan(0);

      // 3. Stop Debug
      useExecutionStore.getState().stopDebugging();
      state = useExecutionStore.getState();
      expect(state.isDebugMode).toBe(false);
      expect(state.isPlayerOpen).toBe(false);
      expect(state.isTrackerOpen).toBe(false);
      expect(state.frames).toEqual([]);

      // 4. Re-enter Debug
      await useExecutionStore.getState().runDebug(problem, validSolution);
      state = useExecutionStore.getState();
      expect(state.isDebugMode).toBe(true);
      expect(state.activeTab).toBe("visualizer");
      expect(state.frames.length).toBeGreaterThan(0);
    });

    it("prevents a stale in-flight Run response from overwriting a subsequent Debug session or Stop Debug", async () => {
      const harness = installMockWorkerHarness();
      try {
        // Start Run in-flight
        const runPromise = useExecutionStore
          .getState()
          .runExecution(problem, validSolution, undefined, undefined, "run");

        expect(harness.instances).toHaveLength(1);
        const runWorker = harness.instances[0];
        expect(runWorker.postedMessages[0].mode).toBe("run");

        // Before Run resolves, user clicks Debug via triggerDebug()
        useExecutionStore.getState().triggerDebug();

        // Wait for runPromise to settle (cancelled)
        await runPromise;

        // Run worker must be terminated and Debug worker spawned
        expect(runWorker.terminated).toBe(true);
        expect(harness.instances).toHaveLength(2);
        const debugWorker = harness.instances[1];
        expect(debugWorker.postedMessages[0].mode).toBe("debug");

        const debugReqId = debugWorker.postedMessages[0].requestId;
        const fakeFrames = [
          {
            step: 0,
            line: 2,
            event: "init" as const,
            nodes: {},
            pointers: {},
            variables: { slow: "node_0" },
          },
        ];

        debugWorker.onmessage?.({
          data: {
            type: "EXECUTION_RESULT",
            requestId: debugReqId,
            frames: fakeFrames,
            framesMap: { [problem.testCases[0].id]: fakeFrames },
            output: true,
            validation: { passed: true },
            executionTimeMs: 10,
            error: null,
          },
        } as MessageEvent);

        // Wait microtasks for runDebug continuation
        await new Promise((r) => setTimeout(r, 15));

        const afterDebug = useExecutionStore.getState();
        expect(afterDebug.isDebugMode).toBe(true);
        expect(afterDebug.activeTab).toBe("visualizer");
        expect(afterDebug.frames).toHaveLength(1);

        // Even if the old runWorker somehow emitted a late message, it cannot touch Debug state
        runWorker.onmessage?.({
          data: {
            type: "EXECUTION_RESULT",
            requestId: runWorker.postedMessages[0].requestId,
            frames: [],
            framesMap: {},
            output: false,
            executionTimeMs: 50,
            error: null,
          },
        } as MessageEvent);

        await new Promise((r) => setTimeout(r, 10));
        expect(useExecutionStore.getState().isDebugMode).toBe(true);
        expect(useExecutionStore.getState().activeTab).toBe("visualizer");

        // Now test Stop Debug cancelling an in-flight Debug execution
        useExecutionStore.getState().stopDebugging();
        resetWorkerDispatchRateLimit();
        useExecutionStore.setState({ runTimestamps: [] });

        useExecutionStore.getState().triggerDebug();
        // Idle worker from completed run is reused cleanly with a new requestId
        expect(harness.instances).toHaveLength(2);
        expect(debugWorker.postedMessages).toHaveLength(2);

        // User hits Stop Debug before debugWorker responds to the 2nd request
        useExecutionStore.getState().stopDebugging();
        expect(debugWorker.terminated).toBe(true);
        expect(useExecutionStore.getState().isDebugMode).toBe(false);
        expect(useExecutionStore.getState().isRunning).toBe(false);
        expect(useExecutionStore.getState().isExecuting).toBe(false);

        // Next Debug after mid-flight Stop Debug spawns a fresh worker (instance 3)
        useExecutionStore.getState().triggerDebug();
        expect(harness.instances).toHaveLength(3);
        const debugWorker3 = harness.instances[2];
        expect(debugWorker3.postedMessages[0].mode).toBe("debug");
      } finally {
        harness.restore();
      }
    });

    it("surfaces InstrumentationError instead of silently showing a normal Run result when Debug yields zero frames without an error", async () => {
      const harness = installMockWorkerHarness();
      try {
        const debugPromise = useExecutionStore
          .getState()
          .runDebug(problem, "function hasCycle(head) {}");

        const w = harness.instances[0];
        const reqId = w.postedMessages[0].requestId;

        w.onmessage?.({
          data: {
            type: "EXECUTION_RESULT",
            requestId: reqId,
            frames: [],
            framesMap: {},
            output: undefined,
            executionTimeMs: 4,
            error: null,
          },
        } as MessageEvent);

        await debugPromise;

        const state = useExecutionStore.getState();
        expect(state.isDebugMode).toBe(false);
        expect(state.activeTab).toBe("result");
        expect(state.status).toBe("runtime_error");
        expect(state.executionResult?.error?.type).toBe("InstrumentationError");
        expect(state.executionResult?.error?.message).toContain(
          "no execution trace frames",
        );
      } finally {
        harness.restore();
      }
    });

    it("requestRun clears isDebugMode, player/tracker, and all overlay flags while reset clears worker rate limit and tokens", () => {
      useExecutionStore.setState({
        isDebugMode: true,
        isPlayerOpen: true,
        isTrackerOpen: true,
        isFloatingCodeOpen: true,
        isCallStackOpen: true,
        isFloatingVariablesOpen: true,
        isFloatingHashMapOpen: true,
        visualizerFullscreen: true,
        isFullScreen: true,
        editorFullscreen: true,
        isFocusMode: true,
        activeTab: "visualizer",
      });

      useExecutionStore.getState().requestRun();

      const afterRequestRun = useExecutionStore.getState();
      expect(afterRequestRun.isDebugMode).toBe(false);
      expect(afterRequestRun.isPlayerOpen).toBe(false);
      expect(afterRequestRun.isTrackerOpen).toBe(false);
      expect(afterRequestRun.isFloatingCodeOpen).toBe(false);
      expect(afterRequestRun.isCallStackOpen).toBe(false);
      expect(afterRequestRun.isFloatingVariablesOpen).toBe(false);
      expect(afterRequestRun.isFloatingHashMapOpen).toBe(false);
      expect(afterRequestRun.visualizerFullscreen).toBe(false);
      expect(afterRequestRun.isFullScreen).toBe(false);
      expect(afterRequestRun.activeTab).toBe("result");

      // Exhaust worker dispatch rate limit, then call reset()
      expect(checkWorkerDispatchRateLimit()).toBeNull();
      expect(checkWorkerDispatchRateLimit()).toBeNull();
      expect(checkWorkerDispatchRateLimit()).not.toBeNull();

      useExecutionStore.getState().reset();
      expect(useExecutionStore.getState().runTrigger).toBe(0);
      expect(useExecutionStore.getState().runTimestamps).toEqual([]);
      expect(checkWorkerDispatchRateLimit()).toBeNull();
    });
  });
});
