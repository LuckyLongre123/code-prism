import { DSA_PILLARS } from "@/lib/constants/dsa-pillars";
import {
  isCatalogProblemReadyToRun,
  isProblemReadyToVisualize,
  matchesProblemSearchQuery,
} from "@/problems/registry";
import { Difficulty } from "@/types";

export interface CatalogProblemLike {
  id: string;
  slug?: string;
  title: string;
  questionNumber?: number;
  order?: number;
  difficulty: Difficulty | string;
  category: string;
  topic?: string;
  subTopic?: string;
  visualizerType?: string;
  isImplemented?: boolean;
  visualizerConfig?: { type?: string | null } | null;
  engineConfig?: {
    entryFunction?: string;
    fnName?: string;
    visualizerInstructions?: { type?: string | null } | null;
  } | null;
  visualizerInstructions?: { type?: string | null } | null;
  executionConfig?: { entryFunction?: string } | null;
  fnName?: string;
  testCases?: unknown[];
}

export type ProblemStatusFilter = "All" | "Solved" | "Unsolved";
export type ProblemDifficultyFilter = "All" | Difficulty;

export interface ProblemFilterState {
  readyToVisualizeOnly: boolean;
  readyToRunOnly: boolean;
  selectedPillar: string;
  selectedCategory: string;
  selectedDifficulty: ProblemDifficultyFilter;
  selectedStatus: ProblemStatusFilter;
  searchQuery: string;
}

export interface ReadinessScopeOptions {
  readyToVisualizeOnly: boolean;
  readyToRunOnly: boolean;
  restrictToReadyPool?: boolean;
}

export const DEFAULT_CATALOG_FILTER_STATE: ProblemFilterState = {
  readyToVisualizeOnly: true,
  readyToRunOnly: true,
  selectedPillar: "all",
  selectedCategory: "All",
  selectedDifficulty: "All",
  selectedStatus: "All",
  searchQuery: "",
};

export const DEFAULT_WORKSPACE_DRAWER_FILTER_STATE: ProblemFilterState = {
  ...DEFAULT_CATALOG_FILTER_STATE,
};

/**
 * Single source of truth for whether a catalog/cached problem is Ready to Run
 * (implemented for execution/debugging or custom visualization).
 */
export function isProblemReady(problem: CatalogProblemLike | null | undefined): boolean {
  if (!problem) return false;
  return isCatalogProblemReadyToRun(problem) || isProblemReadyToVisualize(problem);
}

/**
 * Single source of truth for whether a catalog/cached problem is Visualizer Ready.
 */
export function isProblemVisualizable(
  problem: CatalogProblemLike | null | undefined,
): boolean {
  return isProblemReadyToVisualize(problem);
}

/**
 * Returns only Ready problems (runnable/debugger-ready and/or visualizer-ready).
 */
export function filterReadyProblems<T extends CatalogProblemLike>(
  problems: readonly T[],
): T[] {
  return problems.filter(isProblemReady);
}

/**
 * Filters a problem list by readiness flags.
 * When `restrictToReadyPool` is true (Workspace drawer), unready/disabled problems
 * are excluded upfront regardless of filter toggle combinations.
 */
export function filterProblemsByReadinessScope<T extends CatalogProblemLike>(
  problems: readonly T[],
  {
    readyToVisualizeOnly,
    readyToRunOnly,
    restrictToReadyPool = false,
  }: ReadinessScopeOptions,
): T[] {
  const base = restrictToReadyPool ? filterReadyProblems(problems) : [...problems];
  if (readyToVisualizeOnly) {
    return base.filter(isProblemReadyToVisualize);
  }
  if (readyToRunOnly) {
    return restrictToReadyPool ? base : base.filter(isProblemReady);
  }
  return base;
}

export function matchesProblemPillar(
  problem: CatalogProblemLike,
  selectedPillar: string,
): boolean {
  if (!selectedPillar || selectedPillar === "all") return true;
  const currentPillar = DSA_PILLARS.find((p) => p.id === selectedPillar);
  if (!currentPillar) return true;
  return (
    currentPillar.categories.includes(problem.category) ||
    Boolean(problem.topic && currentPillar.categories.includes(problem.topic))
  );
}

export function matchesProblemCategory(
  problem: CatalogProblemLike,
  selectedCategory: string,
): boolean {
  if (!selectedCategory || selectedCategory.toLowerCase() === "all") {
    return true;
  }
  const target = selectedCategory.toLowerCase();
  return (
    (problem.category || "").toLowerCase() === target ||
    (problem.topic || "").toLowerCase() === target
  );
}

