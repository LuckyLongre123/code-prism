# Quick Plan: Replace Circular Spinner with LeetCode Skeleton Loader in Test Result Tab

Replace the circular spinner loading state in the Test Result tab with a LeetCode-style Skeleton loader.

## Changes

1. Create `TestResultSkeleton.tsx` with:
   - `animate-pulse` and LeetCode dark mode placeholder colors (`bg-[#303030]`, `bg-[#262626]`).
   - Medium rectangular block at top left (Status/Runtime header).
   - Row of 3 pill-shaped blocks (Case 1, Case 2 tabs).
   - Stacked rectangular blocks representing Input, Output, and Expected sections.
2. Wire `TestResultSkeleton` in `LinkedListVisualizer.tsx` and `ExecutionResultCard.tsx` whenever `useExecutionStore().isRunning` is true.

## Verification

- `bun test`: All 35 tests pass.
- `bun x tsc --noEmit`: 0 errors.
- `bun run build`: Successful build.
