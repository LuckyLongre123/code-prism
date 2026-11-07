---
id: 261013-crr
slug: coderabbit-architecture-ui-refactor
date: 2026-10-13
status: complete
description: Critical Architecture & UI Refactor addressing CodeRabbit review feedback for theme synchronization and execution engine logic
---

# Quick Task Summary: CodeRabbit Architecture & UI Refactor

## What Was Done

### Part 1: UI & Theme Fixes (Dynamic Colors & Hydration)

1. **Semantic CSS Custom Properties (`src/app/globals.css`)**:
   - Mapped dark mode colors (`#1A1A1A`, `#262626`, `#303030`, `#EFF1F6`, `#8A8A8A`) to CSS variables under `.dark` and `html.dark`.
   - Defined proper light mode equivalents under `:root`.
   - Bound semantic utility colors in `@theme` (`--color-background`, `--color-foreground`, `--color-panel`, `--color-panel-border`, `--color-panel-hover`, `--color-border`, `--color-primary`, `--color-muted`, `--color-card`, `--color-easy`, `--color-medium`, `--color-hard`).

2. **Semantic Class Refactoring**:
   - Refactored `src/app/page.tsx`, `CategoryFilter.tsx`, `ProblemTable.tsx`, `Navbar.tsx`, `WorkspaceContent.tsx`, and `VisualizerMount.tsx` to use semantic classes (`bg-background`, `text-foreground`, `bg-panel`, `border-border`, `bg-panel-border`, `hover:bg-panel-hover`, `text-muted`, `text-easy`, `text-medium`, `text-hard`) eliminating hardcoded hex strings.

3. **Zustand Theme Store & Hydration Sync (`src/lib/store/theme-store.ts`, `Navbar.tsx`)**:
   - Created `useThemeStore` with Zustand `persist` middleware storing theme preference in localStorage (`algotrace-theme-store`).
   - In `Navbar.tsx`, synchronized state with `<html className="dark|light">` via `useEffect`.
   - Added cross-tab storage event listeners to ensure theme synchronization across all active browser windows.
   - Employed `useSyncExternalStore` for client hydration detection, eliminating React 19 `react-hooks/set-state-in-effect` errors.

### Part 2: Core Execution & Types Refactor (5 Architectural Flaws)

1. **TS Transpilation Pipeline**:
   - Documented in `PRD.md`, `.planning/PROJECT.md`, and `GEMINI.md` that `@babel/standalone` with the `typescript` preset MUST transpile and strip all TypeScript annotations and type syntax before passing the code string to the Web Worker's execution wrapper / `Function` constructor.

2. **Standardized Frame Shape & Full Snapshots**:
   - Defined `NodeData` in `src/types/index.ts` (`{ id: string; value: number; nextId: string | null }`).
   - Standardized `Frame` with `nodes: Record<string, NodeData>` for O(1) lookups during graph render & pointer badge alignment.
   - Explicitly mandated that for v1, full snapshots are stored per frame (no delta reconstruction) to ensure reliable scrubbing and prevent time-travel desynchronization bugs.

3. **Function Invocation Contract**:
   - Standardized the dynamic execution wrapper inside the worker:
     ```js
     const solve = (function () {
       /* instrumented user code */
     })();
     return solve(...inputs);
     ```

4. **Main Thread Timeout Management**:
   - Formally assigned `setTimeout` lifecycle management to the Main Thread (`MAX_EXECUTION_TIME = 2000ms`).
   - If the timer expires, the Main Thread terminates the worker (`worker.terminate()`), clears the loading state, and dispatches the 'Timeout Error' to the UI directly.

5. **Implicit Graph Inputs & Discriminated Union**:
   - Refactored `ProblemInput` into a discriminated union:
     ```ts
     export type ProblemInput =
       | { type: "explicit"; head: ListNode | null }
       | { type: "implicit"; getNext: (value: any) => any; initialValue: any };
     ```
   - Added `buildInput: (testCaseInput: TInput) => ProblemInput` to `ProblemDef`.
   - Updated existing linked list problems (`linked-list-cycle`, `middle-of-linked-list`, `reorder-list`) to provide `buildInput`.
   - Created `src/problems/happy-number.ts` (LeetCode 202) utilizing `{ type: 'implicit', getNext: ..., initialValue: ... }` as the canonical implementation.
   - Updated `src/problems/registry.ts` with `happyNumber`.

## Verification

- `bun run lint`: 0 errors, 0 warnings.
- `bun x tsc --noEmit`: 0 errors.
- `bun run build`: Next.js Turbopack compiled and pre-rendered all 9 static paths successfully.
