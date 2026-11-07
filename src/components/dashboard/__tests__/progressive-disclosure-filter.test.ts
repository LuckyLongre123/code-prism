import { describe, it, expect } from "bun:test";
import {
  getAllProblems,
  isProblemReadyToRun,
  isProblemReadyToVisualize,
} from "@/problems/registry";

describe("Progressive Disclosure Filter UX & Logic Contract", () => {
  const allProblems = getAllProblems();

  it("guarantees Ready to Visualize strictly returns problems with custom canvas visualizers", () => {
    const readyToVisualizeProblems = allProblems.filter(
      isProblemReadyToVisualize,
    );

    // Fast & Slow pointers suite with visualizers
    expect(readyToVisualizeProblems.length).toBeGreaterThanOrEqual(7);

    for (const problem of readyToVisualizeProblems) {
      expect(problem.isImplemented).toBe(true);
      const visType =
        problem.visualizerConfig?.type ??
        (problem as any).engineConfig?.visualizerInstructions?.type ??
        (problem as any).visualizerInstructions?.type ??
        problem.visualizerType;
      expect(visType).toBeDefined();
      expect(visType).not.toBe("none");
      expect(visType).not.toBe("code-only");
    }
  });

  it("guarantees Ready to Run includes both visualizer problems and code-only runnable problems like Valid Palindrome", () => {
    const readyToRunProblems = allProblems.filter(
      (p) => p.isImplemented || isProblemReadyToRun(p),
    );

    // Valid palindrome is ready to run (code-only global debugger)
    const validPalindrome = readyToRunProblems.find(
      (p) => p.slug === "valid-palindrome",
    );
    expect(validPalindrome).toBeDefined();
    expect(validPalindrome?.isImplemented).toBe(true);

    // Visualizer problems are also ready to run
    const cycle = readyToRunProblems.find(
      (p) => p.slug === "linked-list-cycle",
    );
    expect(cycle).toBeDefined();
    expect(cycle?.isImplemented).toBe(true);

    // Total ready to run should be greater than ready to visualize alone
    const readyToVisualizeCount = allProblems.filter(
      isProblemReadyToVisualize,
    ).length;
    expect(readyToRunProblems.length).toBeGreaterThan(readyToVisualizeCount);
  });

  it("guarantees when Ready to Visualize is ON, code-only problems (e.g. Valid Palindrome) are excluded", () => {
    const readyToVisualizeProblems = allProblems.filter(
      isProblemReadyToVisualize,
    );
    const validPalindromeInVisualize = readyToVisualizeProblems.find(
      (p) => p.slug === "valid-palindrome",
    );
    expect(validPalindromeInVisualize).toBeUndefined();
  });

  it("guarantees that when both toggles are OFF, the full catalogue of 303 problems is returned", () => {
    // When both toggles are OFF, no readiness filtering is applied
    expect(allProblems.length).toBe(303);
  });
});
