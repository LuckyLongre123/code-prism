---
id: 261013-crr
slug: coderabbit-architecture-ui-refactor
date: 2026-10-13
status: complete
description: Critical Architecture & UI Refactor addressing CodeRabbit review feedback for theme synchronization and execution engine logic
---

# Quick Task: CodeRabbit Architecture & UI Refactor

## Objective

Address CodeRabbit review feedback for theme synchronization, semantic styling, and execution engine contracts to ensure v2 scalability:

1. **Theme & UI (Dynamic Colors & Hydration)**:
   - Map LeetCode dark mode colors and light mode equivalents to CSS variables under `.dark` and `:root` in `src/app/globals.css`.
   - Refactor `src/app/page.tsx`, `CategoryFilter.tsx`, `ProblemTable.tsx`, `Navbar.tsx`, `WorkspaceContent.tsx`, and `VisualizerMount.tsx` to use semantic Tailwind classes (`bg-background`, `text-foreground`, `bg-panel`, `border-border`, etc.) instead of hardcoded hex codes.
   - Create `src/lib/store/theme-store.ts` (Zustand with localStorage persistence) and synchronize state with the `document.documentElement.classList` on hydration via `useEffect` in `Navbar.tsx` to prevent tab-sync and reload mismatches.
2. **Core Execution & Types Refactor (5 Architectural Flaws)**:
   - **TS Transpilation**: Document Babel AST stripping TypeScript types before `Function()` evaluation in worker.
   - **Frame Shape**: Define `NodeData` and standardize `Frame` with `nodes: Record<string, NodeData>` for O(1) lookups, documenting full snapshots for v1 (no delta reconstruction).
   - **Function Invocation**: Document worker wrapper explicit invocation contract: `const solve = ...; return solve(...inputs);`.
   - **Main Thread Timeout**: Document Main Thread `setTimeout` managing `worker.terminate()` and dispatching Timeout Error.
   - **Implicit Graph Inputs**: Refactor `ProblemDef.buildInput` to return a `ProblemInput` discriminated union (`type: 'explicit' | 'implicit'`). Update existing configs and add `happy-number.ts` as canonical implicit problem.
3. **Documentation**:
   - Update `PRD.md`, `.planning/PROJECT.md`, and `GEMINI.md`.

## Execution Steps

- Task 1: Create `src/lib/store/theme-store.ts` and update `src/app/globals.css` with semantic variables.
- Task 2: Refactor UI components to semantic classes and implement theme synchronization with `useEffect`.
- Task 3: Refactor `src/types/index.ts` with `NodeData`, standardized `Frame`, `ProblemInput` discriminated union, and updated `ProblemDef`.
- Task 4: Update problem configs (`linked-list-cycle`, `middle-of-linked-list`, `reorder-list`) with `buildInput` and create `happy-number.ts`.
- Task 5: Update `PRD.md`, `.planning/PROJECT.md`, and `GEMINI.md` documenting the 5 execution architecture contracts.
- Task 6: Validate with `bun run lint`, `bun x tsc --noEmit`, and `bun run build`. Create `SUMMARY.md` and update `STATE.md`.
