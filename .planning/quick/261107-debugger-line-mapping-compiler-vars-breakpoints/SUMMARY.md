# Quick Task 109 Summary: Debugger Line Mapping, Compiler Variables Filtering & Zero-Breakpoint Guard

## Overview
Resolved three critical AST / debugger issues:
1. **Line 1 Comment Injection (Babel Transformer)**: The function entry tracker was inheriting `loc.start.line` from the `FunctionDeclaration`, which includes leading JSDoc comments (`/**` at line 1). Now extracts the line number of the first authentic statement inside the function body (`firstStmtLine`), avoiding comment lines. Synthetic statements inside catch/finally blocks are flagged and excluded.
2. **Compiler Variables Leakage (Runtime Scope)**: Internal Babel/Compiler variables starting with `_` (e.g. `_temp3`) were leaking into local variables and inline evaluation. Filtered out variable names starting with `_` across the Babel AST visitor, variable setters, inline evaluation resolvers, and scope snapshots.
3. **Zero-Breakpoint Guard (Standard Execution Panel & Workspace Navbar)**: For non-visualizable problems, attempting to run debug with zero breakpoints now halts immediately before dispatching to the Web Worker and triggers a toast: `"Please apply at least one breakpoint to debug this code."`. Furthermore, when breakpoints are set, the runtime tracker strictly yields frames for those breakpoint lines.

## Changes Made
- `src/lib/instrumentation/babel-transformer.ts`:
  - In `Function` visitor, determine `firstStmtLine` by inspecting non-trace statements with authentic `loc.start.line`.
  - Skip injecting entry line tracker if the function body is empty.
  - Skip synthetic statements (missing or invalid line numbers).
  - Filter variable declarations, assignments, updates, and function parameters starting with `_`.
- `src/lib/tracker/execution-tracker.ts`:
  - `setVar`: ignores variables starting with `_`.
  - `resolveInlineEvaluation`: excludes variables starting with `_` from targets, assigned vars, and getters.
  - `snapshotVariables`: skips variables starting with `_`.
  - `maybePushFrame`: when breakpoints exist, strictly restricts frame emission to breakpoint lines (or errors). Consolidates duplicate frames on the same breakpoint line.
- `src/lib/store/execution-store.ts`:
  - Added `isProblemNonVisualizable(problem)` helper.
  - In `triggerDebug` and `runDebug`: immediately abort and dispatch `"algotrace:breakpoint-warning"` event if problem is non-visualizable and `breakpoints.length === 0`.
  - Clears `breakpoints: []` on `reset()`.
- `src/types/index.ts`:
  - Added `isVisualizable?: boolean` to `ProblemDef`.
- `src/components/navbar/WorkspaceNavbar.tsx`:
  - Added zero-breakpoint check in `handleDebugClick` for non-visualizable problems.
  - Listens to `"algotrace:breakpoint-warning"` and renders alert `<Toast>`.
- `src/components/visualizer/StandardExecutionPanel.tsx`:
  - Prevents opening `TimeTravelPlayer` if non-visualizable and `breakpoints.length === 0`.
  - Listens to `"algotrace:breakpoint-warning"` and renders alert `<Toast>`.

## Tests Added & Passing
- `src/lib/instrumentation/__tests__/debugger-line-mapping-and-filtering.test.ts` (4/4 pass)
- `src/lib/tracker/__tests__/breakpoint-filtering-compiler-vars.test.ts` (3/3 pass)
- `src/lib/store/__tests__/zero-breakpoint-guard.test.ts` (4/4 pass)
- Full test suite: 560 passed, 0 failed across 79 files.
- TypeScript: 0 errors (`tsc --noEmit`).

