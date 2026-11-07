import { describe, it, expect, beforeEach } from "bun:test";
import { ExecutionTracker } from "../execution-tracker";
import { useExecutionStore } from "@/lib/store/execution-store";
import { happyNumber } from "@/problems/happy-number";
import { linkedListCycle } from "@/problems/linked-list-cycle";
import { executeSandbox } from "@/lib/worker/executor.worker";
import { resetWorkerDispatchRateLimit } from "@/lib/worker/executor-client";

describe("IDE-Level Debugger Enhancements", () => {
  beforeEach(() => {
    resetWorkerDispatchRateLimit();
    useExecutionStore.getState().reset();
    useExecutionStore.getState().setActiveLanguage("javascript");
  });

  describe("1. Frame Noise Reduction (Smart Filtering)", () => {
    it("filters out redundant micro-step math variables (d, num, totalSum) while preserving pointer movements", () => {
      const tracker = new ExecutionTracker();
      tracker.initImplicit(19);

      // Micro-step math loop:
      // totalSum = 0; d = 9; num = 1; totalSum += 81; d = 1; num = 0; totalSum += 1;
      tracker.setVar("totalSum", 0, 11);
      tracker.setVar("d", 9, 13);
      tracker.setVar("num", 1, 14);
      tracker.setVar("totalSum", 81, 15);
      tracker.setVar("d", 1, 13);
      tracker.setVar("num", 0, 14);
      tracker.setVar("totalSum", 82, 15);

      // Only the initial frame should exist so far; internal math didn't change the graph
      expect(tracker.getFrames().length).toBe(1);

      // Now a pointer/variable changes:
      tracker.setVar("slow", 82, 23);
      expect(tracker.getFrames().length).toBe(2);
      expect(tracker.getFrames()[1].line).toBe(23);
      expect(tracker.getFrames()[1].variables["slow"]).toBe(82);

      // More micro-steps:
      tracker.setVar("d", 2, 13);
      tracker.setVar("totalSum", 4, 15);
      expect(tracker.getFrames().length).toBe(2);

      // Return statement is preserved:
      tracker.returnVal(true, 26);
      expect(tracker.getFrames().length).toBe(3);
      expect(tracker.getFrames()[2].event).toBe("return");
      expect(tracker.getFrames()[2].line).toBe(26);
    });

    it("emits a frame when a significant block-level variable updates (e.g., count, carry)", () => {
      const tracker = new ExecutionTracker();
      tracker.init({}, {});

      // Significant variable update
      tracker.setVar("count", 1, 5);
      expect(tracker.getFrames().length).toBe(2);
      expect(tracker.getFrames()[1].variables["count"]).toBe(1);
      expect(tracker.getFrames()[1].line).toBe(5);

      // Setting to the same value should NOT emit a duplicate frame
      tracker.setVar("count", 1, 5);
      expect(tracker.getFrames().length).toBe(2);

      // Updating to a new value emits a frame
      tracker.setVar("count", 2, 6);
      expect(tracker.getFrames().length).toBe(3);
      expect(tracker.getFrames()[2].variables["count"]).toBe(2);
      expect(tracker.getFrames()[2].line).toBe(6);
    });

    it("reduces Happy Number Case 0 frames from 150+ micro-steps to <= 20 clean algorithm steps", async () => {
      const code = `
        function isHappy(n) {
          function getNext(num) {
            let totalSum = 0;
            while (num > 0) {
              let d = num % 10;
              num = Math.floor(num / 10);
              totalSum += d * d;
            }
            return totalSum;
          }

          let slow = n;
          let fast = getNext(n);
          while (fast !== 1 && slow !== fast) {
            slow = getNext(slow);
            fast = getNext(getNext(fast));
          }
          return fast === 1;
        }
      `;

      const response = await executeSandbox({
        type: "EXECUTE",
        code,
        problemDef: happyNumber,
        activeTestCase: happyNumber.testCases[0],
        allTestCases: happyNumber.testCases,
      });

      expect(response.output).toBe(true);
      expect(response.frames.length).toBeGreaterThan(0);
      expect(response.frames.length).toBeLessThanOrEqual(20);

      // Verify every frame has a valid line number for Monaco editor synchronization
      for (const frame of response.frames) {
        expect(frame.line).toBeGreaterThan(0);
      }
    });
  });

  describe("2. Auto-Fullscreen on Debug", () => {
    it('sets visualizerFullscreen: true and activeTab: "visualizer" on successful debug execution', async () => {
      const code = `
        function hasCycle(head) {
          if (!head) return false;
          let slow = head;
          let fast = head;
          while (fast && fast.next) {
            slow = slow.next;
            fast = fast.next.next;
            if (slow === fast) return true;
          }
          return false;
        }
      `;
      useExecutionStore.getState().setCurrentProblem(linkedListCycle);
      useExecutionStore.getState().setCurrentCode(code);

      await useExecutionStore.getState().runDebug(linkedListCycle, code);

      const updated = useExecutionStore.getState();
      expect(updated.visualizerFullscreen).toBe(true);
      expect(updated.activeTab).toBe("visualizer");
      expect(updated.isPlayerOpen).toBe(true);
      expect(updated.frames.length).toBeGreaterThan(0);
    });

    it('leaves visualizerFullscreen: false and switches to activeTab: "result" on fatal syntax/compilation error', async () => {
      const store = useExecutionStore.getState();
      store.setCurrentProblem(linkedListCycle);
      // Syntax error code that prevents compilation
      const syntaxErrorCode = `
        function hasCycle(head) {
          return head === ; // Syntax Error
        }
      `;
      store.setCurrentCode(syntaxErrorCode);

      await store.runDebug(linkedListCycle, syntaxErrorCode);

      const updated = useExecutionStore.getState();
      expect(updated.visualizerFullscreen).toBe(false);
      expect(updated.activeTab).toBe("result");
      expect(updated.isPlayerOpen).toBe(false);
      expect(updated.isDebugMode).toBe(false);
      expect(updated.executionResult?.error).toBeDefined();
    });

    it("shows result tab and does not enter debug mode when execution throws runtime error", async () => {
      const store = useExecutionStore.getState();
      store.setCurrentProblem(linkedListCycle);
      const runtimeErrorCode = `
        function hasCycle(head) {
          let dummy = null;
          return dummy.next; // NullPointerError
        }
      `;
      store.setCurrentCode(runtimeErrorCode);

      await store.runDebug(linkedListCycle, runtimeErrorCode);

      const updated = useExecutionStore.getState();
      expect(updated.isDebugMode).toBe(false);
      expect(updated.activeTab).toBe("result");
      expect(updated.executionResult?.error?.message).toContain(
        "NullPointerError",
      );
    });

    it("toggleVisualizerFullscreen toggles between fullscreen and normal state", () => {
      const store = useExecutionStore.getState();
      expect(store.visualizerFullscreen).toBe(false);

      store.toggleVisualizerFullscreen();
      expect(useExecutionStore.getState().visualizerFullscreen).toBe(true);

      store.toggleVisualizerFullscreen();
      expect(useExecutionStore.getState().visualizerFullscreen).toBe(false);
    });
  });

  describe("3. In-Visualizer Testcase Switcher", () => {
    it("changing activeTestCaseIndex preserves player and fullscreen state while resetting step", () => {
      // Simulate state with active frames and fullscreen from Case 1
      useExecutionStore.setState({
        activeTestCaseIndex: 0,
        currentStep: 5,
        isPlaying: true,
        isPlayerOpen: true,
        isDebugMode: true,
        visualizerFullscreen: true,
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
      });

      // Switch to Case 2
      useExecutionStore.getState().setActiveTestCaseIndex(1);

      const state = useExecutionStore.getState();
      expect(state.activeTestCaseIndex).toBe(1);
      expect(state.currentStep).toBe(0);
      expect(state.isPlaying).toBe(false);
      expect(state.isPlayerOpen).toBe(true);
      expect(state.isDebugMode).toBe(true);
      expect(state.visualizerFullscreen).toBe(true);
    });
  });
});
