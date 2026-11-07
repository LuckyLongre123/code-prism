---
phase: 03-sandbox-execution-engine
plan: 02
subsystem: execution-engine
tags: [web-worker, sandbox, error-translator, watchdog, timeout]

# Dependency graph
requires:
  - phase: 03-sandbox-execution-engine
    plan: 01
    provides: AST instrumentation pipeline and ListNode Proxy execution tracker
provides:
  - Background Web Worker sandbox executor (executor.worker.ts)
  - Main-thread authoritative 2000ms watchdog client (executor-client.ts)
  - Cross-browser friendly error translator (error-translator.ts)
  - Multi-testcase batch validation protocol
affects: [03-03-PLAN, 04-time-travel-player]

# Tech tracking
tech-stack:
  added: []
  patterns:
    [
      Web Worker postMessage protocol,
      authoritative setTimeout watchdog,
      cross-browser error regex translation,
      batch execution,
    ]

key-files:
  created:
    - src/lib/worker/error-translator.ts
    - src/lib/worker/executor.worker.ts
    - src/lib/worker/executor-client.ts
    - src/lib/worker/__tests__/worker.test.ts
    - src/lib/worker/__tests__/limits.test.ts
    - src/lib/tracker/index.ts
  modified: []

key-decisions:
  - "Cross-browser null dereference detection handles V8 ('Cannot read properties of null'), JSC/Bun ('null is not an object'), and Gecko ('null has no properties')"
  - "Prioritized lastExecutedLine over JSC/Bun native error.line property so error diagnostic points to user algorithm line"
  - "Decoupled executeSandbox so worker logic executes seamlessly in native browser Worker and test runner environments without DOM mocks"

patterns-established:
  - "Watchdog supervision: main thread owns setTimeout(2000), calls worker.terminate() on timeout, and spawns clean replacement on next run"
  - "Dual execution: active testcase records full visual Frame[] history while secondary testcases run via fast tracker for pass/fail batch metrics"

requirements-completed: [EXEC-01, EXEC-04, EXEC-05, EXEC-06, ERR-01]

# Metrics
duration: 15min
completed: 2026-10-18
---

# Phase 3 Plan 02: Web Worker Sandbox & Watchdog Supervisor Summary

**Web Worker sandbox execution engine with authoritative 2000ms watchdog timer, friendly error translation, and batch testcase validation.**

## Performance

- **Duration:** 15 min
- **Started:** 2026-10-18T08:05:00Z
- **Completed:** 2026-10-18T08:20:00Z
- **Tasks:** 3
- **Files modified:** 6

## Accomplishments

- Implemented `executor.worker.ts` executing untrusted user code in a dedicated Web Worker sandbox off the main UI thread.
- Created `error-translator.ts` mapping raw exceptions across V8, WebKit/Bun, and Firefox into clear diagnostic explanations with line numbers and actionable hints.
- Created `executor-client.ts` maintaining a singleton worker reference and enforcing an authoritative 2000ms watchdog timer that forcibly terminates unresponsive workers on CPU lockups.
- Implemented batch testcase validation (D-06) validating all testcases for a problem while capturing visual frames for the active case.
- 100% test pass rate across 8 integration tests in `worker.test.ts` and `limits.test.ts`.

## Task Commits

Each task was committed atomically:

1. **Tasks 1, 2 & 3: Web Worker sandbox, error translator, and watchdog client** - `bb5f0e3` (feat)

## Files Created/Modified

- `src/lib/worker/error-translator.ts` - Diagnostics translator for NullPointerError, StepLimitExceeded, TimeLimitExceeded, and SyntaxError
- `src/lib/worker/executor.worker.ts` - Web Worker message handler, AST execution sandbox, and batch validation
- `src/lib/worker/executor-client.ts` - Main-thread execution supervisor and 2000ms watchdog timer
- `src/lib/worker/__tests__/worker.test.ts` - Worker execution integration tests
- `src/lib/worker/__tests__/limits.test.ts` - Error translation and step/time limit tests
- `src/lib/tracker/index.ts` - Tracker domain barrel export

## Decisions Made

- Decoupled `executeSandbox` function in `executor.worker.ts` so it can be called directly in testing environments (Bun test runner) without requiring a browser DOM Worker polyfill, while still listening on `self.addEventListener('message')` in Web Worker contexts.
- Added multi-engine error regexes so errors generated in Safari/JSC, Chrome/V8, and Firefox all produce consistent, helpful `NullPointerError` messages.
- Prioritized `lastExecutedLine` from the AlgoTrace tracker over JavaScriptCore's built-in `error.line` property on error objects.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Cross-browser error message format mismatch**

- **Found during:** Task 2 verification
- **Issue:** WebKit/Bun throws `"null is not an object"` rather than V8's `"Cannot read properties of null"`, causing null-dereference errors to be categorized as generic RuntimeError.
- **Fix:** Added regex matching `/(null|undefined) is not an object/i` and Gecko patterns in `error-translator.ts`.
- **Files modified:** `src/lib/worker/error-translator.ts`
- **Verification:** `worker.test.ts` and `limits.test.ts` pass with 100% assertions.
- **Committed in:** `bb5f0e3`

**2. [Rule 1 - Bug] Native error.line precedence in JSC**

- **Found during:** Task 1 verification
- **Issue:** In Bun/JSC, `Error` objects have a native `.line` property indicating the test file line where `new TypeError` was called, overriding the passed `lastExecutedLine`.
- **Fix:** Prioritized `lastExecutedLine ?? (error as any)?.line`.
- **Files modified:** `src/lib/worker/error-translator.ts`
- **Verification:** Line mapping tests in `limits.test.ts` pass.
- **Committed in:** `bb5f0e3`

---

**Total deviations:** 2 auto-fixed (both Rule 1 bugs).
**Impact on plan:** High value for cross-browser stability; zero scope creep.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for Plan 03-03 (`03-03-PLAN.md`): Wire Execution Engine to Zustand store (`useDebuggerStore`) and UI Action Bar (Run button, loading indicator, execution status feedback, console logging).

---

_Phase: 03-sandbox-execution-engine_
_Completed: 2026-10-18_
