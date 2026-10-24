# Phase 06: Plan 01 Summary — Sandbox Engine Foundations: Deterministic 10M Op TLE & Stdout Interception

**Plan:** 06-01  
**Wave:** 1  
**Status:** Complete  
**Requirements Addressed:** `ERR-01`, `FRAME-01`, `FRAME-02`  

---

## What Was Built

1. **Deterministic Operation-Count TLE (`src/lib/instrumentation/babel-transformer.ts`):**
   - Injected `var __opCount = 0;` at the dynamic sandbox wrapper level.
   - Inserted `createOpGuard()` checking `if (++__opCount > 10000000) throw new Error('Time Limit Exceeded: Execution exceeded 10,000,000 operations without terminating');` into all loops (`WhileStatement`, `DoWhileStatement`, `ForStatement`, `ForInStatement`, `ForOfStatement`) and functions (`FunctionDeclaration`, `FunctionExpression`, `ArrowFunctionExpression`).
   - Automatically normalized single-statement loops without braces into `BlockStatement` wrapping the op guard and statement.
   - Handled concise arrow expressions (`() => expr`) cleanly without AST corruption.
   - Marked injected nodes with `__algoTraceVisited` and `__algoTraceOpGuard` to prevent recursive re-instrumentation.

2. **Web Worker Stdout Interception & Cycle-Safe Serialization (`src/lib/worker/executor.worker.ts`, `src/lib/tracker/execution-tracker.ts`):**
   - Intercepted `console.log`, `console.warn`, and `console.error` during user code execution, restoring originals in a `finally` block.
   - Implemented `serializeArg(arg, visited = new WeakSet())` with cycle-safe formatting for `ListNode` instances (`ListNode { val: 2, next: -> 3 }` or `-> [Circular]`), arrays, and objects.
   - Capped stdout volume at 100 lines (500 chars/line) with a truncation note `[... stdout truncated: 100 lines limit reached]`.
   - Exposed `stdout?: string[]` on `ExecuteResponse`, `BatchTestCaseResult`, and step-level `Frame.stdout`.
   - Attached buffered pending stdout to the corresponding frame upon emit in `ExecutionTracker.recordFrame`.

3. **Deterministic TLE Error Diagnosis (`src/lib/worker/error-translator.ts`):**
   - Updated `translateRuntimeError` to catch `'Time Limit Exceeded'` alongside watchdog timeouts, returning helpful diagnostic hints explaining the 10,000,000 operations ceiling.

---

## Verification

- **Automated Tests:**
  - `src/lib/instrumentation/__tests__/babel-tle.test.ts` (5 passing tests).
  - `src/lib/worker/__tests__/stdout-capture.test.ts` (4 passing tests).
  - Full test suite: 189 passing tests across 36 files (`bun test`).
