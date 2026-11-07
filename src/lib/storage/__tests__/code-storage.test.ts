import { describe, it, expect, beforeEach } from "bun:test";
import {
  safeLocalStorage,
  getProblemStorageKey,
  loadProblemCode,
  saveProblemCode,
  resetProblemCode,
} from "../safe-storage";

describe("Per-Problem Per-Language Code Persistence (safeLocalStorage)", () => {
  beforeEach(() => {
    safeLocalStorage.clear();
  });

  it("generates unique cache key per problem", () => {
    expect(getProblemStorageKey("linked-list-cycle")).toBe(
      "algotrace_code_linked-list-cycle",
    );
    expect(getProblemStorageKey("middle-of-the-linked-list")).toBe(
      "algotrace_code_middle-of-the-linked-list",
    );
  });

  it("persists and restores TypeScript, JavaScript, and C++ code independently for a problem", () => {
    const problemId = "linked-list-cycle";

    // Initially empty
    expect(loadProblemCode(problemId)).toEqual({});

    // Save TypeScript code
    const tsCode =
      "function hasCycle(head: ListNode | null): boolean { return true; }";
    saveProblemCode(problemId, "typescript", tsCode);

    // Verify localStorage has expected JSON structure
    const rawSaved = safeLocalStorage.getItem(getProblemStorageKey(problemId));
    expect(rawSaved).not.toBeNull();
    const parsed = JSON.parse(rawSaved!);
    expect(parsed.typescript).toBe(tsCode);
    expect(parsed.javascript).toBeUndefined();
    expect(parsed.cpp).toBeUndefined();

    // Save JavaScript code for the same problem
    const jsCode = "var hasCycle = function(head) { return true; };";
    saveProblemCode(problemId, "javascript", jsCode);

    // Save C++ code for the same problem
    const cppCode =
      "class Solution { public: bool hasCycle(ListNode *head) { return true; } };";
    saveProblemCode(problemId, "cpp", cppCode);

    // Verify all three languages are preserved
    const loaded = loadProblemCode(problemId);
    expect(loaded.typescript).toBe(tsCode);
    expect(loaded.javascript).toBe(jsCode);
    expect(loaded.cpp).toBe(cppCode);
  });

  it("isolates saved code between different problems", () => {
    saveProblemCode("prob-1", "typescript", "// Solution 1");
    saveProblemCode("prob-2", "typescript", "// Solution 2");

    expect(loadProblemCode("prob-1").typescript).toBe("// Solution 1");
    expect(loadProblemCode("prob-2").typescript).toBe("// Solution 2");
  });

  it("resets code for active language without erasing other language code", () => {
    const problemId = "middle-of-the-linked-list";
    saveProblemCode(problemId, "typescript", "// TS middle");
    saveProblemCode(problemId, "javascript", "// JS middle");

    // Reset only TypeScript
    resetProblemCode(problemId, "typescript");

    const loaded = loadProblemCode(problemId);
    expect(loaded.typescript).toBeUndefined();
    expect(loaded.javascript).toBe("// JS middle");

    // Reset JavaScript as well -> key should be cleared
    resetProblemCode(problemId, "javascript");
    expect(
      safeLocalStorage.getItem(getProblemStorageKey(problemId)),
    ).toBeNull();
    expect(loadProblemCode(problemId)).toEqual({});
  });

  it("gracefully handles corrupted JSON in storage without throwing", () => {
    const problemId = "corrupt-test";
    safeLocalStorage.setItem(
      getProblemStorageKey(problemId),
      "not-valid-json{",
    );

    expect(() => loadProblemCode(problemId)).not.toThrow();
    expect(loadProblemCode(problemId)).toEqual({});

    // Overwriting corrupted item should recover cleanly
    saveProblemCode(problemId, "typescript", "// Recovered");
    expect(loadProblemCode(problemId).typescript).toBe("// Recovered");
  });
});
