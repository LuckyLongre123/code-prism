---
status: complete
date: 2026-10-30
slug: call-stack-visualizer
description: "FEATURE: IMPLEMENT DYNAMIC CALL STACK TRACKING IN EXECUTION ENGINE"
---

# Quick Task Summary: Draggable Global Call Stack Visualizer & Dynamic AST Tracking

## Objective

Implement dynamic JavaScript call stack simulation in AlgoTrace's execution engine via Babel AST instrumentation, Web Worker sandbox tracking, and rich UI visualization in `CallStackPanel.tsx` with recursion protection, caller line numbers, and consecutive frame collapsing.

## Completed Changes

### 1. AST Instrumentation & Safety Guards (`src/lib/instrumentation/babel-transformer.ts`)

- **AST Safety Guard (Patch 1)**: In `resolveFunctionName`, explicitly checks `!computed` on `ObjectProperty`, `MemberExpression`, `ObjectMethod`, and `ClassMethod` to prevent compiler crashes on dynamic keys. Safely infers names from identifiers, variable declarators, and falls back to `'<anonymous>'`.
- **Async Guard (Patch 2)**: Rejects `async` functions, generator functions, and `await` expressions during AST transformation via `TransformError`. Shadows `setTimeout` and `setInterval` in the user code wrapper to reject async timer APIs.
- **Dynamic Call Stack Tracing**: Injects `__trace.pushFrame(fnName)` at function entry and `__trace.popFrame()` in `finally`.
- **Error Unwinding Preservation (Requirement 1)**: Wraps function bodies in `try...catch...finally` where the `catch` clause invokes `__trace.recordErrorStack(__err)` before re-throwing, ensuring the complete call stack is snapshotted at the exact moment of failure before `finally` blocks pop the frames.

### 2. Execution Tracker & Protection Watchdogs (`src/lib/tracker/execution-tracker.ts`)

- **Rich Stack Data (Requirement 2)**: Stores `callStack: CallStackFrame[]` with `{ name: string; callerLine: number }` capturing the line number from which the call occurred.
- **Loop Protection (Patch 3)**: Added `MAX_OP_WATCHDOG = 50000` alongside `MAX_STACK_DEPTH = 1000` to prevent runaway while-loops and infinite recursion.
- **OOM Protection (Requirement 4)**: Enforces `MAX_STACK_DEPTH = 1000` in `pushFrame()`, throwing `RangeError: Maximum call stack size of 1000 exceeded`.
- **Memory Optimization (Patch 4)**: Implemented `snapshotCallStack()` with a 50-frame threshold to prevent O(N) GC thrashing on deep recursion while preserving base and top frames.
- **Error Translation (`src/lib/worker/error-translator.ts`)**: Mapped `RangeError` / `Maximum call stack size` into a user-friendly `StackOverflowError` with line number and recursion hints.

### 3. Call Stack Panel UI (`src/components/workspace/CallStackPanel.tsx`)

- **Consecutive Frame Collapsing (Patch 5)**: Groups consecutive identical parent frames into a single DOM element with a badge (e.g. `'dfs() × 49 frames'`) to prevent DOM lag on deep recursion.
- **Two-Tier Hierarchy & Live Display**:
  - **Top Frame**: Active executing function showing live `currentLine`, step count, status badge (`Active` or `Error`), and runtime error messages.
  - **Suspended Parent Frames**: Reversed from newest caller to oldest caller showing `callerLine` and suspended status.
  - **Global Context**: `<global>` at the bottom anchored at `Line 1`.
  - **Counter**: Total stack frames count badge in header reflecting true recursion depth.

### 4. Unit Test Suite (`src/components/workspace/__tests__/call-stack-panel.test.ts`)

- Added 10 new tests for:
  - Caller line tracking in `pushFrame` and `popFrame`.
  - `MAX_STACK_DEPTH = 1000` throwing `RangeError`.
  - StackOverflow error translation.
  - Error stack preservation before `finally` unwinding.
  - Snapshot call stack capping.
  - `MAX_OP_WATCHDOG = 50000` limit.
  - Consecutive frame collapsing.
  - AST async guard and computed property safety.

## Verification

- `node node_modules/typescript/bin/tsc --noEmit`: 0 errors.
- `bun test`: All 305 tests across 55 test files passing (0 failures).
