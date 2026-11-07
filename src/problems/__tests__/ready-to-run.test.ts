import { describe, it, expect } from "bun:test";
import {
  isProblemReadyToRun,
  isProblemReadyToVisualize,
  getAllProblems,
} from "@/problems/registry";
import { ProblemDef } from "@/types";

describe("Ready to Run Problem Filter & Criteria Contract", () => {
  it("returns true when problem has isImplemented: true, valid executionConfig with entryFunction, and non-empty testCases", () => {
    const validProblem: Partial<ProblemDef> = {
      id: "two-sum",
      title: "Two Sum",
      isImplemented: true,
      executionConfig: {
        entryFunction: "twoSum",
      },
      testCases: [
        {
          id: "case-1",
          name: "Case 1",
          input: { nums: [2, 7, 11, 15], target: 9 },
          expected: [0, 1],
        },
      ],
    };

    expect(isProblemReadyToRun(validProblem)).toBe(true);
  });

  it("strictly returns false when isImplemented is false or omitted", () => {
    const unimplementedProblem: Partial<ProblemDef> = {
      id: "two-sum",
      title: "Two Sum",
      isImplemented: false,
      executionConfig: {
        entryFunction: "twoSum",
      },
      testCases: [
        {
          id: "case-1",
          name: "Case 1",
          input: { nums: [2, 7, 11, 15], target: 9 },
          expected: [0, 1],
        },
      ],
    };

    expect(isProblemReadyToRun(unimplementedProblem)).toBe(false);

    const omittedImplemented: Partial<ProblemDef> = {
      id: "two-sum",
      title: "Two Sum",
      executionConfig: {
        entryFunction: "twoSum",
      },
      testCases: [
        {
          id: "case-1",
          name: "Case 1",
          input: { nums: [2, 7, 11, 15], target: 9 },
          expected: [0, 1],
        },
      ],
    };

    expect(isProblemReadyToRun(omittedImplemented)).toBe(false);
  });

  it("strictly returns false when executionConfig or entryFunction is missing or empty", () => {
    const noConfig: Partial<ProblemDef> = {
      id: "dummy",
      title: "Dummy",
      isImplemented: true,
      testCases: [
        {
          id: "case-1",
          name: "Case 1",
          input: [1, 2],
          expected: 3,
        },
      ],
    };
    expect(isProblemReadyToRun(noConfig)).toBe(false);

    const emptyEntryFn: Partial<ProblemDef> = {
      id: "dummy",
      title: "Dummy",
      isImplemented: true,
      executionConfig: {
        entryFunction: "   ",
      },
      testCases: [
        {
          id: "case-1",
          name: "Case 1",
          input: [1, 2],
          expected: 3,
        },
      ],
    };
    expect(isProblemReadyToRun(emptyEntryFn)).toBe(false);
  });

  it("strictly returns false when testCases array is empty or undefined", () => {
    const emptyTestCases: Partial<ProblemDef> = {
      id: "dummy",
      title: "Dummy",
      isImplemented: true,
      executionConfig: {
        entryFunction: "solve",
      },
      testCases: [],
    };
    expect(isProblemReadyToRun(emptyTestCases)).toBe(false);

    const undefinedTestCases: Partial<ProblemDef> = {
      id: "dummy",
      title: "Dummy",
      isImplemented: true,
      executionConfig: {
        entryFunction: "solve",
      },
    };
    expect(isProblemReadyToRun(undefinedTestCases)).toBe(false);
  });

  it("handles null or undefined problem object gracefully", () => {
    expect(isProblemReadyToRun(null)).toBe(false);
    expect(isProblemReadyToRun(undefined)).toBe(false);
  });

  it("verifies that the active Fast & Slow Pointers suite and Valid Palindrome are Ready to Run across the catalogue", () => {
    const all = getAllProblems();
    expect(all.length).toBe(303);
    const readyProblems = all.filter(isProblemReadyToRun);
    expect(readyProblems.length).toBe(21);

    const readySlugs = readyProblems.map((p) => p.slug || p.id).sort();
    expect(readySlugs).toEqual([
      "circular-array-loop",
      "contiguous-array",
      "count-of-range-sum",
      "find-pivot-index",
      "find-the-duplicate-number",
      "happy-number",
      "linked-list-cycle",
      "linked-list-cycle-ii",
      "maximum-absolute-sum-of-any-subarray",
      "maximum-product-subarray",
      "maximum-subarray",
      "maximum-subarray-sum-with-one-deletion",
      "maximum-sum-circular-subarray",
      "middle-of-the-linked-list",
      "palindrome-linked-list",
      "reorder-list",
      "shortest-subarray-with-sum-at-least-k",
      "smallest-sum-contiguous-subarray",
      "subarray-sum-equals-k",
      "subarray-sums-divisible-by-k",
      "valid-palindrome",
    ]);

    for (const problem of readyProblems) {
      expect(problem.isImplemented).toBe(true);
      expect(problem.executionConfig?.entryFunction).toBeDefined();
      expect(problem.executionConfig?.entryFunction?.length).toBeGreaterThan(0);
      expect(problem.testCases.length).toBeGreaterThan(0);
    }

    const readyToVisualize = all.filter(isProblemReadyToVisualize);
    expect(readyToVisualize.length).toBe(8);
    const visSlugs = readyToVisualize.map((p) => p.slug || p.id).sort();
    expect(visSlugs).toEqual([
      "circular-array-loop",
      "find-the-duplicate-number",
      "happy-number",
      "linked-list-cycle",
      "linked-list-cycle-ii",
      "middle-of-the-linked-list",
      "palindrome-linked-list",
      "reorder-list",
    ]);
  });
});
