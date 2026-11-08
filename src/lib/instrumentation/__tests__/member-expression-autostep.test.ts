import { describe, expect, it } from "bun:test";
import { transformUserCode } from "../babel-transformer";
import {
  ExecutionTracker,
  formatInlineEvaluationDisplay,
} from "@/lib/tracker/execution-tracker";

describe("CRITICAL DEBUGGER ENHANCEMENTS: MemberExpressions, Truncation & Dual-Mode Auto-Stepping", () => {
  describe("1. Capture Array / Member Expressions (nums[i], arr[left])", () => {
    it("captures computed member expressions in loop conditions and variable assignments", () => {
      const code = `
        function maxSubArray(nums) {
          let maxSum = nums[0];
          let currSum = nums[0];
          for (let i = 1; i < nums.length; i++) {
            currSum = Math.max(nums[i], currSum + nums[i]);
            maxSum = Math.max(maxSum, currSum);
          }
          return maxSum;
        }
      `;

      // Transform in Auto-Step mode (empty breakpoints)
      const transformed = transformUserCode(
        code,
        "maxSubArray",
        "javascript",
        [],
      );
      expect(transformed).toContain("nums[i]");
      expect(transformed).toContain("nums[0]");

      const tracker = new ExecutionTracker([]);
      const runner = new Function(
        "__inputs",
        "__trace",
        `return ${transformed}(__inputs, __trace);`,
      );
      const output = runner([[-2, 1, -3, 4, -1, 2, 1, -5, 4]], tracker);

      expect(output).toBe(6);

      const frames = tracker.getFrames();
      expect(frames.length).toBeGreaterThan(5);

      // Verify at least one frame captured nums[i] in inlineEvaluation
      const memberEvalFrames = frames.filter(
        (f) => f.inlineEvaluation && "nums[i]" in f.inlineEvaluation.variables,
      );
      expect(memberEvalFrames.length).toBeGreaterThan(0);

      const firstMemberFrame = memberEvalFrames[0];
      expect(firstMemberFrame.inlineEvaluation?.variables["nums[i]"]).toBe(1);
    });

    it("captures arr[left] and arr[right] in two-pointer palindrome comparison", () => {
      const code = `function isPalindrome(s) {
  let left = 0;
  let right = s.length - 1;
  while (left < right) {
    if (s[left] !== s[right]) {
      return false;
    }
    left++;
    right--;
  }
  return true;
}`;

      const transformed = transformUserCode(
        code,
        "isPalindrome",
        "javascript",
        [5],
      );
      const tracker = new ExecutionTracker([5]); // Breakpoint on line 5 (if check)

      const runner = new Function(
        "__inputs",
        "__trace",
        `return ${transformed}(__inputs, __trace);`,
      );
      const output = runner(["racecar"], tracker);

      expect(output).toBe(true);

      const frames = tracker.getFrames();
      // Should hit the breakpoint frame at line 5 with s[left] and s[right]
      const bpFrames = frames.filter((f) => f.line === 5);
      expect(bpFrames.length).toBeGreaterThan(0);

      const firstBp = bpFrames[0];
      expect(firstBp.inlineEvaluation).toBeDefined();
      expect(firstBp.inlineEvaluation?.variables["s[left]"]).toBe('"r"');
      expect(firstBp.inlineEvaluation?.variables["s[right]"]).toBe('"r"');
    });
  });

  describe("2. Truncate Inline Evaluation Display (UI & Engine)", () => {
    it("truncates formattedText in tracker when variables exceed 3", () => {
      const tracker = new ExecutionTracker();
      (tracker as any).pendingInlineEvaluation = {
        isCondition: false,
        line: 10,
        getters: [
          ["a", () => 1],
          ["b", () => 2],
          ["c", () => 3],
          ["d", () => 4],
          ["e", () => 5],
        ],
      };

      const resolved = (tracker as any).resolveInlineEvaluation(10, false);
      expect(resolved).toBeDefined();
      expect(resolved.formattedText).toBe("[a = 1, b = 2, c = 3, ...]");
      expect(Object.keys(resolved.variables).length).toBe(5);
    });

    it("truncates condition formattedText with prefix when variables exceed 3", () => {
      const tracker = new ExecutionTracker();
      (tracker as any).pendingInlineEvaluation = {
        isCondition: true,
        conditionResult: true,
        line: 12,
        getters: [
          ["x", () => 10],
          ["y", () => 20],
          ["z", () => 30],
          ["w", () => 40],
        ],
      };

      const resolved = (tracker as any).resolveInlineEvaluation(12, false);
      expect(resolved).toBeDefined();
      expect(resolved.formattedText).toBe(
        "[True : x = 10, y = 20, z = 30, ...]",
      );
    });

    it("formatInlineEvaluationDisplay helper formats UI pill with truncation", () => {
      const inlineEval = {
        variables: {
          rightSum: 11,
          totalSum: 28,
          leftSum: 11,
          extra: 42,
        },
        formattedText:
          "[rightSum = 11, totalSum = 28, leftSum = 11, extra = 42]",
      };

      const display = formatInlineEvaluationDisplay(inlineEval);
      expect(display).toBe("[rightSum = 11, totalSum = 28, leftSum = 11, ...]");
    });

    it("formatInlineEvaluationDisplay helper leaves <= 3 variables untruncated", () => {
      const inlineEval = {
        variables: {
          left: 0,
          right: 5,
        },
        formattedText: "[left = 0, right = 5]",
      };

      const display = formatInlineEvaluationDisplay(inlineEval);
      expect(display).toBe("[left = 0, right = 5]");
    });
  });

  describe("3. Smart Auto-Stepping & Dual Mode Tracking", () => {
    it("Mode A (Breakpoints Exist): yields frames strictly for breakpoint lines plus init/return/error", () => {
      const code = `function compute(n) {
  let a = 1;
  let b = 2;
  let c = a + b;
  let d = c * 2;
  return d;
}`;

      // Set breakpoint strictly on line 4: let c = a + b;
      const breakpoints = [4];
      const transformed = transformUserCode(
        code,
        "compute",
        "javascript",
        breakpoints,
      );
      const tracker = new ExecutionTracker(breakpoints);

      const runner = new Function(
        "__inputs",
        "__trace",
        `return ${transformed}(__inputs, __trace);`,
      );
      runner([5], tracker);

      const frames = tracker.getFrames();
      // Lines must NOT include line 2 (let a) or line 5 (let d)
      const emittedLines = frames.map((f) => f.line);
      expect(emittedLines).toContain(4); // Breakpoint line
      expect(emittedLines).not.toContain(2);
      expect(emittedLines).not.toContain(5);
    });

    it("Mode B (Zero Breakpoints - Auto-Step): yields frames for EVERY significant statement in main function", () => {
      const code = `function compute(n) {
  let a = 1;
  let b = 2;
  let c = a + b;
  let d = c * 2;
  return d;
}`;

      // Zero breakpoints
      const breakpoints: number[] = [];
      const transformed = transformUserCode(
        code,
        "compute",
        "javascript",
        breakpoints,
      );
      const tracker = new ExecutionTracker(breakpoints);

      const runner = new Function(
        "__inputs",
        "__trace",
        `return ${transformed}(__inputs, __trace);`,
      );
      runner([5], tracker);

      const frames = tracker.getFrames();
      const emittedLines = frames.map((f) => f.line);

      // In Auto-Step mode, every statement must yield a frame:
      // Line 2 (let a), Line 3 (let b), Line 4 (let c), Line 5 (let d), Line 6 (return d)
      expect(emittedLines).toContain(2);
      expect(emittedLines).toContain(3);
      expect(emittedLines).toContain(4);
      expect(emittedLines).toContain(5);
      expect(emittedLines).toContain(6);
    });

    it("Function Call Step-Over in Auto-Step Mode: executes secondary helper functions natively without inner frames", () => {
      const code = `
        function helper(val) {
          let doubled = val * 2;
          let added = doubled + 10;
          return added;
        }

        function mainSolve(arr) {
          let sum = 0;
          for (let i = 0; i < arr.length; i++) {
            let res = helper(arr[i]);
            sum += res;
          }
          return sum;
        }
      `;

      // In Auto-Step mode (zero breakpoints)
      const breakpoints: number[] = [];
      const transformed = transformUserCode(
        code,
        "mainSolve",
        "javascript",
        breakpoints,
      );

      // Verify that helper was NOT instrumented with trace calls
      expect(transformed).not.toContain('pushFrame("helper")');
      expect(transformed).not.toContain('pushScope("helper")');

      // Verify mainSolve WAS instrumented
      expect(transformed).toContain('pushFrame("mainSolve")');

      const tracker = new ExecutionTracker(breakpoints);
      const runner = new Function(
        "__inputs",
        "__trace",
        `return ${transformed}(__inputs, __trace);`,
      );
      const result = runner([[1, 2]], tracker);

      // helper(1) = 12, helper(2) = 14 => sum = 26
      expect(result).toBe(26);

      const frames = tracker.getFrames();
      // No frame should have line numbers corresponding to the body of helper (e.g. lines 2, 3, 4)
      const helperBodyLines = [2, 3, 4];
      const helperFrames = frames.filter((f) =>
        helperBodyLines.includes(f.line),
      );
      expect(helperFrames.length).toBe(0);

      // All frames should be from mainSolve
      expect(frames.length).toBeGreaterThan(0);
      for (const f of frames) {
        if (f.event !== "init") {
          expect(f.line).toBeGreaterThanOrEqual(8);
        }
      }
    });
  });
});
