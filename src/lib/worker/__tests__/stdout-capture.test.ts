import { describe, it, expect } from "bun:test";
import { executeSandbox } from "../executor.worker";
import { getProblemById } from "@/problems/registry";

describe("Worker Stdout Capture & Cycle-Safe Serialization", () => {
  it("captures user console.log statements into stdout array", async () => {
    const problem = getProblemById("linked-list-cycle")!;
    const code = `
      function hasCycle(head) {
        console.log("Starting cycle check for head with value:", head.val);
        console.log("Checking next node:", head.next ? head.next.val : null);
        return false;
      }
    `;

    const response = await executeSandbox({
      type: "EXECUTE",
      code,
      problemId: "linked-list-cycle",
      problemDef: problem,
      activeTestCase: problem.testCases[0],
    });

    expect(response.stdout).toBeDefined();
    expect(response.stdout!.length).toBeGreaterThanOrEqual(2);
    expect(response.stdout![0]).toContain(
      "Starting cycle check for head with value:",
    );
    expect(response.stdout![1]).toContain("Checking next node:");
  });

  it("safely serializes ListNode without circular JSON errors when cycle exists", async () => {
    const problem = getProblemById("linked-list-cycle")!;
    const code = `
      function hasCycle(head) {
        console.log("Logged ListNode instance:", head);
        return false;
      }
    `;

    const response = await executeSandbox({
      type: "EXECUTE",
      code,
      problemId: "linked-list-cycle",
      problemDef: problem,
      activeTestCase: problem.testCases[0], // this testcase has a cycle pos=1!
    });

    expect(response.error).toBeNull();
    expect(response.stdout).toBeDefined();
    expect(response.stdout![0]).toContain("ListNode { val:");
  });

  it("caps stdout volume at 100 lines with truncation warning note", async () => {
    const problem = getProblemById("linked-list-cycle")!;
    const code = `
      function hasCycle(head) {
        for (let i = 0; i < 150; i++) {
          console.log("Log line number " + i);
        }
        return false;
      }
    `;

    const response = await executeSandbox({
      type: "EXECUTE",
      code,
      problemId: "linked-list-cycle",
      problemDef: problem,
      activeTestCase: problem.testCases[0],
    });

    expect(response.stdout).toBeDefined();
    expect(response.stdout!.length).toBe(101); // 100 lines + 1 warning note
    expect(response.stdout![100]).toContain(
      "[... stdout truncated: 100 lines limit reached]",
    );
  });

  it("attaches step-level stdout to corresponding execution frames", async () => {
    const problem = getProblemById("linked-list-cycle")!;
    const code = `
      function hasCycle(head) {
        let curr = head;
        console.log("Step 1 log: curr is at head");
        curr = curr.next;
        console.log("Step 2 log: curr advanced");
        return false;
      }
    `;

    const response = await executeSandbox({
      type: "EXECUTE",
      code,
      problemId: "linked-list-cycle",
      problemDef: problem,
      activeTestCase: problem.testCases[0],
    });

    expect(response.frames.length).toBeGreaterThan(0);
    const framesWithStdout = response.frames.filter(
      (f) => f.stdout && f.stdout.length > 0,
    );
    expect(framesWithStdout.length).toBeGreaterThan(0);
  });
});
