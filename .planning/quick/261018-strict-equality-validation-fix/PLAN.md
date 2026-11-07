# Quick Plan: Strict Equality Validation Fix

Eliminate false positive testcase passes where falsy values (like `null` or `undefined`) loosely pass for `false`.

## Root Causes Identified

1. `src/problems/happy-number.ts`: Line 105 used `Boolean(result) === Boolean(context.testCase.expected)`. When `result` was `null` and `expected` was `false`, `Boolean(null)` coerced to `false`, causing `false === false` to pass. Also coerced `actual` to `Boolean(result)`.
2. `src/problems/linked-list-cycle.ts`: Line 127 used `Boolean(result) === Boolean(context.testCase.expected)`. Same loose coercion bug.
3. `src/problems/middle-of-linked-list.ts`: Did not verify that `result` is a valid non-null node object before extracting suffix.
4. `src/problems/_template.ts`: Fallback validation should enforce strict type equality.
5. `src/lib/worker/executor.worker.ts`: Passed `activeTestCase.input` as `originalInput` instead of the explicit `proxiedHead`, and lacked engine-level strict type matching guard.

## Tasks

1. Update `src/problems/happy-number.ts` with strict equality (`typeof result === 'boolean' && result === expected`) and raw `actual: result`.
2. Update `src/problems/linked-list-cycle.ts` with strict equality (`typeof result === 'boolean' && result === expected`) and raw `actual: result`.
3. Update `src/problems/middle-of-linked-list.ts` to reject null/non-node outputs.
4. Update `src/problems/_template.ts` with strict type validation.
5. Update `src/lib/worker/executor.worker.ts` with engine-level strict type matching and correct `originalInput: proxiedHead`.
6. Update `.planning/templates/ADD_PROBLEM_PROMPT.md` documentation.
7. Add unit tests in `src/lib/worker/__tests__/strict-validation.test.ts` verifying that returning `null`, `undefined`, or `0` for boolean problems strictly fails.

## Verification

- `bun test`: All test suites pass.
- `bun x tsc --noEmit`: 0 errors.
