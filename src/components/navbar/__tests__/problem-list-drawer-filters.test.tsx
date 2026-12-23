import { beforeEach, describe, expect, it } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import {
  getAllProblems,
  isCatalogProblemReadyToRun,
  isProblemReadyToRun,
  isProblemReadyToVisualize,
  matchesProblemSearchQuery,
} from "@/problems/registry";
import { CachedProblemItem, useProblemStore } from "@/lib/store/problem-store";
import { ProblemListDropdown } from "../ProblemListDropdown";

describe("Problem List Drawer Filter Parity with /problems Catalogue", () => {
  beforeEach(() => {
    useProblemStore.setState({
      cachedProblems: [],
      hasCachedFromDb: false,
      isCacheLoading: false,
      lastFetchedAt: null,
      solvedProblemIds: [],
    });
  });

  it("evaluates Ready to Run identically on CachedProblemItem[] and full ProblemDef[]", () => {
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

    const fullReadySlugs = fullProblems
      .filter(isCatalogProblemReadyToRun)
      .map((p) => p.slug || p.id)
      .sort();
    const strictReadySlugs = fullProblems
      .filter(isProblemReadyToRun)
      .map((p) => p.slug || p.id)
      .sort();
    const cachedReadySlugs = cachedProblems
      .filter(isCatalogProblemReadyToRun)
      .map((p) => p.slug || p.id)
      .sort();

    expect(cachedReadySlugs.length).toBe(21);
    expect(cachedReadySlugs).toEqual(fullReadySlugs);
    expect(cachedReadySlugs).toEqual(strictReadySlugs);

    // Visualizable subset inside cached ready problems remains 8
    const cachedVisCount = cachedProblems.filter(isProblemReadyToVisualize).length;
    expect(cachedVisCount).toBe(8);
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

  it("renders ProblemListDropdown with Ready to Run badges (not all Pending) for cached problems", () => {
    const html = renderToString(
      <ProblemListDropdown isOpen={true} onClose={() => {}} />,
    ).replace(/<!--\s*-->/g, "");

    expect(html).toContain("303 / 303");
    expect(html).toContain("Ready to Run");
    expect(html).toContain("Visualize");
    expect(html).toContain("Debugger");
  });
});
