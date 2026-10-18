# Quick Task 28: Fix Contradictory Test Result Status and Web Worker Batch Execution State Leak

**Date:** 2026-10-18  
**Status:** In Progress  

## Context & Objectives
1. **Contradictory Test Result Status Logic:**
   - In `ExecutionResultCard.tsx`, the overall header status was evaluating only `result.validation?.passed` of the single active testcase rather than checking all testcase batch results. If Case 1 passed but Case 2 failed, the header still displayed "Accepted".
   - Update `getExecutionStatus` so the overall status is "Accepted" if and only if all test cases passed (`results.every(r => r.passed === true)`). If any case fails, it must display "Wrong Answer".
2. **Web Worker Batch Execution State Leak:**
   - In `executor.worker.ts`, ensure `problemDef.buildInput` is called with deep-cloned inputs for every test case in the batch loop so that fresh, independent `ListNode` graph instances are generated with no shared object references.
   - Store `actual: sanitizeOutputForClone(...)` on each `BatchTestCaseResult` so clicking secondary case tabs displays the actual returned value rather than falling back to `currentCase?.expected`.
3. **Validator Check in `src/problems/middle-of-linked-list.ts`:**
   - Update `testCases` so `expected` matches LeetCode's serialized suffix format (`[3, 4, 5]`, `[4, 5, 6]`, `[1]`) and supports both `number[]` and `number`.
   - Ensure `validate` properly serializes and compares `actualSuffix` against `expectedSuffix`.

## Tasks
1. Update `ExecutionResultCard.tsx` with all-cases `isAccepted` check, `selectedCaseIdx` sync on prop update, and `batchResult.actual` display.
2. Update `executor.worker.ts` with deep-cloned `buildInput` invocation per test case and `actual` in `BatchTestCaseResult`.
3. Update `src/problems/middle-of-linked-list.ts` with serialized `expected` test cases and robust validator logic.
4. Add comprehensive unit tests in `src/lib/worker/__tests__/batch-isolation.test.ts` and verify with `bun test` and `bun x tsc --noEmit`.
