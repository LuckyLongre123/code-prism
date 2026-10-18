'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { safeLocalStorage } from '@/lib/storage/safe-storage';

interface ProblemStore {
  solvedProblemIds: string[];
  markSolved: (id: string) => void;
  markUnsolved: (id: string) => void;
  toggleSolved: (id: string) => void;
  isSolved: (id: string) => boolean;
}

export const useProblemStore = create<ProblemStore>()(
  persist(
    (set, get) => ({
      solvedProblemIds: [],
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
    }),
    {
      name: 'algotrace-problem-store',
      storage: createJSONStorage(() => safeLocalStorage),
    }
  )
);
