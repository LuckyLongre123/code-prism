# Quick Task: Real-time Problem List Sidebar Cache Sync & SWR

**Slug:** `261107-sidebar-cache-sync-swr`
**Date:** 2026-11-07
**Task:** CRITICAL CACHE INVALIDATION & STATE SYNC: Implement real-time synchronization between the active problem and the cached Problem List in the sidebar.

## Problem Description
The Workspace Sidebar ('Problem List') renders from `useProblemStore.cachedProblems`. When a user opens a newly updated or added problem (like Problem 58 or any problem updated in DB), the main workspace fetches fresh data via `/api/problems/[slug]`, but the sidebar remains stale because `hasCachedFromDb` permanently prevented re-fetching and individual active problem updates were never propagated to the global problem list state.

## Implementation Steps
1. **Zustand Store Enhancements (`src/lib/store/problem-store.ts`)**:
   - Add `lastFetchedAt: number | null` (persisted in localStorage).
   - Add `updateCachedProblem: (problem: Partial<CachedProblemItem> & { slug?: string; id?: string }) => void`:
     - Finds the problem in `cachedProblems` by `slug` or `id`.
     - Deep-merges updated metadata (`isImplemented`, `title`, `difficulty`, `category`, `subTopic`, `visualizerType`, etc.).
     - If not present, appends it.
   - Add `revalidateProblemCache: (force?: boolean) => Promise<void>`:
     - Implements Stale-While-Revalidate with a 5-minute TTL (`CACHE_TTL_MS = 5 * 60 * 1000`).
     - Triggers silent background fetch (`fetch('/api/problems?limit=all')`) without clearing `cachedProblems` (no disruptive UI spinner).
     - Updates `cachedProblems`, `hasCachedFromDb: true`, and `lastFetchedAt: Date.now()`.
   - Update `initProblemCache`:
     - Guarantees immediate fallback hydration if `< 300` problems.
     - Calls `revalidateProblemCache()` to background-sync with DB.

2. **Active Problem State Injection (`src/lib/hooks/useProblemFetch.ts`)**:
   - In `useProblemFetch`, intercept successful fetch of the active problem and SSR hydration.
   - Call `updateCachedProblem(adapted)` so fresh metadata (`isImplemented: true`) is immediately reflected in the sidebar.

3. **Background SWR Trigger on Sidebar Open (`src/components/navbar/ProblemListDropdown.tsx`)**:
   - Hook into `isOpen` state: when the sidebar opens, trigger `revalidateProblemCache()`.
   - Silently refreshes the entire catalog if the cache is older than 5 minutes.

4. **Testing & Verification**:
   - Comprehensive test suite covering `updateCachedProblem`, SWR 5-minute cache TTL, hook integration, and zero-flicker behavior.
   - Verify all tests pass (`bun test`).

