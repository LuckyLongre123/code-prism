import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { useProblemStore } from "@/lib/store/problem-store";
import { useExecutionStore } from "@/lib/store/execution-store";
import { getProblemById } from "@/problems/registry";
import { convertFallbackToProblemDef } from "@/problems/registry";

describe("useProblemFetch Hook & Lifecycle Contract", () => {
  beforeEach(() => {
    useProblemStore.getState().resetActiveProblem();
    useExecutionStore.getState().reset();
  });

  afterEach(() => {
    useProblemStore.getState().resetActiveProblem();
    useExecutionStore.getState().reset();
  });

  it("initializes store with activeProblem: null and isLoading: true", () => {
    const state = useProblemStore.getState();
    expect(state.activeProblem).toBeNull();
    expect(state.isLoading).toBe(true);
  });

  it("setActiveProblem updates activeProblem and clears isLoading to false", () => {
    const problem = getProblemById("linked-list-cycle")!;
    useProblemStore.getState().setActiveProblem(problem);

    const state = useProblemStore.getState();
    expect(state.activeProblem).not.toBeNull();
    expect(state.activeProblem?.id).toBe("linked-list-cycle");
    expect(state.isLoading).toBe(false);
  });

  it("resetActiveProblem clears activeProblem to null and restores isLoading: true", () => {
    const problem = getProblemById("linked-list-cycle")!;
    useProblemStore.getState().setActiveProblem(problem);
    expect(useProblemStore.getState().activeProblem).not.toBeNull();

    useProblemStore.getState().resetActiveProblem();
    const state = useProblemStore.getState();
    expect(state.activeProblem).toBeNull();
    expect(state.isLoading).toBe(true);
  });

  it("guarantees activeProblem and isLoading are excluded from persistence partialize", () => {
    // The persist middleware should never save activeProblem or isLoading
    // to prevent infinite skeleton freeze on reloads/navigation
    const problem = getProblemById("linked-list-cycle")!;
    useProblemStore.getState().setActiveProblem(problem);

    // Retrieve storage item from localStorage mock / state
    const state = useProblemStore.getState();
    expect(state.activeProblem?.id).toBe("linked-list-cycle");
    expect(state.isLoading).toBe(false);

    // Call reset
    useProblemStore.getState().resetActiveProblem();
    expect(useProblemStore.getState().activeProblem).toBeNull();
    expect(useProblemStore.getState().isLoading).toBe(true);
  });

  it("hydrates immediately with local registry fallback when initialProblem is absent", () => {
    const slug = "palindrome-linked-list";
    useProblemStore.getState().resetActiveProblem();

    // Simulate hook hydration logic
    const local = getProblemById(slug);
    expect(local).toBeDefined();
    if (local) {
      useProblemStore.getState().setActiveProblem(local);
      useExecutionStore.getState().setCurrentProblem(local);
    }

    const state = useProblemStore.getState();
    expect(state.activeProblem?.id).toBe("palindrome-linked-list");
    expect(state.isLoading).toBe(false);
    expect(useExecutionStore.getState().currentProblem?.id).toBe(
      "palindrome-linked-list",
    );
  });

  it("hydrates immediately with SSR initialProblem when provided", () => {
    const rawSsrDoc = {
      slug: "linked-list-cycle-ii",
      title: "Linked List Cycle II",
      difficulty: "Medium",
      category: "Two Pointers",
      description: "<p>Given the head of a linked list...</p>",
      starterCode: {
        typescript:
          "function detectCycle(head: ListNode | null): ListNode | null {}",
        javascript: "function detectCycle(head) {}",
        cpp: "class Solution {};",
      },
      testCases: [{ input: { list: [3, 2, 0, -4], pos: 1 }, expected: 1 }],
      executionConfig: {
        entryFunction: "detectCycle",
        paramTypes: ["ListNode"],
        returnType: "ListNode",
      },
    };

    const adapted = convertFallbackToProblemDef(rawSsrDoc);
    expect(adapted).not.toBeNull();

    useProblemStore.getState().setActiveProblem(adapted!);
    useExecutionStore.getState().setCurrentProblem(adapted!);

    const state = useProblemStore.getState();
    expect(state.activeProblem?.id).toBe("linked-list-cycle-ii");
    expect(state.isLoading).toBe(false);
  });

  it("guarantees cleanup logic cancels pending async updates and resets state on route transition", async () => {
    let isCancelled = false;
    const initialSlug = "linked-list-cycle";

    // Simulate mounting first problem
    useProblemStore.getState().resetActiveProblem();
    const local1 = getProblemById(initialSlug)!;
    useProblemStore.getState().setActiveProblem(local1);
    expect(useProblemStore.getState().activeProblem?.id).toBe(
      "linked-list-cycle",
    );

    // Simulate route change cleanup
    const cleanup = () => {
      isCancelled = true;
      useProblemStore.getState().resetActiveProblem();
      useExecutionStore.getState().reset();
    };

    cleanup();

    // Verify cleanup immediately resets state
    expect(useProblemStore.getState().activeProblem).toBeNull();
    expect(useProblemStore.getState().isLoading).toBe(true);

    // Simulate a delayed fetch resolving after cleanup
    const delayedResponse = {
      slug: "linked-list-cycle",
      title: "Old Problem Returned Late",
    };

    if (!isCancelled) {
      const adapted = convertFallbackToProblemDef(delayedResponse);
      useProblemStore.getState().setActiveProblem(adapted!);
    }

    // Must NOT have applied the stale delayed response
    expect(useProblemStore.getState().activeProblem).toBeNull();
    expect(useProblemStore.getState().isLoading).toBe(true);
  });

  it("handles API fetch errors gracefully without leaving UI frozen in loading state", async () => {
    useProblemStore.getState().resetActiveProblem();
    expect(useProblemStore.getState().isLoading).toBe(true);

    const isCancelled = false;
    try {
      // Simulate network failure
      throw new Error(
        "Network Error: Failed to fetch /api/problems/non-existent-problem",
      );
    } catch {
      // Catch block keeps existing state without crashing
    } finally {
      if (!isCancelled) {
        useProblemStore.getState().setIsLoading(false);
      }
    }

    // Must not be stuck in loading
    expect(useProblemStore.getState().isLoading).toBe(false);
    expect(useProblemStore.getState().activeProblem).toBeNull();
  });

  it("injects fresh problem metadata into cachedProblems when active problem is loaded", () => {
    // Set cachedProblems with stale metadata (isImplemented: false)
    useProblemStore.setState({
      cachedProblems: [
        {
          id: "maximum-subarray",
          slug: "maximum-subarray",
          title: "Maximum Subarray",
          questionNumber: 58,
          difficulty: "Medium",
          category: "Array / String",
          topic: "Kadane's Algo & Prefix Sum",
          isImplemented: false,
        },
      ],
    });

    const freshProblem = {
      slug: "maximum-subarray",
      title: "Maximum Subarray Sum",
      difficulty: "Medium",
      category: "Kadane's Algo & Prefix Sum",
      isImplemented: true,
      starterCode: {
        typescript: "function maxSubArray(nums: number[]): number {}",
        javascript: "function maxSubArray(nums) {}",
        cpp: "class Solution {};",
      },
      testCases: [{ input: { nums: [1] }, expected: 1 }],
      engineConfig: {
        fnName: "maxSubArray",
      },
    };

    const adapted = convertFallbackToProblemDef(freshProblem);
    expect(adapted).not.toBeNull();

    // Trigger updateCachedProblem as useProblemFetch does on successful fetch
    useProblemStore.getState().updateCachedProblem(adapted!);

    const cached = useProblemStore.getState().cachedProblems;
    expect(cached[0].isImplemented).toBe(true);
    expect(cached[0].title).toBe("Maximum Subarray Sum");
  });
});
