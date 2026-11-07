---
phase: 6
slug: 06-polish-variables-panel-error-ux
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-10-24
---

# Phase 6 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution of Phase 6: Polish, Variables Panel & Error UX.

---

## Test Infrastructure

| Property               | Value                                                                   |
| ---------------------- | ----------------------------------------------------------------------- |
| **Framework**          | Bun Test runner (`bun test`)                                            |
| **Config file**        | `bunfig.toml` / native `bun test`                                       |
| **Quick run command**  | `bun test src/lib/worker/__tests__/ src/lib/instrumentation/__tests__/` |
| **Full suite command** | `bun test`                                                              |
| **Estimated runtime**  | ~2.0 seconds (180+ tests)                                               |

---

## Sampling Rate

- **After every task commit:** Run targeted unit/integration tests (`bun test <modified-test-file>`)
- **After every plan wave:** Run `bun test`
- **Before `/gsd-verify-work`:** Full suite must be green (180+ passing, 0 failing)
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID  | Plan | Wave | Requirement              | Threat Ref | Secure Behavior                                 | Test Type | Automated Command                                                             | File Exists | Status     |
| -------- | ---- | ---- | ------------------------ | ---------- | ----------------------------------------------- | --------- | ----------------------------------------------------------------------------- | ----------- | ---------- |
| 06-01-01 | 01   | 1    | TLE-01                   | T-06-01    | Prevent CPU denial of service                   | unit      | `bun test src/lib/instrumentation/__tests__/babel-tle.test.ts`                | ❌ W0       | ⬜ pending |
| 06-01-02 | 01   | 1    | OUT-01                   | T-06-02    | Prevent memory exhaustion from unbounded stdout | unit      | `bun test src/lib/worker/__tests__/stdout-capture.test.ts`                    | ❌ W0       | ⬜ pending |
| 06-02-01 | 02   | 1    | VARS-01                  | —          | N/A                                             | component | `bun test src/components/workspace/__tests__/variables-panel.test.tsx`        | ❌ W0       | ⬜ pending |
| 06-02-02 | 02   | 1    | VARS-02                  | —          | N/A                                             | component | `bun test src/components/visualizer/__tests__/pointer-badge-tooltip.test.tsx` | ❌ W0       | ⬜ pending |
| 06-03-01 | 03   | 2    | ERR-02 / ERR-03          | —          | N/A                                             | unit      | `bun test src/components/visualizer/__tests__/error-banner.test.tsx`          | ❌ W0       | ⬜ pending |
| 06-03-02 | 03   | 2    | VIZ-06 / VIZ-07 / VIZ-08 | —          | N/A                                             | unit      | `bun test src/lib/graph/__tests__/edge-animation.test.ts`                     | ❌ W0       | ⬜ pending |

_Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky_

---

## Wave 0 Requirements

- [ ] `src/lib/instrumentation/__tests__/babel-tle.test.ts` — Stubs for AST counter injection and infinite loop catch
- [ ] `src/lib/worker/__tests__/stdout-capture.test.ts` — Stubs for console.log override and ListNode cycle-safe formatting
- [ ] `src/components/workspace/__tests__/variables-panel.test.tsx` — Stubs for Variables tab rendering and interactive pointer focus

---

## Manual-Only Verifications

| Behavior                                      | Requirement    | Why Manual                                                      | Test Instructions                                                                                                  |
| --------------------------------------------- | -------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Monaco error line background tint & red glyph | ERR-02         | Visual rendering in Monaco canvas requires live browser inspect | Run intentionally buggy code (`curr = null; curr.next`), observe red background tint on line and red margin circle |
| React Flow edge animation & mutated flash     | VIZ-07, VIZ-08 | CSS keyframes & SVG stroke dashoffset animation                 | Step across frame with mutation (`curr.next = prev`), observe 300ms emerald pulse and marching dashes              |
| Resizable Inspector Card drag & resize        | VARS-02        | Pointer events on `react-rnd` window overlay                    | Click "Expand" on pointer badge, drag card across canvas, resize from corner handle                                |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 5s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-10-24
