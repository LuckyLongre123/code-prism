import { describe, it, expect } from "bun:test";
import { executeSandbox } from "../executor.worker";
import catalogFallback from "@/problems/catalog-fallback.json";
import { linkedListCycle } from "@/problems/linked-list-cycle";
import { palindromeLinkedList } from "@/problems/palindrome-linked-list";
import { happyNumber } from "@/problems/happy-number";
import { formatInlineEvaluationDisplay } from "@/lib/tracker/execution-tracker";
import { transformUserCode } from "@/lib/instrumentation/babel-transformer";

const maxSubArrayJson = (catalogFallback as any[]).find(
  (p) => p.slug === "maximum-subarray",
);

describe("Surgical Execution Engine Fix: Line Mapping, VariableDeclaration Post-Assign & LinkedList Regression", () => {
  describe("1. Divide & Conquer maximum-subarray (TypeScript & JavaScript) Breakpoints", () => {
    it("records computed mid in frame.variables and frame.inlineEvaluation without leaking earlier IfStatement conditionResult", async () => {
      const code = [
        "function maxSubArray(nums: number[]): number {", // line 1
        "  function helper(low: number, high: number): number {", // line 2
        "    if (low === high) {", // line 3
        "      return nums[low];", // line 4
        "    }", // line 5
        "    let mid: number = Math.floor((low + high) / 2);", // line 6 <- BREAKPOINT
        "    let leftMax = helper(low, mid);", // line 7
        "    let rightMax = helper(mid + 1, high);", // line 8
        "    let bestLeft = -Infinity;", // line 9
        "    let sum = 0;", // line 10
        "    for (let i = mid; i >= low; i--) {", // line 11
        "      sum += nums[i];", // line 12
        "      bestLeft = Math.max(bestLeft, sum);", // line 13
        "    }", // line 14
        "    let bestRight = -Infinity;", // line 15
        "    sum = 0;", // line 16
        "    for (let i = mid + 1; i <= high; i++) {", // line 17
        "      sum += nums[i];", // line 18
        "      bestRight = Math.max(bestRight, sum);", // line 19
        "    }", // line 20
        "    return Math.max(leftMax, rightMax, bestLeft + bestRight);", // line 21
        "  }", // line 22
        "  return helper(0, nums.length - 1);", // line 23
        "}", // line 24
      ].join("\n");

      const midLine = 6;
      const activeCase = maxSubArrayJson.testCases[0]; // [-2, 1, -3, 4, -1, 2, 1, -5, 4] -> 6

      const response = await executeSandbox({
        type: "EXECUTE",
        code,
        problemJson: maxSubArrayJson,
        activeTestCase: activeCase,
        allTestCases: maxSubArrayJson.testCases,
        breakpoints: [midLine],
        language: "typescript",
      });

      expect(response.error).toBeNull();
      expect(response.output).toBe(6);
      expect(response.validation?.passed).toBe(true);

      const bpFrames = response.frames.filter((f) => f.line === midLine);
      expect(bpFrames.length).toBeGreaterThan(0);

      // Every breakpoint frame must be strictly on midLine (plus init/return)
      const nonEndpointFrames = response.frames.filter(
        (f) => f.event !== "init" && f.event !== "return",
      );
      expect(nonEndpointFrames.length).toBe(bpFrames.length);
      for (const f of nonEndpointFrames) {
        expect(f.line).toBe(midLine);
      }

      // First hit: low = 0, high = 8 => mid = 4
      const firstBp = bpFrames[0];
      expect(firstBp.line).toBe(midLine);
      expect(firstBp.variables.low).toBe(0);
      expect(firstBp.variables.high).toBe(8);
      expect(firstBp.variables.mid).toBe(4);
      expect(firstBp.inlineEvaluation).toBeDefined();
      expect(firstBp.inlineEvaluation?.conditionResult).toBeUndefined();
      expect(firstBp.inlineEvaluation?.variables.mid).toBe(4);
      expect(
        formatInlineEvaluationDisplay(firstBp.inlineEvaluation),
      ).toMatch(/^\[mid = 4/);

      // Second hit (left half): low = 0, high = 4 => mid = 2
      const secondBp = bpFrames[1];
      expect(secondBp.line).toBe(midLine);
      expect(secondBp.variables.low).toBe(0);
      expect(secondBp.variables.high).toBe(4);
      expect(secondBp.variables.mid).toBe(2);
      expect(secondBp.inlineEvaluation?.conditionResult).toBeUndefined();
      expect(secondBp.inlineEvaluation?.variables.mid).toBe(2);
      expect(
        formatInlineEvaluationDisplay(secondBp.inlineEvaluation),
      ).toMatch(/^\[mid = 2/);
    });

    it("works identically in JavaScript mode with let declarations and preserves exact 1-to-1 line numbers", async () => {
      const code = [
        "function maxSubArray(nums) {", // line 1
        "  function helper(low, high) {", // line 2
        "    if (low === high) return nums[low];", // line 3
        "    let mid = Math.floor((low + high) / 2);", // line 4 <- BREAKPOINT
        "    let leftMax = helper(low, mid);", // line 5
        "    let rightMax = helper(mid + 1, high);", // line 6
        "    let bestLeft = -Infinity, sum = 0;", // line 7
        "    for (let i = mid; i >= low; i--) {", // line 8
        "      sum += nums[i];", // line 9
        "      bestLeft = Math.max(bestLeft, sum);", // line 10
        "    }", // line 11
        "    let bestRight = -Infinity;", // line 12
        "    sum = 0;", // line 13
        "    for (let i = mid + 1; i <= high; i++) {", // line 14
        "      sum += nums[i];", // line 15
        "      bestRight = Math.max(bestRight, sum);", // line 16
        "    }", // line 17
        "    return Math.max(leftMax, rightMax, bestLeft + bestRight);", // line 18
        "  }", // line 19
        "  return helper(0, nums.length - 1);", // line 20
        "}", // line 21
      ].join("\n");

      const response = await executeSandbox({
        type: "EXECUTE",
        code,
        problemJson: maxSubArrayJson,
        activeTestCase: maxSubArrayJson.testCases[0],
        breakpoints: [4],
        language: "javascript",
      });

      expect(response.error).toBeNull();
      expect(response.output).toBe(6);

      const bpFrames = response.frames.filter((f) => f.line === 4);
      expect(bpFrames.length).toBeGreaterThan(0);
      expect(bpFrames[0].variables.mid).toBe(4);
      expect(bpFrames[0].inlineEvaluation?.conditionResult).toBeUndefined();
      expect(bpFrames[0].inlineEvaluation?.variables.mid).toBe(4);
      expect(
        formatInlineEvaluationDisplay(bpFrames[0].inlineEvaluation),
      ).toMatch(/^\[mid = 4/);
    });
  });

  describe("2. No Stale pendingInlineEvaluation Leakage & TypeScript AST Mapping", () => {
    it("never leaks [False : ...] from a non-breakpoint IfStatement onto an uninitialized let mid; or subsequent breakpoint", async () => {
      const code = [
        "function maxSubArray(nums: number[]): number {", // line 1
        "  function helper(low: number, high: number): number {", // line 2
        "    if (low === high) {", // line 3 -> evaluates false, NOT a breakpoint
        "      return nums[low];", // line 4
        "    }", // line 5
        "    let mid;", // line 6 <- BREAKPOINT (uninitialized declaration)
        "    mid = Math.floor((low + high) / 2);", // line 7
        "    return nums[mid];", // line 8
        "  }", // line 9
        "  return helper(0, nums.length - 1);", // line 10
        "}", // line 11
      ].join("\n");

      const response = await executeSandbox({
        type: "EXECUTE",
        code,
        problemJson: maxSubArrayJson,
        activeTestCase: maxSubArrayJson.testCases[0],
        breakpoints: [6],
        language: "typescript",
      });

      expect(response.error).toBeNull();
      const bpFrame = response.frames.find((f) => f.line === 6);
      expect(bpFrame).toBeDefined();
      expect(bpFrame?.inlineEvaluation?.conditionResult).toBeUndefined();
      expect(
        formatInlineEvaluationDisplay(bpFrame?.inlineEvaluation),
      ).not.toContain("False");
    });

    it("unwraps TypeScript assertions (as, !) and skips hoisted helper declarations for Function entry line", () => {
      const code = [
        "function maxSubArray(nums: number[]): number {", // line 1
        "  function helper(low: number, high: number): number {", // line 2 (hoisted!)
        "    const val = (nums[low] as number)!;", // line 3
        "    return val;", // line 4
        "  }", // line 5
        "  return helper(0, nums.length - 1);", // line 6
        "}", // line 7
      ].join("\n");

      const transformed = transformUserCode(
        code,
        "maxSubArray",
        "typescript",
        [3],
      );
      // maxSubArray entry should trace line 6 (return helper...), NOT line 2 (hoisted function helper)
      expect(transformed).not.toContain("__trace.line(2)");
      expect(transformed).toContain("__trace.line(6)");
      // TS assertions unwrapped so nums[low] and low are retained as watch targets
      expect(transformed).toContain('"nums[low]"');
      expect(transformed).toContain('"low"');
    });
  });

  describe("3. Multi-Declarator Coalescing & ImplicitGraph Scope Isolation", () => {
    it("coalesces multiple declarations on one line into a single clean breakpoint frame", async () => {
      const code = [
        "function maxSubArray(nums: number[]): number {", // line 1
        "  let a = 1, b = 2, c = nums[0];", // line 2 <- BREAKPOINT
        "  return a + b + c;", // line 3
        "}", // line 4
      ].join("\n");

      const response = await executeSandbox({
        type: "EXECUTE",
        code,
        problemJson: maxSubArrayJson,
        activeTestCase: maxSubArrayJson.testCases[0],
        breakpoints: [2],
        language: "typescript",
      });

      expect(response.error).toBeNull();
      const line2Frames = response.frames.filter((f) => f.line === 2);
      expect(line2Frames.length).toBe(1);
      expect(line2Frames[0].variables.a).toBe(1);
      expect(line2Frames[0].variables.b).toBe(2);
      expect(line2Frames[0].variables.c).toBe(-2);
      expect(line2Frames[0].inlineEvaluation?.conditionResult).toBeUndefined();
      expect(line2Frames[0].inlineEvaluation?.variables.a).toBe(1);
      expect(line2Frames[0].inlineEvaluation?.variables.b).toBe(2);
      expect(line2Frames[0].inlineEvaluation?.variables.c).toBe(-2);
    });

    it("preserves Happy Number implicit-graph helper variable isolation (num, sum, d excluded)", async () => {
      const code = `
        function isHappy(n) {
          function getNext(num) {
            let sum = 0;
            while (num > 0) {
              let d = num % 10;
              sum += d * d;
              num = Math.floor(num / 10);
            }
            return sum;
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

      expect(response.error).toBeNull();
      expect(response.validation?.passed).toBe(true);
      for (const f of response.frames) {
        expect(f.variables.num).toBeUndefined();
        expect(f.variables.sum).toBeUndefined();
        expect(f.variables.d).toBeUndefined();
      }
    });
  });

  describe("4. LinkedList Regression Guard (Proxy Traps, Pointers, Mutations & Playback)", () => {
    it("executes linked-list-cycle cleanly in auto-trace and breakpoint modes", async () => {
      const code = [
        "function hasCycle(head: ListNode | null): boolean {", // line 1
        "  let slow = head;", // line 2
        "  let fast = head;", // line 3
        "  while (fast !== null && fast.next !== null) {", // line 4
        "    slow = slow!.next;", // line 5
        "    fast = fast.next.next;", // line 6
        "    if (slow === fast) return true;", // line 7
        "  }", // line 8
        "  return false;", // line 9
        "}", // line 10
      ].join("\n");

      // Auto-trace
      const autoRes = await executeSandbox({
        type: "EXECUTE",
        code,
        problemDef: linkedListCycle,
        activeTestCase: linkedListCycle.testCases[0],
        allTestCases: linkedListCycle.testCases,
        language: "typescript",
      });

      expect(autoRes.error).toBeNull();
      expect(autoRes.output).toBe(true);
      expect(autoRes.validation?.passed).toBe(true);
      expect(autoRes.frames.some((f) => f.pointers.slow && f.pointers.fast)).toBe(
        true,
      );
      expect(Object.keys(autoRes.frames[0].nodes).length).toBe(4);

      // Breakpoint on line 5 (slow = slow!.next)
      const bpRes = await executeSandbox({
        type: "EXECUTE",
        code,
        problemDef: linkedListCycle,
        activeTestCase: linkedListCycle.testCases[0],
        breakpoints: [5],
        language: "typescript",
      });

      expect(bpRes.error).toBeNull();
      expect(bpRes.output).toBe(true);
      const bpFrames = bpRes.frames.filter((f) => f.line === 5);
      expect(bpFrames.length).toBeGreaterThan(0);
      expect(bpFrames[0].pointers.slow).toBeDefined();
      expect(bpFrames[0].inlineEvaluation?.conditionResult).toBeUndefined();
    });

    it("executes palindrome-linked-list with reverseList helper, pointer tracking, and node mutations", async () => {
      const code = [
        "function isPalindrome(head: ListNode | null): boolean {", // line 1
        "  function reverseList(node: ListNode | null): ListNode | null {", // line 2
        "    let prev: ListNode | null = null;", // line 3
        "    let curr = node;", // line 4
        "    while (curr !== null) {", // line 5
        "      let nextTemp = curr.next;", // line 6
        "      curr.next = prev;", // line 7
        "      prev = curr;", // line 8
        "      curr = nextTemp;", // line 9
        "    }", // line 10
        "    return prev;", // line 11
        "  }", // line 12
        "  let slow = head;", // line 13
        "  let fast = head;", // line 14
        "  while (fast !== null && fast.next !== null) {", // line 15
        "    slow = slow!.next;", // line 16
        "    fast = fast.next.next;", // line 17
        "  }", // line 18
        "  let second = reverseList(slow);", // line 19
        "  let first = head;", // line 20
        "  while (second !== null) {", // line 21
        "    if (first!.val !== second.val) return false;", // line 22
        "    first = first!.next;", // line 23
        "    second = second.next;", // line 24
        "  }", // line 25
        "  return true;", // line 26
        "}", // line 27
      ].join("\n");

      const autoRes = await executeSandbox({
        type: "EXECUTE",
        code,
        problemDef: palindromeLinkedList,
        activeTestCase: palindromeLinkedList.testCases[0], // [1,2,2,1]
        allTestCases: palindromeLinkedList.testCases,
        language: "typescript",
      });

      expect(autoRes.error).toBeNull();
      expect(autoRes.output).toBe(true);
      expect(autoRes.validation?.passed).toBe(true);
      expect(autoRes.batchValidation?.passedCount).toBe(
        palindromeLinkedList.testCases.length,
      );

      // Verify Proxy mutations and pointer badges are intact
      const mutationFrames = autoRes.frames.filter(
        (f) => f.event === "mutation",
      );
      expect(mutationFrames.length).toBeGreaterThan(0);
      expect(
        autoRes.frames.some((f) => f.pointers.prev !== undefined && f.pointers.curr !== undefined),
      ).toBe(true);
      expect(
        autoRes.frames.some((f) => f.pointers.slow !== undefined && f.pointers.fast !== undefined),
      ).toBe(true);

      // Verify breakpoint inside reverseList helper on line 6 (let nextTemp = curr.next;)
      const bpRes = await executeSandbox({
        type: "EXECUTE",
        code,
        problemDef: palindromeLinkedList,
        activeTestCase: palindromeLinkedList.testCases[0],
        breakpoints: [6],
        language: "typescript",
      });

      expect(bpRes.error).toBeNull();
      expect(bpRes.output).toBe(true);
      const bpFrames = bpRes.frames.filter((f) => f.line === 6);
      expect(bpFrames.length).toBeGreaterThan(0);
      expect(bpFrames[0].pointers.nextTemp).toBeDefined();
      expect(bpFrames[0].inlineEvaluation?.conditionResult).toBeUndefined();
    });
  });
});
