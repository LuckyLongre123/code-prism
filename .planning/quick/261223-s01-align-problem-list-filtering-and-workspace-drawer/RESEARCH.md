# Research — Data Shapes & Exact Property Verification

## Inspected Files & Runtime Data
- `src/problems/registry.ts`:
  - `getAllProblems()` returns `303` `ProblemDef[]` items.
  - Ready-to-Run predicate: `isCatalogProblemReadyToRun(problem)` checks `problem.isImplemented === true` (with fallback to `isProblemReadyToRun(problem)` requiring `isImplemented === true`, valid `executionConfig`/`engineConfig` `entryFunction`, and non-empty `testCases`, plus registry lookup when `isImplemented === undefined`). Count across catalog: **21**.
  - Visualizer-Ready predicate: `isProblemReadyToVisualize(problem)` checks `problem.isImplemented === true` AND non-empty `visType` (`visualizerConfig?.type ?? engineConfig?.visualizerInstructions?.type ?? visualizerInstructions?.type ?? visualizerType`) excluding `"none"`, `"null"`, `"code-only"`, `""`. Count across catalog: **8** (`linked-list-cycle`, `linked-list-cycle-ii`, `happy-number`, `find-the-duplicate-number`, `middle-of-the-linked-list`, `palindrome-linked-list`, `reorder-list`, `circular-array-loop`).
- `src/lib/store/problem-store.ts` & `src/app/api/problems/route.ts`:
  - `CachedProblemItem` carries `id`, `slug`, `title`, `questionNumber`, `difficulty`, `category`, `topic`, `subTopic`, `visualizerType`, and `isImplemented`.
  - `/api/problems` populates `visualizerType` (`p.visualizerConfig?.type || p.engineConfig?.visualizerInstructions?.type || "code-only"`) and `isImplemented` (`p.isImplemented ?? false`).
- `src/components/navbar/WorkspaceNavbar.tsx`:
  - Lines 189–211 currently compute `prevProblem`/`nextProblem` from `getAllProblems()` (303 problems) instead of the Ready-only pool (21 problems).
- Existing tests referencing old `303 / 303` or `8 / 303` drawer expectations:
  - `src/components/navbar/__tests__/problem-list-drawer-filters.test.tsx` (line 103 expects `"303 / 303"`).
  - `src/components/navbar/__tests__/problem-list-virtualization.test.ts` (lines 40, 44, 52 check helper `formatHeaderCount` with 303 denominator).
