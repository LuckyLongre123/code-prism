import { describe, it, expect, beforeEach, afterEach, mock } from "bun:test";
import {
  useProblemStore,
  PROBLEM_CACHE_TTL_MS,
  CachedProblemItem,
} from "../problem-store";

describe("Problem Store Real-Time Sync & SWR Contract", () => {
  function mockGlobalFetch(fn: (...args: any[]) => Promise<Response>) {
    Object.defineProperty(globalThis, "fetch", {
      value: fn,
      configurable: true,
      writable: true,
    });
  }

  function restoreSandboxFetch() {
    Object.defineProperty(globalThis, "fetch", {
      get: () => {
        throw new Error(
          "Security Exception: fetch is disabled in this sandbox.",
        );
      },
      configurable: true,
      enumerable: false,
    });
  }

  beforeEach(() => {
    // Reset store state
    useProblemStore.setState({
      solvedProblemIds: [],
      cachedProblems: [],
      hasCachedFromDb: false,
      isCacheLoading: false,
      lastFetchedAt: null,
      activeProblem: null,
      isLoading: true,
    });
  });

  afterEach(() => {
    restoreSandboxFetch();
  });

  describe("1. State Injection via updateCachedProblem", () => {
    it("immediately merges fresh metadata into an existing cached problem", () => {
      const initialProblem: CachedProblemItem = {
        id: "maximum-subarray",
        slug: "maximum-subarray",
        title: "Maximum Subarray",
        questionNumber: 58,
        difficulty: "Medium",
        category: "Array / String",
        topic: "Kadane's Algo & Prefix Sum",
        isImplemented: false,
      };

      useProblemStore.setState({
        cachedProblems: [initialProblem],
      });

      // User loads active problem with updated isImplemented: true
      useProblemStore.getState().updateCachedProblem({
        slug: "maximum-subarray",
        isImplemented: true,
      });

      const updated = useProblemStore.getState().cachedProblems;
      expect(updated.length).toBe(1);
      expect(updated[0].slug).toBe("maximum-subarray");
      expect(updated[0].isImplemented).toBe(true);
      expect(updated[0].title).toBe("Maximum Subarray"); // Preserves existing fields
    });

    it("matches problem by id if slug is omitted", () => {
      const initialProblem: CachedProblemItem = {
        id: "problem-58",
        slug: "problem-58",
        title: "Problem 58",
        questionNumber: 58,
        difficulty: "Medium",
        category: "Array / String",
        isImplemented: false,
      };

      useProblemStore.setState({
        cachedProblems: [initialProblem],
      });

      useProblemStore.getState().updateCachedProblem({
        id: "problem-58",
        isImplemented: true,
      });

      expect(useProblemStore.getState().cachedProblems[0].isImplemented).toBe(
        true,
      );
    });

    it("appends new problem item if not found in existing cachedProblems", () => {
      useProblemStore.setState({
        cachedProblems: [],
      });

      useProblemStore.getState().updateCachedProblem({
        slug: "new-custom-problem",
        title: "New Custom Problem",
        questionNumber: 999,
        difficulty: "Hard",
        category: "Dynamic Programming",
        isImplemented: true,
      });

      const list = useProblemStore.getState().cachedProblems;
      expect(list.length).toBe(1);
      expect(list[0].slug).toBe("new-custom-problem");
      expect(list[0].isImplemented).toBe(true);
      expect(list[0].difficulty).toBe("Hard");
    });

    it("does not trigger unnecessary state changes if metadata is identical", () => {
      const initialProblem: CachedProblemItem = {
        id: "same-problem",
        slug: "same-problem",
        title: "Same Problem",
        questionNumber: 1,
        difficulty: "Easy",
        category: "Array",
        isImplemented: true,
      };

      useProblemStore.setState({
        cachedProblems: [initialProblem],
      });

      const stateBefore = useProblemStore.getState().cachedProblems;

      useProblemStore.getState().updateCachedProblem({
        slug: "same-problem",
        isImplemented: true,
        title: "Same Problem",
        difficulty: "Easy",
        category: "Array",
      });

      const stateAfter = useProblemStore.getState().cachedProblems;
      expect(stateBefore).toBe(stateAfter); // Same reference
    });
  });

  describe("2. Background SWR & Cache TTL Invalidation", () => {
    it("defines authoritative 5-minute cache TTL constant", () => {
      expect(PROBLEM_CACHE_TTL_MS).toBe(5 * 60 * 1000);
    });

    it("skips background fetch if cache is fresh (< 5 minutes) and catalogue is complete", async () => {
      const mockProblems = new Array(303).fill(null).map((_, i) => ({
        id: `p-${i}`,
        slug: `p-${i}`,
        title: `Problem ${i}`,
        questionNumber: i + 1,
        difficulty: "Easy" as const,
        category: "Array",
        isImplemented: true,
      }));

      const recentTime = Date.now() - 60 * 1000; // 1 minute ago
      useProblemStore.setState({
        cachedProblems: mockProblems,
        lastFetchedAt: recentTime,
        hasCachedFromDb: true,
      });

      let fetchCalled = false;
      mockGlobalFetch(async () => {
        fetchCalled = true;
        return new Response(JSON.stringify({ success: true, data: [] }));
      });

      await useProblemStore.getState().revalidateProblemCache();
      expect(fetchCalled).toBe(false);
    });

    it("triggers silent background fetch when cache is stale (> 5 minutes)", async () => {
      const staleTime = Date.now() - 6 * 60 * 1000; // 6 minutes ago (exceeds 5 min TTL)
      const initialProblem: CachedProblemItem = {
        id: "stale-problem",
        slug: "stale-problem",
        title: "Old Title",
        questionNumber: 1,
        difficulty: "Easy",
        category: "Array",
        isImplemented: false,
      };

      useProblemStore.setState({
        cachedProblems: [initialProblem],
        lastFetchedAt: staleTime,
        hasCachedFromDb: true,
      });

      const freshData = [
        {
          slug: "stale-problem",
          title: "Fresh Updated Title",
          questionNumber: 1,
          difficulty: "Easy",
          category: "Array",
          topic: "Array",
          isImplemented: true,
        },
      ];

      mockGlobalFetch(async (url: string) => {
        expect(url).toContain("/api/problems");
        return new Response(
          JSON.stringify({
            success: true,
            data: freshData,
          }),
        );
      });

      await useProblemStore.getState().revalidateProblemCache();

      const state = useProblemStore.getState();
      expect(state.cachedProblems[0].title).toBe("Fresh Updated Title");
      expect(state.cachedProblems[0].isImplemented).toBe(true);
      expect(state.lastFetchedAt).toBeGreaterThanOrEqual(
        staleTime + 5 * 60 * 1000,
      );
    });

    it("triggers revalidation when force is set to true regardless of timestamp", async () => {
      useProblemStore.setState({
        cachedProblems: [],
        lastFetchedAt: Date.now(), // Just fetched
      });

      let fetchCalled = false;
      mockGlobalFetch(async () => {
        fetchCalled = true;
        return new Response(
          JSON.stringify({
            success: true,
            data: [
              {
                slug: "forced-sync-problem",
                title: "Forced Sync",
                questionNumber: 1,
                difficulty: "Medium",
                category: "Graphs",
                isImplemented: true,
              },
            ],
          }),
        );
      });

      await useProblemStore.getState().revalidateProblemCache(true);
      expect(fetchCalled).toBe(true);
      expect(useProblemStore.getState().cachedProblems[0].slug).toBe(
        "forced-sync-problem",
      );
    });

    it("preserves existing cachedProblems seamlessly without throwing or clearing on fetch failure", async () => {
      const existing: CachedProblemItem = {
        id: "preserved-problem",
        slug: "preserved-problem",
        title: "Preserved Problem",
        questionNumber: 1,
        difficulty: "Easy",
        category: "Array",
        isImplemented: true,
      };

      useProblemStore.setState({
        cachedProblems: [existing],
        lastFetchedAt: null,
      });

      mockGlobalFetch(async () => {
        throw new Error("Network offline");
      });

      await useProblemStore.getState().revalidateProblemCache();
      // Cached problems must NOT be wiped or empty
      expect(useProblemStore.getState().cachedProblems.length).toBe(1);
      expect(useProblemStore.getState().cachedProblems[0].slug).toBe(
        "preserved-problem",
      );
      expect(useProblemStore.getState().isCacheLoading).toBe(false);
    });
  });
});
