---
phase: 03-sandbox-execution-engine
plan: 01
subsystem: execution-engine
tags: [babel, ast, proxy, linked-list, snapshots, instrumentation]

# Dependency graph
requires:
  - phase: 02-workspace-shell-static-visualizer
    provides: ListNode data structures and workspace contracts
provides:
  - AST code transformation with Babel typescript preset and __trace injection
  - JavaScript Proxy wrapper for ListNode mutation and pointer interception
  - ExecutionTracker recording full immutable snapshots (Record<string, NodeData>) with 1000 step limit
affects: [03-02-PLAN, 03-03-PLAN, 04-time-travel-player]

# Tech tracking
tech-stack:
  added: ["@babel/standalone", "@types/babel__standalone"]
  patterns:
    [
      Babel AST visitor instrumentation,
      Proxy property trap interception,
      full immutable snapshot graph capture,
    ]

key-files:
  created:
    - src/lib/instrumentation/babel-transformer.ts
    - src/lib/instrumentation/__tests__/ast-transformer.test.ts
    - src/lib/tracker/proxy-node.ts
    - src/lib/tracker/execution-tracker.ts
    - src/lib/tracker/__tests__/proxy-tracker.test.ts
  modified:
    - package.json
    - bun.lock

key-decisions:
  - "Used parenthesizedExpression around loop/if conditions to cleanly group __trace.line(n) && (cond) expressions"
  - "Bypassed setVar wrapping for MemberExpression assignments (curr.next = prev) so the Proxy handler cleanly isolates mutation events"
  - "Enforced strict MAX_FRAMES = 1000 cutoff by ensuring total frames including the StepLimitExceeded error frame does not exceed 1000"

patterns-established:
  - "Proxy interception: ListNode proxies trap .next mutations and record previous/next node IDs into the tracker"
  - "Full snapshot immutability: each frame stores a cloned Record<string, NodeData> map for O(1) time-travel lookups"

requirements-completed: [EXEC-02, EXEC-03, FRAME-01, FRAME-02]

# Metrics
duration: 18min
completed: 2026-10-18
---

# Phase 3 Plan 01: AST Instrumentation & Proxy Tracker Summary

**Babel AST transformer for TypeScript stripping and \__trace injection, ListNode Proxy mutation interception, and full-snapshot ExecutionTracker with hard 1000-step limit.**

## Performance

- **Duration:** 18 min
- **Started:** 2026-10-18T07:35:00Z
- **Completed:** 2026-10-18T07:53:00Z
- **Tasks:** 3
- **Files modified:** 7

## Accomplishments

- Babel AST transformer compiles user TypeScript/JavaScript code, strips type annotations, inserts statement and condition tracking hooks (`__trace.line`), tracks variable assignments (`__trace.setVar`), and generates a dynamic invocation wrapper.
- JavaScript Proxy intercepts `.next` mutations on `ListNode` instances without mutating raw objects during initial graph construction.
- `ExecutionTracker` captures immutable full snapshot frames (`Record<string, NodeData>`) with O(1) lookup speed for each step and enforces a strict 1000-step cutoff with `StepLimitExceeded` error reporting.
- 100% test pass rate across 19 unit tests and 64 test assertions in `ast-transformer.test.ts` and `proxy-tracker.test.ts`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Install Babel dependencies and establish unit test harness** - `f429632` (test)
2. **Tasks 2 & 3: Implement Babel AST transformer, Proxy node, and full snapshot ExecutionTracker** - `e2a30d0` (feat)
3. **Review Refinement: Compound assignments, update expressions, exported functions, and runtime nodes** - `44fb260` (fix)
4. **Node Shape Validation: Strengthen isListNodeLike to reject arbitrary objects** - `3acd15a` (fix)

## Files Created/Modified

- `src/lib/instrumentation/babel-transformer.ts` - Babel visitor plugin and `transformUserCode` entry function
- `src/lib/instrumentation/__tests__/ast-transformer.test.ts` - Comprehensive unit test suite for AST transformer
- `src/lib/tracker/proxy-node.ts` - `createNodeProxy`, `wrapLinkedList`, `isProxyNode`, `isListNodeLike`, and symbol definitions
- `src/lib/tracker/execution-tracker.ts` - `ExecutionTracker` with full snapshot recording and step limit enforcement
- `src/lib/tracker/__tests__/proxy-tracker.test.ts` - Unit test suite for Proxy interception and full snapshot capture
- `package.json` / `bun.lock` - Added `@babel/standalone` and `@types/babel__standalone`

## Decisions Made

- Wrapped conditions in `parenthesizedExpression` to maintain clean AST grouping for logical AND line evaluation.
- Member expression writes (`curr.next = ...`) are excluded from `setVar` wrapping to prevent duplicate events, allowing `proxy-node`'s `set` trap to handle pointer mutations exclusively.
- `wrapLinkedList` creates all proxies before linking `next` references, preventing circular iteration errors during initialization.
- Validated `isListNodeLike` against primitive `val` and object/null `next` to prevent false positive node tracking on non-node objects.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Two-pass proxy linking in wrapLinkedList**

- **Found during:** Task 3 verification
- **Issue:** Rewiring `proxy.next = nextProxy` during traversal caused `curr.next` to become a Proxy object during the loop, breaking `visited.get(curr)` lookups.
- **Fix:** Switched to storing raw-to-proxy array pairs and updating `raw.next` directly before returning the head proxy.
- **Files modified:** `src/lib/tracker/proxy-node.ts`
- **Verification:** `proxy-tracker.test.ts` passes with cycle-free and cyclic lists.
- **Committed in:** `e2a30d0`

**2. [Rule 1 - Bug] Exact MAX_FRAMES 1000 limit enforcement**

- **Found during:** Task 3 verification
- **Issue:** Tracker produced 1002 frames when adding the error frame at `stepCount >= MAX_FRAMES`.
- **Fix:** Triggered limit check at `this.frames.length >= MAX_FRAMES - 1` so the resulting error frame is exactly the 1000th frame.
- **Files modified:** `src/lib/tracker/execution-tracker.ts`
- **Verification:** Unit test confirms `frames.length <= MAX_FRAMES`.
- **Committed in:** `e2a30d0`

**3. [Rule 1 - Bug] False positive object recognition in isListNodeLike**

- **Found during:** Code review
- **Issue:** Permissive `'val' in val || 'next' in val` check matched arbitrary objects that were not list nodes.
- **Fix:** Added validation verifying `val` is a primitive and `next` is null, undefined, or an object.
- **Files modified:** `src/lib/tracker/proxy-node.ts`
- **Verification:** Unit test confirms rejection of non-node objects and acceptance of valid nodes.
- **Committed in:** `3acd15a`

---

**Total deviations:** 2 auto-fixed (both Rule 1 bugs).
**Impact on plan:** Zero scope creep; guaranteed adherence to strict contracts.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for Plan 03-02 (`03-02-PLAN.md`): Web Worker sandbox executor (`executor.worker.ts`), worker manager with 2000ms watchdog timeout, and message passing protocol.

---

_Phase: 03-sandbox-execution-engine_
_Completed: 2026-10-18_
