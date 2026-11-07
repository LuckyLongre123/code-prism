"use client";

import { safeLocalStorage } from "@/lib/storage/safe-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { getAllProblems } from "@/problems/registry";
import { Difficulty, ProblemDef } from "@/types";

export const PROBLEM_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export interface CachedProblemItem {
  id: string;
  slug: string;
  title: string;
  questionNumber: number;
  difficulty: Difficulty;
  category: string;
  topic?: string;
  subTopic?: string;
  visualizerType?: string;
  isImplemented?: boolean;
}

function getInitialLocalProblems(): CachedProblemItem[] {
  try {
    const list = getAllProblems();
    return list.map((p) => ({
      id: p.id,
      slug: p.slug || p.id,
      title: p.title,
      questionNumber: p.questionNumber || p.order || 1,
      difficulty: p.difficulty,
      category: p.category,
      topic: p.category,
      subTopic: (p as any).subTopic,
      visualizerType: p.visualizerType,
      isImplemented: p.isImplemented,
    }));
  } catch {
    return [];
  }
}

interface ProblemStore {
  solvedProblemIds: string[];
  markSolved: (id: string) => void;
  markUnsolved: (id: string) => void;
  toggleSolved: (id: string) => void;
  isSolved: (id: string) => boolean;

  // Active problem detail & loading state for problem workspace
  activeProblem: ProblemDef | null;
  isLoading: boolean;
  setActiveProblem: (problem: ProblemDef | null) => void;
  setIsLoading: (isLoading: boolean) => void;
  resetActiveProblem: () => void;

  // Cached problem list from DB/registry
  cachedProblems: CachedProblemItem[];
  hasCachedFromDb: boolean;
  isCacheLoading: boolean;
  lastFetchedAt: number | null;
  initProblemCache: () => Promise<void>;
  revalidateProblemCache: (force?: boolean) => Promise<void>;
  updateCachedProblem: (
    problem: Partial<CachedProblemItem> & { slug?: string; id?: string },
  ) => void;
  setCachedProblems: (problems: CachedProblemItem[]) => void;
}

