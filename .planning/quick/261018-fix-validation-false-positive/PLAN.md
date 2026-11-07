# Quick Task 39: Fix Critical False-Positive Validation Bug — Plan

## Goal

Eliminate any possibility of mismatched actual vs. expected outputs evaluating to 'Passed' (or loose string coercion such as `"false"` evaluating to truthy) across problem validators, the Web Worker batch evaluation loop, and the UI status header/case tabs.

## Tasks

### Task 1: Audit and Enforce Strict Validation in Problem Definitions

- In `src/problems/linked-list-cycle.ts`, `src/problems/happy-number.ts`, `src/problems/middle-of-linked-list.ts`, `src/problems/reorder-list.ts`, and `src/problems/_template.ts`:
  - Ensure `validate` strictly compares primitives using triple equals (`===`) and enforces boolean types (`typeof result === 'boolean' && result === expected`).
  - Guarantee `passed` is explicitly a strict boolean `=== true`.
  - Ensure `actual` is preserved in its genuine typed form (not prematurely stringified).

### Task 2: Worker Evaluation Strictness & Coercion Prevention

- In `src/lib/worker/executor.worker.ts`:
  - Implement and export `extractStrictBooleanPassed(val: unknown): boolean` that explicitly rejects truthy string coercions (like `"false"`, `0`, `'0'`, `null`, `undefined`) and only returns `true` when `passed === true`.
  - Apply `extractStrictBooleanPassed` to both active validation and the batch validation loop.
  - Ensure `passedCount` only increments on `isPassed === true`.
  - Populate `batchResults` with explicit boolean `passed: isPassed === true`.
  - Ensure `actual` is populated with the true output (or structured node suffix/values) without loss of type fidelity.

### Task 3: UI Strict Rendering in ExecutionResultCard

- In `src/components/visualizer/ExecutionResultCard.tsx`:
  - In `getExecutionStatus`:
    - Check if `passedCount !== totalCount` or if ANY result in `batchResults` has `r.passed !== true`, immediately return `'Wrong Answer'`.
    - Only return `'Accepted'` if all results strictly evaluate to `r.passed === true`.
  - In case tabs:
    - Check `isPassed === true` for checkmark and `isPassed === false` for cross icon.
  - In output rendering:
    - Ensure `isOutputMismatch` is triggered if status is `'Wrong Answer'` or if the selected case did not strictly pass (`isPassed !== true`).

### Task 4: Unit Testing & Verification

- Add comprehensive test cases in `src/lib/worker/__tests__/strict-validation.test.ts`:
  - Test string coercion protection (e.g. returning `"false"` when `expected: false` must fail).
  - Test batch validation failing when ANY testcase fails.
  - Test `extractStrictBooleanPassed` behavior.
  - Run `bun test`, `bun x tsc --noEmit`, and `bun run build`.
