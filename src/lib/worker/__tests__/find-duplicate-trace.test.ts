import { describe, it, expect } from "bun:test";
import { executeSandbox } from "../executor.worker";
import { findTheDuplicateNumber } from "@/problems/find-the-duplicate-number";

describe("Find the Duplicate Number Execution Trace & Floyd Cycle (EXEC-07, D-02)", () => {
  it("executes standard Floyd cycle detection code on find-the-duplicate-number", async () => {
    const userCode = `
function findDuplicate(nums: number[]): number {
    let slow = nums[0];
    let fast = nums[nums[0]];
    while (slow !== fast) {
        slow = nums[slow];
        fast = nums[nums[fast]];
    }
    slow = 0;
    while (slow !== fast) {
        slow = nums[slow];
        fast = nums[fast];
    }
    return slow;
}
    `.trim();

    const response = await executeSandbox({
      type: "EXECUTE",
      code: userCode,
      problemDef: findTheDuplicateNumber,
      activeTestCase: findTheDuplicateNumber.testCases[0],
      allTestCases: findTheDuplicateNumber.testCases,
    });

    expect(response.error).toBeNull();
    expect(response.output).toBe(2);
    expect(response.validation?.passed).toBe(true);

    // Initial frame has index nodes 0..4 pre-populated
    const initialFrame = response.frames[0];
    expect(initialFrame).toBeDefined();
    expect(initialFrame.nodes["node_0"]).toBeDefined();
    expect(initialFrame.nodes["node_1"]).toBeDefined();
    expect(initialFrame.nodes["node_2"]).toBeDefined();
    expect(initialFrame.nodes["node_3"]).toBeDefined();
    expect(initialFrame.nodes["node_4"]).toBeDefined();

    // Verify directed edges connect index i -> nums[i]
    expect(initialFrame.nodes["node_0"].nextId).toBe("node_1");
    expect(initialFrame.nodes["node_1"].nextId).toBe("node_3");
    expect(initialFrame.nodes["node_2"].nextId).toBe("node_4");
    expect(initialFrame.nodes["node_3"].nextId).toBe("node_2");
    expect(initialFrame.nodes["node_4"].nextId).toBe("node_2"); // cycle back to node_2

    // Verify pointer bindings for slow and fast
    const slowFrames = response.frames.filter(
      (f) => f.pointers && f.pointers["slow"],
    );
    expect(slowFrames.length).toBeGreaterThan(0);
    // slow points to node_1, node_3, etc.
    expect(slowFrames[0].pointers["slow"]).toBe("node_1");
  });

  it("fails validation if user code mutates the array in-place (D-07)", async () => {
    const mutatingCode = `
function findDuplicate(nums: number[]): number {
    nums[0] = 999;
    return 2;
}
    `.trim();

    const response = await executeSandbox({
      type: "EXECUTE",
      code: mutatingCode,
      problemDef: findTheDuplicateNumber,
      activeTestCase: findTheDuplicateNumber.testCases[0],
      allTestCases: [findTheDuplicateNumber.testCases[0]],
    });

    expect(response.validation?.passed).toBe(false);
    expect(response.validation?.message).toMatch(/mutat/i);
  });
});
