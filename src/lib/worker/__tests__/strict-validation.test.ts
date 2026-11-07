import { describe, it, expect } from "bun:test";
import { executeSandbox, extractStrictBooleanPassed } from "../executor.worker";
import { linkedListCycle } from "@/problems/linked-list-cycle";
import { happyNumber } from "@/problems/happy-number";
import { middleOfLinkedList } from "@/problems/middle-of-linked-list";

describe("Strict Equality Validation (No False Positives)", () => {
  it("strictly fails when function returns null but expected is false (Linked List Cycle)", async () => {
    // Deliberately return null instead of false
    const code = `
      function hasCycle(head) {
        return null;
      }
    `;

    // Case 3 in linked-list-cycle is [1, 2] with pos = -1 (expected: false)
    const falseCase = linkedListCycle.testCases[2];
    expect(falseCase.expected).toBe(false);

    const response = await executeSandbox({
      type: "EXECUTE",
      code,
      problemDef: linkedListCycle,
      activeTestCase: falseCase,
      allTestCases: linkedListCycle.testCases,
    });

    expect(response.type).toBe("EXECUTION_RESULT");
    expect(response.error).toBeNull();
    expect(response.output).toBeNull();
    // Must strictly fail! null !== false
    expect(response.validation?.passed).toBe(false);
    expect(response.validation?.message).toContain("Expected boolean false");

    // Batch validation must also fail the false cases
    const falseCaseBatch = response.batchValidation?.results?.find(
      (r) => r.testCaseId === falseCase.id,
    );
    expect(falseCaseBatch?.passed).toBe(false);
  });

  it("strictly fails when function returns null or undefined for Happy Number", async () => {
    const code = `
      function isHappy(n) {
        // Return null/undefined instead of boolean
        return null;
      }
    `;

    // Case 2 in happyNumber is n = 2 (expected: false)
    const falseCase = happyNumber.testCases[1];
    expect(falseCase.expected).toBe(false);

    const response = await executeSandbox({
      type: "EXECUTE",
      code,
      problemDef: happyNumber,
      activeTestCase: falseCase,
    });

    expect(response.output).toBeNull();
    expect(response.validation?.passed).toBe(false);
    expect(response.validation?.message).toContain("Expected boolean false");
  });

  it("strictly fails when function returns 0 or empty string instead of boolean", async () => {
    const code = `
      function hasCycle(head) {
        return 0;
      }
    `;

    const falseCase = linkedListCycle.testCases[2];
    const response = await executeSandbox({
      type: "EXECUTE",
      code,
      problemDef: linkedListCycle,
      activeTestCase: falseCase,
    });

    expect(response.output).toBe(0);
    expect(response.validation?.passed).toBe(false);
  });

  it("passes when function returns exact boolean value", async () => {
    const code = `
      function hasCycle(head) {
        return false;
      }
    `;

    const falseCase = linkedListCycle.testCases[2]; // expected: false
    const response = await executeSandbox({
      type: "EXECUTE",
      code,
      problemDef: linkedListCycle,
      activeTestCase: falseCase,
    });

    expect(response.output).toBe(false);
    expect(response.validation?.passed).toBe(true);
  });

  it("strictly fails when middleOfLinkedList returns null instead of a ListNode", async () => {
    const code = `
      function middleNode(head) {
        return null;
      }
    `;

    const activeCase = middleOfLinkedList.testCases[0]; // [1,2,3,4,5] -> expects node with val 3
    const response = await executeSandbox({
      type: "EXECUTE",
      code,
      problemDef: middleOfLinkedList,
      activeTestCase: activeCase,
    });

    expect(response.output).toBeNull();
    expect(response.validation?.passed).toBe(false);
    expect(response.validation?.message).toContain("Expected");
  });

  it('strictly fails when function returns the string "false" or "true" instead of boolean', async () => {
    const code = `
      function hasCycle(head) {
        return "false";
      }
    `;

    const falseCase = linkedListCycle.testCases[2]; // expected: false
    const response = await executeSandbox({
      type: "EXECUTE",
      code,
      problemDef: linkedListCycle,
      activeTestCase: falseCase,
    });

    // Output must be preserved as string "false" and fail validation
    expect(response.output).toBe("false");
    expect(response.validation?.passed).toBe(false);
    expect(response.validation?.message).toContain("Expected boolean false");
  });

  it("extractStrictBooleanPassed strictly rejects falsey string coercions", () => {
    // True values
    expect(extractStrictBooleanPassed(true)).toBe(true);
    expect(extractStrictBooleanPassed({ passed: true })).toBe(true);

    // False / Coerced values that loose Boolean() would incorrectly treat as truthy
    expect(extractStrictBooleanPassed("false")).toBe(false);
    expect(extractStrictBooleanPassed({ passed: "false" })).toBe(false);
    expect(extractStrictBooleanPassed({ passed: false })).toBe(false);
    expect(extractStrictBooleanPassed(false)).toBe(false);
    expect(extractStrictBooleanPassed(0)).toBe(false);
    expect(extractStrictBooleanPassed("0")).toBe(false);
    expect(extractStrictBooleanPassed({ passed: 0 })).toBe(false);
    expect(extractStrictBooleanPassed(null)).toBe(false);
    expect(extractStrictBooleanPassed(undefined)).toBe(false);
    expect(extractStrictBooleanPassed({})).toBe(false);
    expect(extractStrictBooleanPassed({ passed: null })).toBe(false);
  });

  it("guarantees batch validation fails when any testcase returns mismatched output", async () => {
    // Function that passes for case 1 but fails for case 3 (always returns true)
    const code = `
      function hasCycle(head) {
        return true;
      }
    `;

    const trueCase = linkedListCycle.testCases[0]; // expected: true
    const falseCase = linkedListCycle.testCases[2]; // expected: false

    const response = await executeSandbox({
      type: "EXECUTE",
      code,
      problemDef: linkedListCycle,
      activeTestCase: trueCase,
      allTestCases: linkedListCycle.testCases,
    });

    expect(response.batchValidation).toBeDefined();
    // Case 1 passed, but cases with expected: false must have failed
    expect(response.batchValidation?.passedCount).not.toBe(
      linkedListCycle.testCases.length,
    );

    const falseResult = response.batchValidation?.results?.find(
      (r) => r.testCaseId === falseCase.id,
    );
    expect(falseResult?.passed).toBe(false);
  });

  it("catches flawed 1-step cycle detection logic that previously produced false-positive passes", async () => {
    // Flawed algorithm where fast only advances by 1 step instead of 2:
    // With 1 step, slow and fast both advance to node 2 on step 1 and match immediately, returning true!
    const flawedCode = `
      function hasCycle(head) {
        let slow = head;
        let fast = head;
        while (fast && fast.next) {
          slow = slow.next;
          fast = fast.next; // Flawed: moves by 1 step
          if (slow === fast) return true;
        }
        return false;
      }
    `;

    const cycle5 = linkedListCycle.testCases.find((tc) => tc.id === "cycle-5")!;
    expect(cycle5).toBeDefined();
    expect(cycle5.expected).toBe(false);

    const response = await executeSandbox({
      type: "EXECUTE",
      code: flawedCode,
      problemDef: linkedListCycle,
      activeTestCase: cycle5,
      allTestCases: linkedListCycle.testCases,
    });

    // For cycle-5 (linear list [1, 2, 3], pos: -1), flawed logic returns true on step 1!
    // Since expected is false, validation must fail with Wrong Answer!
    expect(response.output).toBe(true);
    expect(response.validation?.passed).toBe(false);
    expect(response.batchValidation?.passedCount).toBeLessThan(
      response.batchValidation?.totalCount!,
    );
    expect(response.batchValidation?.passedCount).toBe(4);
    expect(response.batchValidation?.totalCount).toBe(5);

    const cycle5Result = response.batchValidation?.results?.find(
      (r) => r.testCaseId === "cycle-5",
    );
    expect(cycle5Result?.passed).toBe(false);
  });
});
