import { beforeEach, describe, expect, it, mock } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";

let mockPathname = "/workspace/linked-list-cycle";
mock.module("next/navigation", () => ({
  useRouter: () => ({
    push: () => {},
    replace: () => {},
    prefetch: () => {},
    back: () => {},
  }),
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(),
}));

import {
  DEFAULT_CATALOG_FILTER_STATE,
  DEFAULT_WORKSPACE_DRAWER_FILTER_STATE,
  computeDifficultyCounts,
  computePillarCounts,
  filterProblems,
  filterReadyProblems,
  isProblemReady,
  isProblemVisualizable,
} from "@/lib/problems/problem-filters";
import { CachedProblemItem, useProblemStore } from "@/lib/store/problem-store";
import {
  getAllProblems,
  isCatalogProblemReadyToRun,
  isProblemReadyToRun,
  isProblemReadyToVisualize,
  matchesProblemSearchQuery,
} from "@/problems/registry";
import { ProblemListDropdown } from "../ProblemListDropdown";
import { WorkspaceNavbar } from "../WorkspaceNavbar";

describe("Problem List Filtering Parity & Workspace Ready-Only Scope", () => {
  beforeEach(() => {
    mockPathname = "/workspace/linked-list-cycle";
    useProblemStore.setState({
      cachedProblems: [],
      hasCachedFromDb: false,
      isCacheLoading: false,
      lastFetchedAt: null,
      solvedProblemIds: [],
    });
  });

  it("evaluates Ready to Run and Visualizer Ready identically on CachedProblemItem[] and full ProblemDef[]", () => {
    const fullProblems = getAllProblems();
    const cachedProblems: CachedProblemItem[] = fullProblems.map((p) => ({
      id: p.id,
      slug: p.slug || p.id,
      title: p.title,
      questionNumber: p.questionNumber || p.order || 1,
      difficulty: p.difficulty,
      category: p.category,
      topic: p.category,
      visualizerType: p.visualizerType,
      isImplemented: p.isImplemented,
    }));

    const fullReadySlugs = filterReadyProblems(fullProblems)
      .map((p) => p.slug || p.id)
      .sort();
    const strictReadySlugs = fullProblems
      .filter(isProblemReadyToRun)
      .map((p) => p.slug || p.id)
      .sort();
    const cachedReadySlugs = filterReadyProblems(cachedProblems)
      .map((p) => p.slug || p.id)
      .sort();

    expect(fullProblems.length).toBe(303);
    expect(cachedReadySlugs.length).toBe(21);
    expect(cachedReadySlugs).toEqual(fullReadySlugs);
    expect(cachedReadySlugs).toEqual(strictReadySlugs);

    const cachedVisCount = cachedProblems.filter(isProblemVisualizable).length;
    expect(cachedVisCount).toBe(8);
  });

  it("keeps /problems supporting 8 -> 21 -> 303 progressive disclosure while strictly scoping Workspace drawer to 8 -> 21", () => {
    const allProblems = getAllProblems();
    const isSolved = () => false;

    // 1. /problems default: Visualize ON (8 of 303)
    const catalogDefault = filterProblems(
      allProblems,
      DEFAULT_CATALOG_FILTER_STATE,
      isSolved,
      { restrictToReadyPool: false },
    );
    expect(catalogDefault.length).toBe(8);

    // 2. /problems Visualize OFF, Ready to Run ON (21 of 303)
    const catalogReadyOnly = filterProblems(
      allProblems,
      { ...DEFAULT_CATALOG_FILTER_STATE, readyToVisualizeOnly: false },
      isSolved,
      { restrictToReadyPool: false },
    );
    expect(catalogReadyOnly.length).toBe(21);

    // 3. /problems both OFF -> all 303 including unready/disabled items
    const catalogFull = filterProblems(
      allProblems,
      {
        ...DEFAULT_CATALOG_FILTER_STATE,
        readyToVisualizeOnly: false,
        readyToRunOnly: false,
      },
      isSolved,
      { restrictToReadyPool: false },
    );
    expect(catalogFull.length).toBe(303);

    // 4. Workspace drawer default: Visualize ON -> strictly 8 from ready pool
    const drawerDefault = filterProblems(
      allProblems,
      DEFAULT_WORKSPACE_DRAWER_FILTER_STATE,
      isSolved,
      { restrictToReadyPool: true },
    );
    expect(drawerDefault.length).toBe(8);
    expect(drawerDefault.every(isProblemVisualizable)).toBe(true);

    // 5. Workspace drawer Visualize OFF -> all 21 Ready problems (even if readyToRunOnly is false)
    const drawerReadyAll = filterProblems(
      allProblems,
      {
        ...DEFAULT_WORKSPACE_DRAWER_FILTER_STATE,
        readyToVisualizeOnly: false,
        readyToRunOnly: false,
      },
      isSolved,
      { restrictToReadyPool: true },
    );
    expect(drawerReadyAll.length).toBe(21);
    expect(drawerReadyAll.every(isProblemReady)).toBe(true);

    // 6. Edge case: non-visualizer ready problem (Kadane's Maximum Subarray) hidden when Visualize ON, revealed when OFF
    const kadaneWithVisOn = filterProblems(
      allProblems,
      { ...DEFAULT_WORKSPACE_DRAWER_FILTER_STATE, searchQuery: "maximum subarray" },
      isSolved,
      { restrictToReadyPool: true },
    );
    expect(kadaneWithVisOn.length).toBe(0);

    const kadaneWithVisOff = filterProblems(
      allProblems,
      {
        ...DEFAULT_WORKSPACE_DRAWER_FILTER_STATE,
        readyToVisualizeOnly: false,
        searchQuery: "maximum subarray",
      },
      isSolved,
      { restrictToReadyPool: true },
    );
    expect(
      kadaneWithVisOff.some((p) => (p.slug || p.id) === "maximum-subarray"),
    ).toBe(true);
    expect(kadaneWithVisOff.every(isProblemReady)).toBe(true);

    // 7. Pillar & Difficulty counts match identically across ready scopes
    const drawerPillarCounts = computePillarCounts(allProblems, {
      readyToVisualizeOnly: false,
      readyToRunOnly: true,
      restrictToReadyPool: true,
    });
    expect(drawerPillarCounts.all).toBe(21);

    const drawerDiffCounts = computeDifficultyCounts(allProblems, {
      readyToVisualizeOnly: true,
      readyToRunOnly: true,
      restrictToReadyPool: true,
      selectedPillar: "all",
      selectedCategory: "All",
    });
    expect(drawerDiffCounts.All).toBe(8);
  });

  it("handles undefined isImplemented on stale CachedProblemItem via registry fallback, while respecting explicit false", () => {
    expect(
      isCatalogProblemReadyToRun({
        id: "linked-list-cycle",
        slug: "linked-list-cycle",
      }),
    ).toBe(true);

    expect(
      isCatalogProblemReadyToRun({
        id: "linked-list-cycle",
        slug: "linked-list-cycle",
        isImplemented: false,
      }),
    ).toBe(false);
  });

  it("matches search queries identically across trimmed title, category, topic, slug/id, difficulty, and number", () => {
    const sample: CachedProblemItem = {
      id: "linked-list-cycle",
      slug: "linked-list-cycle",
      title: "Linked List Cycle",
      questionNumber: 141,
      difficulty: "Easy",
      category: "Fast & Slow Pointers",
      topic: "Fast & Slow Pointers",
      visualizerType: "linked-list",
      isImplemented: true,
    };

    expect(matchesProblemSearchQuery(sample, "  cycle  ")).toBe(true);
    expect(matchesProblemSearchQuery(sample, "141")).toBe(true);
    expect(matchesProblemSearchQuery(sample, "easy")).toBe(true);
    expect(matchesProblemSearchQuery(sample, "fast & slow")).toBe(true);
    expect(matchesProblemSearchQuery(sample, "binary tree")).toBe(false);
  });

  it("renders ProblemListDropdown defaulting to Visualize ON (8 / 21), excluding all 303/Pending unready problems", () => {
    const html = renderToString(
      <ProblemListDropdown
        isOpen={true}
        onClose={() => {}}
        currentProblemId="linked-list-cycle"
      />,
    ).replace(/<!--\s*-->/g, "");

    expect(html).toContain("8 / 21");
    expect(html).not.toContain("/ 303");
    expect(html).not.toContain(">Pending<");
    expect(html).toContain("Visualize");
    expect(html).toContain("Linked List Cycle");
    // Unready problems (e.g. Reverse Linked List is unready in catalog) must never appear
    expect(html).not.toContain("/workspace/reverse-linked-list");
  });

  it("cycles WorkspaceNavbar Prev / Next arrows strictly through Ready problems", () => {
    const readyProblems = filterReadyProblems(getAllProblems());
    const readySlugs = new Set(readyProblems.map((p) => p.slug || p.id));

    for (const currentSlug of [
      "valid-palindrome",
      "linked-list-cycle",
      "count-of-range-sum",
    ]) {
      mockPathname = `/workspace/${currentSlug}`;
      const html = renderToString(<WorkspaceNavbar />);
      const hrefMatches = Array.from(
        html.matchAll(/href="\/workspace\/([^"]+)"/g),
      ).map((m) => m[1]);

      expect(hrefMatches.length).toBe(2);
      for (const targetSlug of hrefMatches) {
        expect(readySlugs.has(targetSlug)).toBe(true);
        expect(targetSlug).not.toBe("reverse-linked-list");
      }
    }
  });
});
