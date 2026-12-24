# Context — 261223-s01: Align Problem List Filtering & Workspace Ready-Only Scope

## Problem Statement
1. `/problems` (`src/app/problems/page.tsx`) uses progressive disclosure (`readyToVisualizeOnly = true` by default -> 8 problems, `readyToRunOnly = true` -> 21 problems, both OFF -> 303 problems including unready/disabled ones).
2. The Workspace Problem List drawer (`src/components/navbar/ProblemListDropdown.tsx`) currently exposes the full 303 catalog (including 282 unready/pending items), defaults `readyToRunOnly` to `false` (showing `303 / 303`), lacks a Visualize toggle pill or Pillar bar, and allows Reset to show all 303 problems.
3. `WorkspaceNavbar.tsx` (`<` and `>` Prev/Next buttons) currently iterates over `getAllProblems()` (all 303 problems), allowing navigation onto unready/disabled problems.

## Decisions
- Extract a shared filtering/counting module at `src/lib/problems/problem-filters.ts` backed by `isCatalogProblemReadyToRun`, `isProblemReadyToVisualize`, `matchesProblemSearchQuery`, and `DSA_PILLARS`.
- Keep `/problems` progressive disclosure unchanged: default Visualize ON (8 of 303), Visualize OFF + Ready to Run ON (21 of 303), both OFF (303 of 303, keeping disabled rows visible only there).
- Hard-scope Workspace drawer (`ProblemListDropdown.tsx`) and Workspace Prev/Next navigation (`WorkspaceNavbar.tsx`) strictly to Ready problems (`21` problems: runnable/debugger-ready and/or visualizer-ready — zero unready/disabled items).
- Default Workspace drawer to Visualize ON (`8 / 21`), revealing all `21 / 21` Ready problems when Visualize is toggled OFF, and resetting back to Visualize ON (`8 / 21`) on Reset without ever widening into unready problems.
