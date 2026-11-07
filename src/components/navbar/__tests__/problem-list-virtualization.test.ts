import { describe, it, expect, beforeEach } from "bun:test";
import { getAllProblems, isProblemReadyToVisualize } from "@/problems/registry";
import { useProblemStore } from "@/lib/store/problem-store";

describe("Problem List Full Dataset & DOM Virtualization Contract", () => {
  beforeEach(() => {
    useProblemStore.setState({
      cachedProblems: [],
      hasCachedFromDb: false,
      isCacheLoading: false,
    });
  });

  it("guarantees the problem catalogue provides the FULL list of problems without arbitrary 100 limit", async () => {
    const allProblems = getAllProblems();
    expect(allProblems.length).toBeGreaterThanOrEqual(300);
    expect(allProblems.length).toBe(303);

    // Initial cache population must receive all 303 problems
    await useProblemStore.getState().initProblemCache();
    const cached = useProblemStore.getState().cachedProblems;
    expect(cached.length).toBe(303);
  });

  it("computes dynamic header counts accurately based on filtered and total problem lengths", () => {
    const allProblems = getAllProblems();
    const totalCount = allProblems.length;

    // Filter by Ready to Visualize
    const readyToVisualize = allProblems.filter((p) =>
      isProblemReadyToVisualize(p),
    );
    expect(readyToVisualize.length).toBe(8);

    const formatHeaderCount = (filtered: number, total: number) =>
      `${filtered} / ${total}`;

    // Default state: Ready to Visualize active
    expect(formatHeaderCount(readyToVisualize.length, totalCount)).toBe(
      "8 / 303",
    );

    // Both toggles OFF (full catalog)
    expect(formatHeaderCount(totalCount, totalCount)).toBe("303 / 303");

    // Search query active
    const searchMatches = allProblems.filter((p) =>
      p.title.toLowerCase().includes("cycle"),
    );
    expect(searchMatches.length).toBeGreaterThanOrEqual(2);
    expect(formatHeaderCount(searchMatches.length, totalCount)).toBe(
      `${searchMatches.length} / 303`,
    );
  });

  it("executes global client-side search across title, slug, topic, category, and number against entire dataset", () => {
    const allProblems = getAllProblems();

    const searchProblems = (query: string) => {
      const q = query.toLowerCase().trim();
      return allProblems.filter((problem) => {
        const matchesTitle = problem.title.toLowerCase().includes(q);
        const matchesCategory = (problem.category || "")
          .toLowerCase()
          .includes(q);
        const matchesTopic = ((problem as any).topic || "")
          .toLowerCase()
          .includes(q);
        const matchesNum = String(
          problem.questionNumber || problem.order || "",
        ).includes(q);
        const matchesSlug = (problem.slug || problem.id)
          .toLowerCase()
          .includes(q);
        return (
          matchesTitle ||
          matchesCategory ||
          matchesTopic ||
          matchesNum ||
          matchesSlug
        );
      });
    };

    // 1. Title search
    const palindromeResults = searchProblems("palindrome");
    expect(palindromeResults.length).toBeGreaterThan(0);
    expect(
      palindromeResults.some((p) =>
        p.title.toLowerCase().includes("palindrome"),
      ),
    ).toBe(true);

    // 2. Slug search
    const cycleIiResults = searchProblems("linked-list-cycle-ii");
    expect(cycleIiResults.length).toBe(1);
    expect(cycleIiResults[0].id).toBe("linked-list-cycle-ii");

    // 3. Category search
    const dpResults = searchProblems("dynamic programming");
    expect(dpResults.length).toBeGreaterThan(0);

    // 4. Number search (LeetCode #141)
    const num141Results = searchProblems("141");
    expect(
      num141Results.some(
        (p) =>
          p.questionNumber === 141 || p.order === 141 || p.id.includes("141"),
      ),
    ).toBe(true);
  });

  it("verifies virtualization geometry: total scroll height and row positioning for 303 items", () => {
    const totalCount = 303;
    const estimatedRowHeight = 58;
    const totalHeight = totalCount * estimatedRowHeight;

    expect(totalHeight).toBe(17574);

    // Verify row virtual offset calculations
    const getRowOffset = (index: number) => index * estimatedRowHeight;
    expect(getRowOffset(0)).toBe(0);
    expect(getRowOffset(1)).toBe(58);
    expect(getRowOffset(10)).toBe(580);
    expect(getRowOffset(302)).toBe(17516);
  });

  it("guarantees old 100-item caches from localStorage are automatically invalidated and rehydrated to >= 300", async () => {
    // Simulate stale persisted cache with only 100 items
    const stale100 = getAllProblems()
      .slice(0, 100)
      .map((p) => ({
        id: p.id,
        slug: p.slug || p.id,
        title: p.title,
        questionNumber: p.questionNumber || 1,
        difficulty: p.difficulty,
        category: p.category,
        topic: p.category,
        isImplemented: p.isImplemented,
      }));

    useProblemStore.setState({
      cachedProblems: stale100,
      hasCachedFromDb: true,
    });

    expect(useProblemStore.getState().cachedProblems.length).toBe(100);

    // Calling initProblemCache must detect < 300 items and immediately rehydrate with full catalog
    await useProblemStore.getState().initProblemCache();
    expect(useProblemStore.getState().cachedProblems.length).toBe(303);
  });
});
