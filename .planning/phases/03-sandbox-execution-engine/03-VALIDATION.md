---
phase: 3
slug: 03-sandbox-execution-engine
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-10-16
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property               | Value                                                |
| ---------------------- | ---------------------------------------------------- |
| **Framework**          | bun test (built-in fast test runner)                 |
| **Config file**        | none (bun test natively executes *.test.ts files)    |
| **Quick run command**  | `bun test src/lib/instrumentation/ src/lib/tracker/` |
| **Full suite command** | `bun test`                                           |
| **Estimated runtime**  | ~1-2 seconds                                         |

---

## Sampling Rate

- **After every task commit:** Run `bun test`
- **After every plan wave:** Run `bun test && bun run build`
- **Before `/gsd-verify-work`:** Full suite must be green + zero TypeScript errors
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID  | Plan | Wave | Requirement              | Threat Ref | Secure Behavior                                 | Test Type   | Automated Command                                  | File Exists | Status     |
| -------- | ---- | ---- | ------------------------ | ---------- | ----------------------------------------------- | ----------- | -------------------------------------------------- | ----------- | ---------- |
| 03-01-01 | 01   | 1    | EXEC-03                  | T-03-01    | Safe AST statement & variable transform         | unit        | `bun test src/lib/instrumentation/__tests__/`      | ❌ W0       | ⬜ pending |
| 03-01-02 | 01   | 1    | EXEC-02, FRAME-01        | T-03-02    | Intercept .next mutations, create full snapshot | unit        | `bun test src/lib/tracker/__tests__/`              | ❌ W0       | ⬜ pending |
| 03-02-01 | 02   | 2    | EXEC-01, EXEC-06         | T-03-03    | Web Worker execution isolation                  | integration | `bun test src/lib/worker/__tests__/worker.test.ts` | ❌ W0       | ⬜ pending |
| 03-02-02 | 02   | 2    | EXEC-04, EXEC-05, ERR-01 | T-03-04    | 1000 step cutoff & 2000ms watchdog termination  | integration | `bun test src/lib/worker/__tests__/limits.test.ts` | ❌ W0       | ⬜ pending |
| 03-03-01 | 03   | 3    | EDIT-03, EXEC-06         | —          | Run button & Ctrl+Enter triggers worker         | unit/manual | `bun test && bun run build`                        | ✅          | ⬜ pending |
| 03-03-02 | 03   | 3    | FRAME-01, ERR-01         | —          | Result tab renders summary, frames, errors      | component   | `bun test && bun run build`                        | ✅          | ⬜ pending |

_Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky_

---

## Wave 0 Requirements

- [ ] `bun add @babel/standalone && bun add -d @types/babel__standalone` — install Babel standalone for in-worker AST transformations
- [ ] `src/lib/instrumentation/__tests__/ast-transformer.test.ts` — test stub for Babel AST transform
- [ ] `src/lib/tracker/__tests__/proxy-tracker.test.ts` — test stub for ListNode Proxy & full snapshot recording

---

## Manual-Only Verifications

| Behavior                               | Requirement | Why Manual                        | Test Instructions                                                                                                            |
| -------------------------------------- | ----------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Real browser Web Worker execution      | EXEC-01     | Web Worker environment in browser | Open http://localhost:3000/workspace/linked-list-cycle, click Run, check DevTools console for `[AlgoTrace Execution Frames]` |
| 2000ms Watchdog termination in browser | EXEC-05     | Worker thread kill behavior       | Run `while(true) {}` in editor, verify TimeLimitExceeded banner after 2000ms                                                 |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 5s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-10-16
