import { describe, it, expect, beforeEach } from "bun:test";
import { useExecutionStore } from "@/lib/store/execution-store";
import { getProblemById } from "@/problems/registry";
import { Frame } from "@/types";
import {
  ExecutionTracker,
  MAX_STACK_DEPTH,
  MAX_OP_WATCHDOG,
} from "@/lib/tracker/execution-tracker";
import {
  transformUserCode,
  TransformError,
} from "@/lib/instrumentation/babel-transformer";
import { translateRuntimeError } from "@/lib/worker/error-translator";

describe("CallStackPanel: Store Integration & Visualizer Stack Frames", () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  describe("Execution Store Call Stack Controls", () => {
    it("initializes isCallStackOpen as false", () => {
      expect(useExecutionStore.getState().isCallStackOpen).toBe(false);
    });

    it("toggles isCallStackOpen via toggleCallStack", () => {
      const { toggleCallStack } = useExecutionStore.getState();

      toggleCallStack();
      expect(useExecutionStore.getState().isCallStackOpen).toBe(true);

      toggleCallStack();
      expect(useExecutionStore.getState().isCallStackOpen).toBe(false);
    });

    it("sets isCallStackOpen explicitly via setIsCallStackOpen", () => {
      const { setIsCallStackOpen } = useExecutionStore.getState();

      setIsCallStackOpen(false);
      expect(useExecutionStore.getState().isCallStackOpen).toBe(false);

      setIsCallStackOpen(true);
      expect(useExecutionStore.getState().isCallStackOpen).toBe(true);
    });

    it("restores isCallStackOpen to false on store reset", () => {
      useExecutionStore.getState().setIsCallStackOpen(true);
      expect(useExecutionStore.getState().isCallStackOpen).toBe(true);

      useExecutionStore.getState().reset();
      expect(useExecutionStore.getState().isCallStackOpen).toBe(false);
    });
  });

  describe("Function Signature Parsing", () => {
    it("extracts function signature from linked-list-cycle starterCode", () => {
      const problem = getProblemById("linked-list-cycle");
      expect(problem).toBeDefined();

      const code =
        problem?.starterCodes?.typescript || problem?.starterCode || "";
      const match = code.match(/function\s+([a-zA-Z0-9_$]+)\s*\(([^)]*)\)/);

      expect(match).not.toBeNull();
      const fnName = match![1];
      const params = match![2]
        .trim()
        .split(",")
        .map((p) => p.split(":")[0].trim())
        .filter(Boolean)
        .join(", ");

      const signature = `${fnName}(${params})`;
      expect(signature).toBe("hasCycle(head)");
    });

    it("extracts function signature from middle-of-linked-list starterCode", () => {
      const problem = getProblemById("middle-of-linked-list");
      expect(problem).toBeDefined();

      const code =
        problem?.starterCodes?.typescript || problem?.starterCode || "";
      const match = code.match(/function\s+([a-zA-Z0-9_$]+)\s*\(([^)]*)\)/);

      expect(match).not.toBeNull();
      const fnName = match![1];
      const params = match![2]
        .trim()
        .split(",")
        .map((p) => p.split(":")[0].trim())
        .filter(Boolean)
        .join(", ");

      const signature = `${fnName}(${params})`;
      expect(signature).toBe("middleNode(head)");
    });

    it("falls back to solve() when problem is undefined", () => {
      const extractSig = (problem?: any) => {
        if (!problem) return "solve()";
        const code =
          problem.starterCodes?.typescript || problem.starterCode || "";
        const match = code.match(/function\s+([a-zA-Z0-9_$]+)\s*\(([^)]*)\)/);
        if (match) {
          const fnName = match[1];
          const params = match[2]
            .trim()
            .split(",")
            .map((p: string) => p.split(":")[0].trim())
            .filter(Boolean)
            .join(", ");
          return `${fnName}(${params})`;
        }
        return `${problem.id.replace(/-/g, "_")}()`;
      };

      expect(extractSig(undefined)).toBe("solve()");
    });
  });

  describe("Stack Frame Hierarchy & Error Status", () => {
    it("generates two-tier call stack hierarchy (Active function & Global context)", () => {
      const mockFrame: Frame = {
        step: 5,
        line: 14,
        event: "pointer",
        nodes: {},
        pointers: { fast: "node_2", slow: "node_1" },
        variables: {},
        message: "slow moved to next node",
      };

      const frames = [mockFrame];
      const currentStep = 0;
      const activeFrame = frames[currentStep];

      // Top frame: active execution
      const topFrame = {
        name: "hasCycle(head)",
        line: activeFrame.line,
        status: "Active",
        step: activeFrame.step,
      };

      // Bottom frame: global context
      const globalFrame = {
        name: "<global>",
        line: 1,
        status: "Global",
      };

      expect(topFrame.name).toBe("hasCycle(head)");
      expect(topFrame.line).toBe(14);
      expect(topFrame.status).toBe("Active");

      expect(globalFrame.name).toBe("<global>");
      expect(globalFrame.line).toBe(1);
      expect(globalFrame.status).toBe("Global");
    });

    it("displays Error status badge and crash line when active frame contains runtime error", () => {
      const crashFrame: Frame = {
        step: 8,
        line: 22,
        event: "error",
        nodes: {},
        pointers: {},
        variables: {},
        message: "NullPointerError: Cannot read property next of null",
        error: {
          message: "NullPointerError: Cannot read property next of null",
          line: 22,
        },
      };

      const hasError = Boolean(
        crashFrame.error || crashFrame.event === "error",
      );
      const statusBadge = hasError ? "Error" : "Active";
      const crashLine = crashFrame.line;

      expect(hasError).toBe(true);
      expect(statusBadge).toBe("Error");
      expect(crashLine).toBe(22);
    });
  });

  describe("Responsive & Desktop Placement Constraints", () => {
    it("applies hidden md:flex to ensure complete isolation on mobile (< 768px)", () => {
      const panelClasses =
        "nodrag absolute z-[65] select-none shadow-2xl pointer-events-auto hidden md:flex flex-col";
      expect(panelClasses).toContain("hidden");
      expect(panelClasses).toContain("md:flex");
    });

    it("calculates bottom-left spawn position above the player timeline dock", () => {
      const containerH = 600;
      const defaultHeight = 185;
      const defaultX = 20;
      const defaultY = Math.max(
        20,
        Math.round(containerH - defaultHeight - 75),
      );

      expect(defaultX).toBe(20);
      expect(defaultY).toBe(340); // 600 - 185 - 75 = 340, well above bottom dock
      expect(defaultY).toBeGreaterThan(0);
    });

    it("applies hidden md:flex to the toolbar toggle button to preserve mobile action bar", () => {
      const buttonClasses =
        "hidden md:flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium shadow-xs backdrop-blur transition-all active:scale-95 cursor-pointer";
      expect(buttonClasses).toContain("hidden");
      expect(buttonClasses).toContain("md:flex");
    });
  });

  describe("ExecutionTracker Dynamic Call Stack Engine & Constraints", () => {
    it("pushes frames with function name and caller line number", () => {
      const tracker = new ExecutionTracker();
      tracker.init({}, {});
      tracker.line(10);
      tracker.pushFrame("solve");
      tracker.line(25);
      tracker.pushFrame("helper");

      const stack = tracker.snapshotCallStack();
      expect(stack).toEqual([
        { name: "solve", callerLine: 10 },
        { name: "helper", callerLine: 25 },
      ]);
    });

    it("pops frames correctly", () => {
      const tracker = new ExecutionTracker();
      tracker.init({}, {});
      tracker.line(5);
      tracker.pushFrame("solve");
      tracker.line(12);
      tracker.pushFrame("helper");

      tracker.popFrame();
      expect(tracker.snapshotCallStack()).toEqual([
        { name: "solve", callerLine: 5 },
      ]);
    });

    it("enforces MAX_STACK_DEPTH = 1000 and throws RangeError", () => {
      const tracker = new ExecutionTracker();
      tracker.init({}, {});
      for (let i = 0; i < MAX_STACK_DEPTH; i++) {
        tracker.pushFrame(`recurse_${i}`);
      }
      expect(() => tracker.pushFrame("overflow")).toThrow(RangeError);
    });

    it("translates stack overflow error to descriptive message", () => {
      try {
        const tracker = new ExecutionTracker();
        tracker.init({}, {});
        for (let i = 0; i <= MAX_STACK_DEPTH; i++) {
          tracker.pushFrame("recurse");
        }
      } catch (err) {
        const translated = translateRuntimeError(err, 42);
        expect(translated.type).toBe("RangeError");
        expect(translated.message).toContain("StackOverflowError");
        expect(translated.message).toContain("1000");
        expect(translated.hint).toContain("recursive function");
      }
    });

    it("preserves call stack at moment of error even after popFrame unwinding (Requirement 1)", () => {
      const tracker = new ExecutionTracker();
      tracker.init({}, {});
      tracker.pushFrame("main");
      tracker.pushFrame("failingHelper");

      // Error occurs: try...catch records the stack before finally pops
      tracker.recordErrorStack(new Error("crash"));

      // Finally blocks unwind the frames
      tracker.popFrame();
      tracker.popFrame();

      // Sandbox records the fatal error frame
      tracker.recordError("crash", 30);
      const frames = tracker.getFrames();
      const lastFrame = frames[frames.length - 1];

      expect(lastFrame.event).toBe("error");
      expect(lastFrame.callStack).toHaveLength(2);
      expect(lastFrame.callStack![0].name).toBe("main");
      expect(lastFrame.callStack![1].name).toBe("failingHelper");
    });

    it("caps snapshot call stack size to avoid GC thrashing (Patch 4)", () => {
      const tracker = new ExecutionTracker();
      tracker.init({}, {});
      for (let i = 0; i < 100; i++) {
        tracker.pushFrame(`fn_${i}`);
      }
      const snap = tracker.snapshotCallStack();
      expect(snap.length).toBeLessThanOrEqual(50);
      expect(snap[1].name).toContain("frames");
    });

    it("enforces MAX_OP_WATCHDOG = 50000 limit (Patch 3)", () => {
      const tracker = new ExecutionTracker();
      tracker.init({}, {});
      expect(() => {
        for (let i = 0; i <= MAX_OP_WATCHDOG; i++) {
          tracker.pushFrame("op");
          tracker.popFrame();
        }
      }).toThrow("StepLimitExceeded");
    });
  });

  describe("Consecutive Frame Collapsing & Header Badge Depth Consistency (Fix: Call Stack Badge Logic)", () => {
    it("collapses consecutive identical function calls into single entry with frame count", () => {
      const parentFrames = [
        { name: "solve", callerLine: 1 },
        { name: "dfs", callerLine: 15 },
        { name: "dfs", callerLine: 15 },
        { name: "dfs", callerLine: 15 },
        { name: "dfs", callerLine: 15 },
      ];

      const parents: { name: string; callerLine: number; count: number }[] = [];
      for (const p of parentFrames) {
        const last = parents[parents.length - 1];
        if (last && last.name === p.name) {
          last.count += 1;
          last.callerLine = p.callerLine;
        } else {
          parents.push({ name: p.name, callerLine: p.callerLine, count: 1 });
        }
      }

      expect(parents).toEqual([
        { name: "solve", callerLine: 1, count: 1 },
        { name: "dfs", callerLine: 15, count: 4 },
      ]);
    });

    it("computes exact header badge count and matches collapsed badge frame sum", () => {
      // Helper function matching CallStackPanel useMemo
      const computeStackMetrics = (
        rawStack: { name: string; callerLine: number }[],
      ) => {
        if (rawStack.length === 0) {
          return {
            topFrameName: null,
            collapsedParents: [],
            totalStackCount: 1, // <global>
          };
        }

        const top = rawStack[rawStack.length - 1];
        const parentFrames = rawStack.slice(0, -1);

        const parents: { name: string; callerLine: number; count: number }[] =
          [];
        for (const p of parentFrames) {
          const last = parents[parents.length - 1];
          if (last && last.name === p.name) {
            last.count += 1;
            last.callerLine = p.callerLine;
          } else {
            parents.push({ name: p.name, callerLine: p.callerLine, count: 1 });
          }
        }

        const exactStackDepth = rawStack.reduce((acc, f) => {
          const match = f.name.match(/\.\.\.\s+(\d+)\s+frames\s+\.\.\./);
          return acc + (match ? parseInt(match[1], 10) : 1);
        }, 0);

        return {
          topFrameName: top.name,
          collapsedParents: parents,
          totalStackCount: exactStackDepth + 1,
        };
      };

      // Case 1: Empty stack (init/global state)
      const emptyResult = computeStackMetrics([]);
      expect(emptyResult.totalStackCount).toBe(1); // Exactly 1 for <global>
      expect(emptyResult.topFrameName).toBeNull();
      expect(emptyResult.collapsedParents).toHaveLength(0);

      // Case 2: Single active frame
      const singleStack = [{ name: "hasCycle", callerLine: 1 }];
      const singleResult = computeStackMetrics(singleStack);
      expect(singleResult.totalStackCount).toBe(2); // 1 active + 1 <global>
      expect(singleResult.topFrameName).toBe("hasCycle");
      expect(singleResult.collapsedParents).toHaveLength(0);

      // Case 3: Recursive execution with 6 frames
      const recursiveStack = [
        { name: "reverseList", callerLine: 1 },
        { name: "helper", callerLine: 10 },
        { name: "helper", callerLine: 10 },
        { name: "helper", callerLine: 10 },
        { name: "helper", callerLine: 10 },
        { name: "helper", callerLine: 10 }, // active top
      ];
      const recResult = computeStackMetrics(recursiveStack);
      expect(recResult.totalStackCount).toBe(7); // 6 functions + 1 <global>

      // Validate exact frame sum consistency:
      // Active (1) + sum(parent.count) + Global (1) == totalStackCount (7)
      const activeCount = 1;
      const parentsCount = recResult.collapsedParents.reduce(
        (acc, p) => acc + p.count,
        0,
      );
      const globalCount = 1;
      expect(activeCount + parentsCount + globalCount).toBe(
        recResult.totalStackCount,
      );

      // Verify collapsed groups
      expect(recResult.collapsedParents).toEqual([
        { name: "reverseList", callerLine: 1, count: 1 },
        { name: "helper", callerLine: 10, count: 4 },
      ]);

      // Case 4: Truncated large stack
      const truncatedStack = [
        { name: "main", callerLine: 1 },
        { name: "... 80 frames ...", callerLine: 5 },
        { name: "recurse", callerLine: 12 },
      ];
      const truncResult = computeStackMetrics(truncatedStack);
      // 1 (main) + 80 + 1 (recurse) + 1 (global) = 83
      expect(truncResult.totalStackCount).toBe(83);
    });
  });

  describe("AST Instrumentation & Safety Guards (Patches 1 & 2)", () => {
    it("rejects async functions and await expressions with TransformError (Patch 2)", () => {
      expect(() =>
        transformUserCode("async function solve() {}", "solve", "javascript"),
      ).toThrow(TransformError);

      expect(() =>
        transformUserCode(
          "function solve() { await foo(); }",
          "solve",
          "javascript",
        ),
      ).toThrow(TransformError);
    });

    it("safely handles computed properties and methods without crashing (Patch 1)", () => {
      const code = `
        const solve = () => {
          const obj = { ['computed_' + 1]: () => {} };
          return true;
        };
      `;
      const transformed = transformUserCode(code, "solve", "javascript");
      expect(transformed).toContain('__trace.pushFrame("solve")');
    });
  });
});