export const useProblemStore = create<ProblemStore>()(
  persist(
    (set, get) => ({
      solvedProblemIds: [],
      cachedProblems: [],
      hasCachedFromDb: false,
      isCacheLoading: false,
      lastFetchedAt: null,
      activeProblem: null,
      isLoading: true,

      setActiveProblem: (problem: ProblemDef | null) => {
        set({ activeProblem: problem, isLoading: false });
      },
      setIsLoading: (isLoading: boolean) => {
        set({ isLoading });
      },
      resetActiveProblem: () => {
        set({ activeProblem: null, isLoading: true });
      },

      markSolved: (id: string) => {
        set((state) => ({
          solvedProblemIds: state.solvedProblemIds.includes(id)
            ? state.solvedProblemIds
            : [...state.solvedProblemIds, id],
        }));
      },
      markUnsolved: (id: string) => {
        set((state) => ({
          solvedProblemIds: state.solvedProblemIds.filter((pId) => pId !== id),
        }));
      },
      toggleSolved: (id: string) => {
        const isCurrentlySolved = get().solvedProblemIds.includes(id);
        if (isCurrentlySolved) {
          get().markUnsolved(id);
        } else {
          get().markSolved(id);
        }
      },
      isSolved: (id: string) => {
        return get().solvedProblemIds.includes(id);
      },

      setCachedProblems: (problems: CachedProblemItem[]) => {
        set({ cachedProblems: problems });
      },

      updateCachedProblem: (
        problem: Partial<CachedProblemItem> & { slug?: string; id?: string },
      ) => {
        const targetSlug = problem.slug || problem.id;
        if (!targetSlug) return;

        set((state) => {
          const idx = state.cachedProblems.findIndex(
            (p) => p.slug === targetSlug || p.id === targetSlug,
          );

          if (idx === -1) {
            // If problem not in cache, append it
            const newItem: CachedProblemItem = {
              id: targetSlug,
              slug: targetSlug,
              title: problem.title || targetSlug,
              questionNumber:
                problem.questionNumber ||
                (problem as any).order ||
                state.cachedProblems.length + 1,
              difficulty: problem.difficulty || "Medium",
              category: problem.category || "General",
              topic: problem.topic || problem.category || "General",
              subTopic: problem.subTopic,
              visualizerType:
                problem.visualizerType ||
                (problem as any).visualizerConfig?.type,
              isImplemented: problem.isImplemented ?? false,
            };
            return { cachedProblems: [...state.cachedProblems, newItem] };
          }

          const current = state.cachedProblems[idx];
          const isImplemented =
            problem.isImplemented !== undefined
              ? problem.isImplemented
              : current.isImplemented;
          const title = problem.title || current.title;
          const difficulty = problem.difficulty || current.difficulty;
          const category = problem.category || current.category;
          const topic = problem.topic || current.topic;
          const subTopic =
            problem.subTopic !== undefined
              ? problem.subTopic
              : current.subTopic;
          const visualizerType =
            problem.visualizerType ||
            (problem as any).visualizerConfig?.type ||
            current.visualizerType;

          // Skip update if no fields changed to prevent redundant state re-renders
          if (
            current.isImplemented === isImplemented &&
            current.title === title &&
            current.difficulty === difficulty &&
            current.category === category &&
            current.topic === topic &&
            current.subTopic === subTopic &&
            current.visualizerType === visualizerType
          ) {
            return state;
          }

          const updated = [...state.cachedProblems];
          updated[idx] = {
            ...current,
            isImplemented,
            title,
            difficulty,
            category,
            topic,
            subTopic,
            visualizerType,
          };
          return { cachedProblems: updated };
        });
      },

      revalidateProblemCache: async (force = false) => {
        const state = get();
        if (state.isCacheLoading) return;

        const now = Date.now();
        const isStale =
          !state.lastFetchedAt ||
          now - state.lastFetchedAt > PROBLEM_CACHE_TTL_MS;

        if (!force && !isStale && state.cachedProblems.length >= 300) {
          return;
        }

        // Silent background fetch - does NOT clear cachedProblems, so no loading spinner flash
        set({ isCacheLoading: true });
        try {
          const res = await fetch("/api/problems?limit=all", {
            cache: "no-store",
            headers: {
              "Cache-Control": "no-cache, no-store",
              Pragma: "no-cache",
            },
          });
          if (res.ok) {
            const json = await res.json();
            if (
              json.success &&
              Array.isArray(json.data) &&
              json.data.length > 0
            ) {
              const dbProblems: CachedProblemItem[] = json.data.map(
                (item: any) => ({
                  id: item.slug,
                  slug: item.slug,
                  title: item.title,
                  questionNumber: item.questionNumber || 1,
                  difficulty: item.difficulty,
                  category: item.category || item.topic || "General",
                  topic: item.topic || item.category || "General",
                  subTopic: item.subTopic,
                  visualizerType: item.visualizerType,
                  isImplemented: item.isImplemented,
                }),
              );
              set({
                cachedProblems: dbProblems,
                hasCachedFromDb: true,
                lastFetchedAt: Date.now(),
                isCacheLoading: false,
              });
              return;
            }
          }
        } catch {
          // If background SWR fails, silently keep existing cachedProblems
        }
        set({ isCacheLoading: false });
      },

      initProblemCache: async () => {
        const state = get();

        // If cachedProblems is empty or has old truncated cache (< 300), populate immediately from local registry
        if (state.cachedProblems.length < 300) {
          const initial = getInitialLocalProblems();
          set({ cachedProblems: initial });
        }

        // Trigger background revalidation if stale or never fetched from DB
        await get().revalidateProblemCache();
      },
    }),
    {
      name: "algotrace-problem-store",
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({
        solvedProblemIds: state.solvedProblemIds,
        cachedProblems: state.cachedProblems,
        hasCachedFromDb: state.hasCachedFromDb,
        lastFetchedAt: state.lastFetchedAt,
      }),
    },
  ),
);
