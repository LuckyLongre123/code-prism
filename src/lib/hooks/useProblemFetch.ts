"use client";

import { useEffect, useRef } from "react";
import { useProblemStore } from "@/lib/store/problem-store";
import { useExecutionStore } from "@/lib/store/execution-store";
import {
  getProblemById,
  convertFallbackToProblemDef,
} from "@/problems/registry";
import { ProblemDef } from "@/types";

/**
 * useProblemFetch
 * Custom hook for problem workspace data fetching & state management.
 * Enforces:
 * 1. Strict dependency array on [slug].
 * 2. Explicit Zustand cleanup ({ isLoading: true, activeProblem: null }) on unmount and before fetch.
 * 3. Instant hydration via initialProblem / local fallback, followed by fresh DB reconciliation.
 */
export function useProblemFetch(
  slug: string,
  initialProblem?: any,
): {
  problem: ProblemDef | null;
  isLoading: boolean;
} {
  const activeProblem = useProblemStore((state) => state.activeProblem);
  const isLoading = useProblemStore((state) => state.isLoading);
  const setActiveProblem = useProblemStore((state) => state.setActiveProblem);
  const setIsLoading = useProblemStore((state) => state.setIsLoading);
  const resetActiveProblem = useProblemStore(
    (state) => state.resetActiveProblem,
  );
  const updateCachedProblem = useProblemStore(
    (state) => state.updateCachedProblem,
  );
  const setCurrentProblem = useExecutionStore(
    (state) => state.setCurrentProblem,
  );
  const resetExecution = useExecutionStore((state) => state.reset);

  const initialProblemRef = useRef(initialProblem);
  initialProblemRef.current = initialProblem;

  useEffect(() => {
    let isCancelled = false;

    // 3. Zustand Store Cleanup: Explicitly reset store state so no stale flags freeze the UI
    resetActiveProblem();
    resetExecution();

    // Check if initialProblem is provided from SSR/Server Component
    const initial = initialProblemRef.current;
    if (initial) {
      const adapted = convertFallbackToProblemDef(initial);
      if (adapted && !isCancelled) {
        setActiveProblem(adapted);
        setCurrentProblem(adapted);
        updateCachedProblem(adapted);
      }
    } else {
      // Local registry fallback for zero-latency instant hydration
      const local = getProblemById(slug);
      if (local && !isCancelled) {
        setActiveProblem(local);
        setCurrentProblem(local);
        updateCachedProblem(local);
      }
    }

    // Client-side fetch to ensure freshest document from MongoDB
    async function fetchFreshProblem() {
      try {
        const res = await fetch(`/api/problems/${slug}`, {
          cache: "no-store",
          headers: {
            "Cache-Control": "no-cache, no-store",
            Pragma: "no-cache",
          },
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data && !isCancelled) {
            const adapted = convertFallbackToProblemDef(json.data);
            setActiveProblem(adapted);
            setCurrentProblem(adapted);
            updateCachedProblem(adapted);
            return;
          }
        }
      } catch (err) {
        console.warn(
          `[useProblemFetch] API fetch for "${slug}" failed, keeping active problem:`,
          err,
        );
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchFreshProblem();

    // Cleanup function on slug change or component unmount
    return () => {
      isCancelled = true;
      resetActiveProblem();
    };
  }, [
    slug,
    resetActiveProblem,
    resetExecution,
    setActiveProblem,
    setCurrentProblem,
    setIsLoading,
  ]); // Strictly includes [slug] and stable store actions in dependency array

  return { problem: activeProblem, isLoading };
}
