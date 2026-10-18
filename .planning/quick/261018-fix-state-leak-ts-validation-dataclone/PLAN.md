# Quick Plan: Fix Workspace State Leaking, Pre-run TypeScript Validation, and Web Worker DataCloneError

Fix Workspace state leaking, enforce pre-run TypeScript validation, and prevent Web Worker DataCloneError.

## Proposed Changes

1. **State Reset on Navigation**:
   - Add `reset()` action to `useExecutionStore` clearing `frames`, `executionResult`, setting `activeTestCaseIndex: 0`, and setting `activeTab: 'testcase'`.
   - Add a `useEffect` in `src/app/workspace/[id]/WorkspaceContent.tsx` listening to `problem.id` that triggers `reset()`.

2. **Pre-run TypeScript Validation**:
   - In `runExecution` in `src/lib/store/execution-store.ts`, check for active TypeScript errors using `monaco.editor.getModelMarkers()`.
   - If critical TS errors exist, abort execution before posting to Web Worker.
   - Set `CompilationError` on `executionResult` and switch `activeTab` to `'result'`.
   - Update `ExecutionResultCard.tsx` to display bold red `Compilation Error` header and formatted TS compiler diagnostics in the error container.

3. **Prevent Web Worker DataCloneError**:
   - Implement `safeSanitizePayload()` in `src/lib/worker/executor.worker.ts` using `JSON.parse(JSON.stringify(payload, replacer))` to recursively replace function references with serializable descriptors, convert symbols/bigints, and sanitize all output values and frames before calling `self.postMessage()`.

## Verification Plan

- `bun test`: All 35 tests across 6 files pass.
- `bun x tsc --noEmit`: 0 TypeScript compiler errors.
- `bun run build`: Next.js Turbopack production build succeeds.
