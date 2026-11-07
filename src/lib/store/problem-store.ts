"use client";

import { safeLocalStorage } from "@/lib/storage/safe-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { getAllProblems } from "@/problems/registry";
import { Difficulty, ProblemDef } from "@/types";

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
  initProblemCache: () => Promise<void>;
  setCachedProblems: (problems: CachedProblemItem[]) => void;
}

export const useProblemStore = create<ProblemStore>()(
  persist(
    (set, get) => ({
      solvedProblemIds: [],
      cachedProblems: [],
      hasCachedFromDb: false,
      isCacheLoading: false,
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

      initProblemCache: async () => {
        const state = get();
        // If already cached from DB and we have the complete catalogue (>= 300 problems), do not re-fetch
        if (state.hasCachedFromDb && state.cachedProblems.length >= 300) {
          return;
        }

        // If cachedProblems is empty or has old truncated cache (< 300), populate immediately from local registry
        if (state.cachedProblems.length < 300) {
          const initial = getInitialLocalProblems();
          set({ cachedProblems: initial });
        }

        // Fetch all problems from DB once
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
                isCacheLoading: false,
              });
              return;
            }
          }
        } catch {
          // If fetch fails (offline/dev), keep initial local registry
        }
        set({ isCacheLoading: false });
      },
    }),
    {
      name: "algotrace-problem-store",
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({
        solvedProblemIds: state.solvedProblemIds,
        cachedProblems: state.cachedProblems,
        hasCachedFromDb: state.hasCachedFromDb,
      }),
    },
  ),
);
