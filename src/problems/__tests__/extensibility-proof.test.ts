import { describe, it, expect } from "bun:test";
import { reverseLinkedList } from "../reverse-linked-list";
import { executeSandbox } from "@/lib/worker/executor.worker";
import { getProblemById } from "../registry";

describe("Extensibility Proof: Reverse Linked List #206 (CFG-03, D-17)", () => {
  it("registers purely via ProblemDef configuration with zero engine modifications", () => {
    expect(reverseLinkedList).toBeDefined();
    expect(reverseLinkedList.id).toBe("reverse-linked-list");
    expect(reverseLinkedList.visualizerType).toBe("mutation");
    expect(reverseLinkedList.category).toBe("Mutation/Reordering");

    const registered = getProblemById("reverse-linked-list");
    expect(registered).toBe(reverseLinkedList);
  });

  it("executes iterative reverse list algorithm in worker sandbox and passes validation", async () => {
    const userCode = `
function reverseList(head: ListNode | null): ListNode | null {
    let prev: ListNode | null = null;
    let curr = head;
    while (curr !== null) {
        let nextTemp = curr.next;
        curr.next = prev;
        prev = curr;
        curr = nextTemp;
    }
    return prev;
}
    `.trim();

    const response = await executeSandbox({
      type: "EXECUTE",
      code: userCode,
      problemDef: reverseLinkedList,
      activeTestCase: reverseLinkedList.testCases[0],
      allTestCases: reverseLinkedList.testCases,
    });

    expect(response.error).toBeNull();
    expect(response.validation?.passed).toBe(true);
    expect(response.frames.length).toBeGreaterThan(0);

    // Verify all 4 test cases pass in batch validation
    expect(response.batchValidation?.passedCount).toBe(
      reverseLinkedList.testCases.length,
    );
    expect(response.batchValidation?.totalCount).toBe(
      reverseLinkedList.testCases.length,
    );

    // Verify pointer updates exist in frames
    const pointerFrames = response.frames.filter(
      (f) => f.pointers && (f.pointers["curr"] || f.pointers["prev"]),
    );
    expect(pointerFrames.length).toBeGreaterThan(0);
  });
});
