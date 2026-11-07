import { ProblemDef } from "@/types";
import { describe, expect, it } from "bun:test";
import {
  formatVariableValue,
  getRawSourceLines,
  getTestCaseVariables,
} from "../StandardExecutionPanel";

describe("StandardExecutionPanel: Variable Extraction & Value Formatting", () => {
  it("formats primitives, null, and undefined cleanly", () => {
    expect(formatVariableValue(null)).toBe("null");
    expect(formatVariableValue(undefined)).toBe("undefined");
    expect(formatVariableValue(42)).toBe("42");
    expect(formatVariableValue(-100)).toBe("-100");
    expect(formatVariableValue(true)).toBe("true");
    expect(formatVariableValue(false)).toBe("false");
    expect(formatVariableValue("anagram")).toBe('"anagram"');
    expect(formatVariableValue('"alreadyQuoted"')).toBe('"alreadyQuoted"');
  });

  it("formats 1D arrays and handles null elements safely", () => {
    expect(formatVariableValue([1, 2, 3, 4, 5])).toBe("[1, 2, 3, 4, 5]");
    expect(formatVariableValue([1, null, 2, 3])).toBe("[1, null, 2, 3]");
    expect(formatVariableValue(["flower", "flow", "flight"])).toBe(
      '["flower", "flow", "flight"]',
    );
    expect(formatVariableValue([])).toBe("[]");
  });

  it("formats 2D arrays cleanly", () => {
    expect(
      formatVariableValue([
        [1, 2],
        [3, 4],
      ]),
    ).toBe("[[1, 2], [3, 4]]");
  });

  it("maps 1D array problem (e.g. Maximum Subarray Sum with One Deletion) without throwing React child object error", () => {
    const input = { nums: [1, 2, 3, 4, 5] };
    const vars = getTestCaseVariables(input);

    expect(vars).toHaveLength(1);
    expect(vars[0].name).toBe("nums =");
    expect(vars[0].key).toBe("nums");
    expect(vars[0].value).toBe("[1, 2, 3, 4, 5]");
    // Must be guaranteed primitive strings
    expect(typeof vars[0].name).toBe("string");
    expect(typeof vars[0].key).toBe("string");
    expect(typeof vars[0].value).toBe("string");
  });

  it("maps Linked List problem inputs with list and pos", () => {
    const input = { list: [3, 2, 0, -4], pos: 1 };
    const vars = getTestCaseVariables(input);

    expect(vars).toHaveLength(2);
    expect(vars[0].name).toBe("head =");
    expect(vars[0].key).toBe("list");
    expect(vars[0].value).toBe("[3, 2, 0, -4]");

    expect(vars[1].name).toBe("pos =");
    expect(vars[1].key).toBe("pos");
    expect(vars[1].value).toBe("1");
  });

  it("maps Binary Tree problem inputs with null nodes", () => {
    const input = { root: [1, null, 2, 3] };
    const vars = getTestCaseVariables(input);

    expect(vars).toHaveLength(1);
    expect(vars[0].name).toBe("root =");
    expect(vars[0].key).toBe("root");
    expect(vars[0].value).toBe("[1, null, 2, 3]");
  });

  it("maps multi-variable problem inputs (e.g. nums and target)", () => {
    const input = { nums: [2, 7, 11, 15], target: 9 };
    const vars = getTestCaseVariables(input);

    expect(vars).toHaveLength(2);
    expect(vars[0].name).toBe("nums =");
    expect(vars[0].value).toBe("[2, 7, 11, 15]");
    expect(vars[1].name).toBe("target =");
    expect(vars[1].value).toBe("9");
  });

  it("maps raw array inputs gracefully based on problem category", () => {
    const linkedListProblem = {
      id: "rev-list",
      dataStructureCategory: "LinkedList",
    } as ProblemDef;

    const arrayProblem = {
      id: "max-sub",
      dataStructureCategory: "Array",
      starterCode: "function maxSubArray(nums: number[]): number {",
    } as ProblemDef;

    const vars1 = getTestCaseVariables([1, 2, 3], linkedListProblem);
    expect(vars1[0].name).toBe("head =");
    expect(vars1[0].value).toBe("[1, 2, 3]");

    const vars2 = getTestCaseVariables([1, -2, 0, 3], arrayProblem);
    expect(vars2[0].name).toBe("nums =");
    expect(vars2[0].value).toBe("[1, -2, 0, 3]");
  });

  it("maps null/undefined inputs gracefully", () => {
    const varsNull = getTestCaseVariables(null);
    expect(varsNull[0].value).toBe("[]");
    expect(typeof varsNull[0].value).toBe("string");
  });

  it("formats raw source lines for Source Mode correctly", () => {
    const testCases = [
      { id: "1", name: "Case 1", input: { nums: [1, 2, 3], target: 9 } },
      { id: "2", name: "Case 2", input: { nums: [4, 5], target: 1 } },
    ];

    const lines = getRawSourceLines(testCases as any);
    expect(lines).toEqual(["[1, 2, 3]", "9", "[4, 5]", "1"]);
  });
});