export function matchesProblemDifficulty(
  problem: CatalogProblemLike,
  selectedDifficulty: string,
): boolean {
  if (!selectedDifficulty || selectedDifficulty.toLowerCase() === "all") {
    return true;
  }
  return (problem.difficulty || "").toLowerCase() === selectedDifficulty.toLowerCase();
}

export function matchesProblemStatus(
  problem: CatalogProblemLike,
  selectedStatus: string,
  isSolved: (id: string) => boolean,
): boolean {
  const normalized = (selectedStatus || "all").toLowerCase();
  if (normalized === "all") return true;
  const solved =
    isSolved(problem.id) || (problem.slug ? isSolved(problem.slug) : false);
  if (normalized === "solved") return solved;
  if (normalized === "unsolved") return !solved;
  return true;
}

/**
 * Computes per-pillar counts within the active readiness scope.
 */
export function computePillarCounts<T extends CatalogProblemLike>(
  problems: readonly T[],
  scope: ReadinessScopeOptions,
): Record<string, number> {
  const baseProblems = filterProblemsByReadinessScope(problems, scope);
  const counts: Record<string, number> = { all: baseProblems.length };
  for (const pillar of DSA_PILLARS) {
    if (pillar.id === "all") continue;
    counts[pillar.id] = baseProblems.filter((p) =>
      matchesProblemPillar(p, pillar.id),
    ).length;
  }
  return counts;
}

/**
 * Computes difficulty counts within the active readiness, pillar, and category/topic scope.
 */
export function computeDifficultyCounts<T extends CatalogProblemLike>(
  problems: readonly T[],
  options: ReadinessScopeOptions & {
    selectedPillar: string;
    selectedCategory: string;
  },
): Record<"All" | Difficulty, number> {
  const scoped = filterProblemsByReadinessScope(problems, options).filter(
    (p) =>
      matchesProblemPillar(p, options.selectedPillar) &&
      matchesProblemCategory(p, options.selectedCategory),
  );

  return {
    All: scoped.length,
    Easy: scoped.filter((p) => (p.difficulty || "").toLowerCase() === "easy")
      .length,
    Medium: scoped.filter((p) => (p.difficulty || "").toLowerCase() === "medium")
      .length,
    Hard: scoped.filter((p) => (p.difficulty || "").toLowerCase() === "hard")
      .length,
  };
}

/**
 * Applies the complete /problems & Workspace drawer filter pipeline.
 */
export function filterProblems<T extends CatalogProblemLike>(
  problems: readonly T[],
  state: ProblemFilterState,
  isSolved: (id: string) => boolean,
  options?: { restrictToReadyPool?: boolean },
): T[] {
  const readinessScoped = filterProblemsByReadinessScope(problems, {
    readyToVisualizeOnly: state.readyToVisualizeOnly,
    readyToRunOnly: state.readyToRunOnly,
    restrictToReadyPool: options?.restrictToReadyPool ?? false,
  });

  return readinessScoped.filter((problem) => {
    if (!matchesProblemPillar(problem, state.selectedPillar)) return false;
    if (!matchesProblemCategory(problem, state.selectedCategory)) return false;
    if (!matchesProblemDifficulty(problem, state.selectedDifficulty)) return false;
    if (!matchesProblemStatus(problem, state.selectedStatus, isSolved)) {
      return false;
    }
    if (!matchesProblemSearchQuery(problem, state.searchQuery)) return false;
    return true;
  });
}

export function hasActiveProblemFilters(state: ProblemFilterState): boolean {
  return (
    !state.readyToVisualizeOnly ||
    !state.readyToRunOnly ||
    state.selectedPillar !== "all" ||
    state.selectedCategory.toLowerCase() !== "all" ||
    state.selectedDifficulty !== "All" ||
    state.selectedStatus !== "All" ||
    state.searchQuery.trim() !== ""
  );
}

export function countActiveDrawerFilters(state: ProblemFilterState): number {
  let count = 0;
  if (state.selectedStatus !== "All") count++;
  if (state.selectedDifficulty !== "All") count++;
  if (state.selectedCategory.toLowerCase() !== "all") count++;
  if (state.selectedPillar !== "all") count++;
  if (!state.readyToVisualizeOnly) count++;
  return count;
}
