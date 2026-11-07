import { describe, it, expect } from "bun:test";
import { executeSandbox } from "../executor.worker";
import { linkedListCycle } from "@/problems/linked-list-cycle";

describe("Web Worker Sandbox Executor", () => {
  it("executes a correct LinkedList Cycle algorithm and produces trace frames", async () => {
    const code = `
      function hasCycle(head) {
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

    const activeCase = linkedListCycle.testCases[0]; // has cycle
    const response = await executeSandbox({
      type: "EXECUTE",
      code,
      problemDef: linkedListCycle,
      activeTestCase: activeCase,
      allTestCases: linkedListCycle.testCases,
    });

    expect(response.type).toBe("EXECUTION_RESULT");
    expect(response.error).toBeNull();
    expect(response.output).toBe(true);
    expect(response.validation?.passed).toBe(true);
    expect(response.frames.length).toBeGreaterThan(0);

    // Verify frames contain node snapshots and pointer badges
    const initialFrame = response.frames[0];
    expect(initialFrame.event).toBe("init");
    expect(initialFrame.pointers["head"]).toBe("node_0");
    expect(Object.keys(initialFrame.nodes).length).toBe(4); // [3, 2, 0, -4]

    // Verify batch validation passed all cycle testcases
    expect(response.batchValidation?.passedCount).toBe(
      linkedListCycle.testCases.length,
    );
    expect(response.batchValidation?.totalCount).toBe(
      linkedListCycle.testCases.length,
    );
  });

  it("translates null pointer dereference into friendly NullPointerError with line number", async () => {
    const brokenCode = `
      function hasCycle(head) {
        let slow = head;
        // Deliberately access deep next without null check
        return slow.next.next.next.next.next.next.val;
      }
    `;

    const singleNodeCase = linkedListCycle.testCases[2]; // Single node pointing to null
    const response = await executeSandbox({
      type: "EXECUTE",
      code: brokenCode,
      problemDef: linkedListCycle,
      activeTestCase: singleNodeCase,
    });

    expect(response.type).toBe("EXECUTION_RESULT");
    expect(response.error).not.toBeNull();
    expect(response.error?.type).toBe("NullPointerError");
    expect(response.error?.message).toContain("NullPointerError");
    expect(response.error?.hint).toContain("pointer !== null");
  });

  it("handles empty input linked list gracefully", async () => {
    const code = `
      function hasCycle(head) {
        if (!head) return false;
        return true;
      }
    `;

    const emptyCase = linkedListCycle.testCases[3]; // Empty list
    const response = await executeSandbox({
      type: "EXECUTE",
      code,
      problemDef: linkedListCycle,
      activeTestCase: emptyCase,
    });

    expect(response.output).toBe(false);
    expect(response.validation?.passed).toBe(true);
    expect(response.error).toBeNull();
  });

  it("sanitizes function and symbol references from execution payloads to avoid DataCloneError", async () => {
    const codeWithFunctions = `
      function hasCycle(head) {
        let helper = function myHelper(x) { return x; };
        let arrow = (v) => v * 2;
        let sym = Symbol('trace');
        return false;
      }
    `;

    const activeCase = linkedListCycle.testCases[0];
    const response = await executeSandbox({
      type: "EXECUTE",
      code: codeWithFunctions,
      problemDef: linkedListCycle,
      activeTestCase: activeCase,
    });

    expect(response.type).toBe("EXECUTION_RESULT");
    expect(response.error).toBeNull();

    // Check that frames have function variables sanitized to serializable strings
    const frameWithVars = response.frames.find(
      (f) => f.variables && Object.keys(f.variables).length > 0,
    );
    if (frameWithVars) {
      for (const [, val] of Object.entries(frameWithVars.variables)) {
        expect(typeof val).not.toBe("function");
        expect(typeof val).not.toBe("symbol");
      }
    }

    // Verify structuredClone passes without throwing DataCloneError
    expect(() => structuredClone(response)).not.toThrow();
  });

  it("correctly executes cyclic linked list when param type is ListNode with pos in testcase input", async () => {
    const universalCycleDef = {
      id: "linked-list-cycle",
      title: "Linked List Cycle",
      category: "Fast & Slow Pointers",
      dataStructureCategory: "LinkedList",
      engineConfig: {
        fnName: "hasCycle",
        entryFunction: "hasCycle",
        executionMode: "function" as const,
        params: [
          { name: "head", type: "ListNode" as const, hiddenFromUserFn: false },
        ],
        returnContract: {
          type: "boolean" as const,
          comparator: "strict-boolean" as const,
          resultFormatter: "standard" as const,
        },
      },
      testCases: [
        {
          id: "tc-1",
          name: "Cycle with pos 1",
          input: { list: [3, 2, 0, -4], pos: 1 },
          expected: true,
        },
        {
          id: "tc-2",
          name: "No cycle pos -1",
          input: { list: [1], pos: -1 },
          expected: false,
        },
      ],
    };

    const code = `
      function hasCycle(head) {
        console.log("Input head:", head);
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

    // 1. Test RUN mode
    const runResponse = await executeSandbox({
      type: "RUN",
      code,
      problemDef: universalCycleDef as any,
      activeTestCase: universalCycleDef.testCases[0],
      allTestCases: universalCycleDef.testCases,
    });

    expect(runResponse.type).toBe("EXECUTION_RESULT");
    expect(runResponse.error).toBeNull();
    expect(runResponse.output).toBe(true);
    expect(runResponse.batchValidation?.passedCount).toBe(2);
    expect(runResponse.batchValidation?.totalCount).toBe(2);

    // Verify console.log does not throw and formats circular ListNode
    const tc1Result = runResponse.batchValidation?.results[0];
    expect(tc1Result?.stdout?.length).toBeGreaterThan(0);
    expect(tc1Result?.stdout?.[0]).toContain("ListNode");

    // 2. Test EXECUTE (debug/tracing) mode
    const execResponse = await executeSandbox({
      type: "EXECUTE",
      code,
      problemDef: universalCycleDef as any,
      activeTestCase: universalCycleDef.testCases[0],
      allTestCases: universalCycleDef.testCases,
    });

    expect(execResponse.type).toBe("EXECUTION_RESULT");
    expect(execResponse.error).toBeNull();
    expect(execResponse.output).toBe(true);
    expect(execResponse.validation?.passed).toBe(true);
    expect(execResponse.frames.length).toBeGreaterThan(0);
  });

  it("correctly executes and validates detectCycle (Cycle II) returning entry node", async () => {
    const cycleIIDef = {
      id: "linked-list-cycle-ii",
      title: "Linked List Cycle II",
      category: "Fast & Slow Pointers",
      dataStructureCategory: "LinkedList",
      engineConfig: {
        fnName: "detectCycle",
        entryFunction: "detectCycle",
        executionMode: "function" as const,
        params: [
          { name: "head", type: "ListNode" as const, hiddenFromUserFn: false },
        ],
        returnContract: {
          type: "ListNodeRef" as const,
          comparator: "node-reference-id" as const,
          resultFormatter: "leetcode-cycle-node" as const,
        },
      },
      testCases: [
        {
          id: "tc-1",
          name: "Cycle at index 1",
          input: { list: [3, 2, 0, -4], pos: 1 },
          expected: "tail connects to node index 1",
        },
        {
          id: "tc-2",
          name: "No cycle",
          input: { list: [1], pos: -1 },
          expected: "no cycle",
        },
      ],
    };

    const code = `
      function detectCycle(head) {
        if (!head || !head.next) return null;
        let slow = head;
        let fast = head;
        while (fast && fast.next) {
          slow = slow.next;
          fast = fast.next.next;
          if (slow === fast) {
            let entry = head;
            while (entry !== slow) {
              entry = entry.next;
              slow = slow.next;
            }
            return entry;
          }
        }
        return null;
      }
    `;

    // 1. RUN mode
    const runResponse = await executeSandbox({
      type: "RUN",
      code,
      problemDef: cycleIIDef as any,
      activeTestCase: cycleIIDef.testCases[0],
      allTestCases: cycleIIDef.testCases,
    });

    expect(runResponse.error).toBeNull();
    expect(runResponse.batchValidation?.passedCount).toBe(2);
    expect(runResponse.batchValidation?.totalCount).toBe(2);

    // 2. EXECUTE mode
    const execResponse = await executeSandbox({
      type: "EXECUTE",
      code,
      problemDef: cycleIIDef as any,
      activeTestCase: cycleIIDef.testCases[0],
      allTestCases: cycleIIDef.testCases,
    });

    expect(execResponse.error).toBeNull();
    expect(execResponse.validation?.passed).toBe(true);
    expect(execResponse.frames.length).toBeGreaterThan(0);
  });
});
