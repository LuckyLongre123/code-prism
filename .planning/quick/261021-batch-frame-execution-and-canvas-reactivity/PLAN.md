---
task: 261021-bfe
title: "Batch Frame Execution, Instant Debug Case Switching, and Canvas Reactivity Fix"
date: "2026-10-21"
status: "complete"
---

# Quick Task 49: Batch Frame Execution, Instant Case Switching, and Canvas Reactivity

## Goal

Architecturally refactor the execution engine and visualizer so that:

1. Web Worker generates full frames for ALL test cases in a single batch pass, returning `framesMap: Record<string, Frame[]>`.
2. Switching test cases in the visualizer/debugger swaps frames instantaneously from `framesMap` without re-running the worker or hitting rate limits.
3. React Flow canvas immediately reflects Step 0 of the newly selected testcase with fresh layout and zero stale node caching.
4. Fatal compilation/syntax/TLE errors force the Result tab, while per-testcase runtime errors are captured as debuggable error frames.

## Proposed Changes

1. `src/lib/worker/executor.worker.ts`:
   - Iterate through `allTestCases` to execute and record full frames for every testcase using independent `ExecutionTracker` instances and deep-cloned inputs.
   - Capture per-case runtime errors as error frames in each test case's frame list.
   - Return `framesMap: Record<string, Frame[]>` along with `frames` (for active case).
2. `src/lib/store/execution-store.ts`:
   - Add `framesMap: Record<string, Frame[]>` to `ExecutionStore`.
   - Update `runExecution` and `runDebug` to store `framesMap`.
   - In `setActiveTestCaseIndex`: immediately swap `frames = state.framesMap[targetCase.id] ?? []`, reset `currentStep = 0`, and remove the secondary `runDebug()` worker dispatch.
3. `src/components/visualizer/LinkedListVisualizer.tsx`:
   - Provide a unique key to `<ReactFlow key={activeTestCase?.id ?? activeCaseIndex}>` and deeply sync `nodes` / `edges` on case switch to step 0.
   - Ensure `fitView` triggers cleanly on case transition.
4. Verification:
   - Run `bun test` to ensure all tests pass.
   - Add/update tests verifying `framesMap` generation, instant case switching without re-run, and runtime error frames.
