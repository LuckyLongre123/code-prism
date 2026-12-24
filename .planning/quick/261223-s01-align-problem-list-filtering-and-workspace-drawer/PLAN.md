# Plan — 261223-s01: Align Problem List Filtering & Workspace Ready-Only Scope

## Tasks
1. **Shared Filtering Helper (`src/lib/problems/problem-filters.ts`)**
   - Define `CatalogProblemLike`, `ProblemFilterState`, `DEFAULT_CATALOG_FILTER_STATE`, `DEFAULT_WORKSPACE_DRAWER_FILTER_STATE`.
   - Export `isProblemReady`, `filterReadyProblems`, `isProblemVisualizable`, `filterProblemsByReadinessScope` (with `restrictToReadyPool` option), `computePillarCounts`, `computeDifficultyCounts`, `filterProblems`, `countActiveProblemFilters`, `hasActiveProblemFilters`.
2. **Wire `/problems` & `WorkspaceNavbar`**
   - Refactor `src/app/problems/page.tsx` to use `src/lib/problems/problem-filters.ts` (`restrictToReadyPool: false`, `DEFAULT_CATALOG_FILTER_STATE`).
   - Update `src/components/navbar/WorkspaceNavbar.tsx` Prev/Next (`<` / `>`) logic to cycle strictly through `filterReadyProblems(...)` (sourced from `cachedProblems` if populated, else `getAllProblems()`), never landing on unready/disabled problems.
3. **Update `ProblemListDropdown.tsx` (Workspace Drawer)**
   - Hard-scope `readyProblems = filterReadyProblems(problems)` (denominator = `readyProblems.length`, i.e., `21`, never `303`).
   - Default `readyToVisualizeOnly = true` (`8 / 21` on open); toggling Visualize OFF displays all `21 / 21` Ready problems.
   - Mirror `/problems` controls: Search, purple Visualize toggle pill + count (`8`), DSA Pillar bar + sub-categories, Filter popover (Status All/Solved/Unsolved, Difficulty All/Easy/Medium/Hard with counts, Topic selector scoped to `readyProblems`, Visualize switch, Reset), Quick Difficulty pills, and Reset restoring `DEFAULT_WORKSPACE_DRAWER_FILTER_STATE` without ever widening past `readyProblems`.
4. **Tests & Verification**
   - Update `src/components/navbar/__tests__/problem-list-drawer-filters.test.tsx` and add coverage for shared filter helper, `/problems` vs drawer parity, Kadane/non-visualizer edge case, Reset behavior, zero unready leakage, and `WorkspaceNavbar` Prev/Next Ready-only cycling.
   - Run `bun test` on targeted suites and `bun run build`.
