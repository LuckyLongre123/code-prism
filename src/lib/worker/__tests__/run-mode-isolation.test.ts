import { describe, it, expect } from "bun:test";
import { executeSandbox, ExecuteRequest } from "../executor.worker";
import { getProblemById } from "@/problems/registry";

describe("Run Mode Engine Isolation & Zero UI State Bleeding", () => {
  it("Run mode produces zero trace frames and zero framesMap entries", async () => {
    const problem = getProblemById("linked-list-cycle")!;
    const code = `
      function hasCycle(head: ListNode | null): boolean {
        if (!head || !head.next) return false;
        let slow = head;
        let fast = head.next;
        while (slow !== fast) {
          if (!fast || !fast.next) return false;
          slow = slow.next;
          fast = fast.next.next;
        }
        return true;
      }
    `;

    const request: ExecuteRequest = {
      type: "EXECUTE",
      code,
      problemId: problem.id,
      problemDef: problem,
      activeTestCase: problem.testCases[0],
      allTestCases: problem.testCases,
      mode: "run",
    };

    const response = await executeSandbox(request);
    expect(response.error).toBeNull();
    expect(response.frames).toEqual([]);
    expect(response.framesMap).toEqual({});
    expect(response.validation?.passed).toBe(true);
    expect(response.batchValidation?.passedCount).toBe(
      problem.testCases.length,
    );
  });

  it("evaluates Problem 44 (Palindrome LinkedList) cleanly in Run mode", async () => {
    const problem = getProblemById("palindrome-linked-list")!;
    const correctCode = `
      function isPalindrome(head: ListNode | null): boolean {
        const vals: number[] = [];
        let curr = head;
        while (curr) {
          vals.push(curr.val);
          curr = curr.next;
        }
        let l = 0, r = vals.length - 1;
        while (l < r) {
          if (vals[l] !== vals[r]) return false;
          l++;
          r--;
        }
        return true;
      }
    `;

    const request: ExecuteRequest = {
      type: "EXECUTE",
      code: correctCode,
      problemId: problem.id,
      problemDef: problem,
      activeTestCase: problem.testCases[0],
      allTestCases: problem.testCases,
      mode: "run",
    };

    const response = await executeSandbox(request);
    expect(response.error).toBeNull();
    expect(response.frames).toEqual([]);
    expect(response.framesMap).toEqual({});
    expect(response.validation?.passed).toBe(true);
    expect(response.batchValidation?.passedCount).toBe(
      problem.testCases.length,
    );
  });

  it("evaluates Problem 61 (Maximum Subarray Sum with One Deletion) without crashing on array inputs", async () => {
    const problem = getProblemById("maximum-subarray-sum-with-one-deletion");
    expect(problem).toBeDefined();
    if (!problem) return;

    const solutionCode = `
      function maximumSubarraySumWithOneDeletion(arr: number[]): number {
        let n = arr.length;
        if (n === 1) return arr[0];
        let noDel = arr[0];
        let oneDel = -Infinity;
        let maxVal = arr[0];

        for (let i = 1; i < n; i++) {
          oneDel = Math.max(oneDel + arr[i], noDel);
          noDel = Math.max(noDel + arr[i], arr[i]);
          maxVal = Math.max(maxVal, noDel, oneDel);
        }
        return maxVal;
      }
    `;

    const request: ExecuteRequest = {
      type: "EXECUTE",
      code: solutionCode,
      problemId: problem.id,
      problemDef: problem,
      activeTestCase: problem.testCases[0],
      allTestCases: problem.testCases,
      mode: "run",
    };

    const response = await executeSandbox(request);
    expect(response.error).toBeNull();
    expect(response.frames).toEqual([]);
    expect(response.batchValidation?.totalCount).toBe(problem.testCases.length);
    expect(response.batchValidation?.results[0].passed).toBe(true);
    expect(response.batchValidation?.results[0].actual).toBe(15);
    expect(response.batchValidation?.results[1].passed).toBe(true);
    expect(response.batchValidation?.results[1].actual).toBe(42);
  });

  it("captures user stdout during Run mode without creating frames", async () => {
    const problem = getProblemById("middle-of-linked-list")!;
    const codeWithLog = `
      function middleNode(head: ListNode | null): ListNode | null {
        console.log("Analyzing linked list middle...");
        console.log("Head value:", head?.val);
        let slow = head;
        let fast = head;
        while (fast && fast.next) {
          slow = slow.next;
          fast = fast.next.next;
        }
        return slow;
      }
    `;

    const request: ExecuteRequest = {
      type: "EXECUTE",
      code: codeWithLog,
      problemId: problem.id,
      problemDef: problem,
      activeTestCase: problem.testCases[0],
      allTestCases: [problem.testCases[0]],
      mode: "run",
    };

    const response = await executeSandbox(request);
    expect(response.error).toBeNull();
    expect(response.frames).toEqual([]);
    expect(response.stdout).toBeDefined();
    expect(response.stdout!.length).toBeGreaterThan(0);
    expect(response.stdout![0]).toContain("Analyzing linked list middle...");
  });

  it("handles in-place void-mutating algorithms (e.g. Reorder List) in Run mode", async () => {
    const problem = getProblemById("reorder-list")!;
    const solution = `
      function reorderList(head: ListNode | null): void {
        if (!head || !head.next) return;
        const nodes: ListNode[] = [];
        let curr: ListNode | null = head;
        while (curr) {
          nodes.push(curr);
          curr = curr.next;
        }
        let i = 0, j = nodes.length - 1;
        while (i < j) {
          nodes[i].next = nodes[j];
          i++;
          if (i === j) break;
          nodes[j].next = nodes[i];
          j--;
        }
        nodes[i].next = null;
      }
    `;

    const request: ExecuteRequest = {
      type: "EXECUTE",
      code: solution,
      problemId: problem.id,
      problemDef: problem,
      activeTestCase: problem.testCases[0],
      allTestCases: problem.testCases,
      mode: "run",
    };

    const response = await executeSandbox(request);
    expect(response.error).toBeNull();
    expect(response.frames).toEqual([]);
    expect(response.validation?.passed).toBe(true);
  });
});
