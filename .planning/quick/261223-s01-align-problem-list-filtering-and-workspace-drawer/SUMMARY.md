---
id: 261223-s01
status: complete
date: 2026-12-23
---

# Summary — 261223-s01: Align Problem List Filtering & Workspace Ready-Only Scope

## What Was Built
1. **Shared Problem Filter & Readiness Helper (`src/lib/problems/problem-filters.ts`)**:
   - Unified readiness checks (`isProblemReady`, `isProblemVisualizable`, `filterReadyProblems`), readiness-scope filtering (`filterProblemsByReadinessScope` with `restrictToReadyPool`), pillar/difficulty counts (`computePillarCounts`, `computeDifficultyCounts`), full filter pipeline (`filterProblems`), and default states (`DEFAULT_CATALOG_FILTER_STATE`, `DEFAULT_WORKSPACE_DRAWER_FILTER_STATE`).
   - Exact schema properties verified and used:
     - **Ready-to-Run**: `isImplemented === true` (and `isProblemReadyToRun` requiring `executionConfig.entryFunction` / `engineConfig.entryFunction` + non-empty `testCases`, via `isCatalogProblemReadyToRun`). Total: **21**.
     - **Visualizer-Ready**: `isImplemented === true` AND non-empty `visualizerConfig?.type ?? engineConfig?.visualizerInstructions?.type ?? visualizerInstructions?.type ?? visualizerType` not in `["none", "null", "code-only", ""]` (via `isProblemReadyToVisualize`). Total: **8**.
2. **`/problems` Catalogue (`src/app/problems/page.tsx`)**:
   - Uses `src/lib/problems/problem-filters.ts` with `restrictToReadyPool: false`.
   - Preserves default Visualizer Ready state (**8 of 303**), Ready to Run (**21 of 303**), and full catalog (**303 of 303**) when both toggles are OFF.
3. **Workspace Problem List Drawer (`src/components/navbar/ProblemListDropdown.tsx`)**:
   - Hard-scoped upfront to `readyProblems = filterReadyProblems(allProblems)` (**21** problems). Unready/disabled problems never appear in rows, search, topics, counts, or Reset.
   - Defaults to Visualize ON (**8 / 21**), toggling Visualize OFF reveals all **21 / 21** Ready problems (including non-visualizer problems like Kadane's and Valid Palindrome), and Reset returns to `8 / 21` without ever widening past `readyProblems`.
   - Mirrors `/problems` controls: purple Visualize pill + count, DSA Pillars strip + sub-categories, Quick Difficulty pills, Status/Difficulty/Topic/Visualize Filter popover, Search, and Reset.
4. **Workspace Prev/Next Navigation (`src/components/navbar/WorkspaceNavbar.tsx`)**:
   - Cycles `<` and `>` strictly across `filterReadyProblems(...)` (**21** Ready problems).

## Verification
- `bun test` across 5 suites: **25 pass, 0 fail**.
- `bun run build`: **Exit 0**.
