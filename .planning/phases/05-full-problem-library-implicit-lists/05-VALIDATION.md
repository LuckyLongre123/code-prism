---
phase: 5
slug: 05-full-problem-library-implicit-lists
status: approved
nyquist_compliant: true
wave_0_complete: false
created: 2026-10-21
---

# Phase 05 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property               | Value                                                   |
| ---------------------- | ------------------------------------------------------- |
| **Framework**          | Bun Test (`bun:test`)                                   |
| **Config file**        | `package.json`                                          |
| **Quick run command**  | `bun test src/lib/graph/ src/lib/worker/ src/problems/` |
| **Full suite command** | `bun test ; bun run build`                              |
| **Estimated runtime**  | ~3 seconds                                              |

---

## Sampling Rate

- **After every task commit:** Run `bun test src/lib/graph/ src/problems/ src/lib/worker/`
- **After every plan wave:** Run `bun test ; bun run build`
- **Before `/gsd-verify-work`:** Full suite must be green (133+ automated tests)
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID  | Plan | Wave | Requirement         | Threat Ref | Secure Behavior                                                                | Test Type   | Automated Command                                                                 | File Exists | Status     |
| -------- | ---- | ---- | ------------------- | ---------- | ------------------------------------------------------------------------------ | ----------- | --------------------------------------------------------------------------------- | ----------- | ---------- |
| 05-01-01 | 01   | 1    | VIZ-03, VIZ-04      | T-05-05    | 2D circular cycle layout geometry, collision offsets, and upward self-loops    | unit        | `bun test src/lib/graph/__tests__/layout-geometry.test.ts`                        | ❌ W0       | ⬜ pending |
| 05-01-02 | 01   | 1    | CFG-02, D-26        | T-05-04    | Strict `validateInput` input schema validation and error message contract      | unit        | `bun test src/problems/__tests__/validate-input.test.ts`                          | ❌ W0       | ⬜ pending |
| 05-02-01 | 02   | 2    | EXEC-07, D-01       | T-05-02    | Array Proxy index read interception and virtual edge emission                  | unit        | `bun test src/lib/tracker/__tests__/array-proxy.test.ts`                          | ❌ W0       | ⬜ pending |
| 05-02-02 | 02   | 2    | EXEC-07, D-02, D-07 | T-05-03    | Find the Duplicate Number index-to-value graph and immutability check          | integration | `bun test src/lib/worker/__tests__/find-duplicate-trace.test.ts`                  | ❌ W0       | ⬜ pending |
| 05-03-01 | 03   | 3    | PROB-04, CFG-02     | T-05-01    | Cycle II, Palindrome, Happy Number, Find Duplicate full configs & 4 testcases  | unit        | `bun test src/problems/__tests__/problem-library.test.ts`                         | ❌ W0       | ⬜ pending |
| 05-03-02 | 03   | 3    | CFG-03, D-17        | —          | Reverse Linked List #206 extensibility proof via single config + registry      | unit        | `bun test src/problems/__tests__/extensibility-proof.test.ts`                     | ❌ W0       | ⬜ pending |
| 05-04-01 | 04   | 4    | D-25, D-26          | T-05-04    | Custom testcase UI constraint validation and inline error banners              | component   | `bun test src/components/visualizer/__tests__/testcase-validation-banner.test.ts` | ❌ W0       | ⬜ pending |
| 05-04-02 | 04   | 4    | D-29                | —          | Memoized Local Variables debugger inspection component with shallow comparison | component   | `bun test src/components/player/__tests__/local-variables-panel.test.ts`          | ❌ W0       | ⬜ pending |

_Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky_

---

## Wave 0 Requirements

- [ ] `src/lib/graph/__tests__/layout-geometry.test.ts` — stubs for circular layout angles, dynamic radius, and collision offset
- [ ] `src/problems/__tests__/validate-input.test.ts` — stubs for `ProblemDef.validateInput` schema constraints
- [ ] `src/lib/tracker/__tests__/array-proxy.test.ts` — stubs for Array Proxy index access interception
- [ ] `src/problems/__tests__/problem-library.test.ts` — stubs verifying 8 problems, starter codes, and test cases
- [ ] `src/problems/__tests__/extensibility-proof.test.ts` — stubs verifying Reverse Linked List #206 zero-engine-change proof

---

## Manual-Only Verifications

| Behavior                                          | Requirement  | Why Manual                                         | Test Instructions                                                                                               |
| ------------------------------------------------- | ------------ | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Circular cycle visual layout & canvas spacing     | VIZ-03, D-09 | Visual aesthetic verification in React Flow canvas | Run LinkedList Cycle test case and verify nodes arrange in a circle below linear chain without overlapping      |
| Upward loop edge for self-loops                   | VIZ-04, D-10 | Visual SVG path rendering for self-pointing nodes  | Run self-loop test case (e.g. pos = 0 with 1 node) and verify `#FFA116` arched loop renders above the node      |
| Inline testcase constraint error banner           | D-26         | Interactive user typing and banner display         | In Testcase tab, enter `list` of 25 nodes or `pos = 99` and verify red/amber constraint banner blocks execution |
| Debugger Local Variables panel zero-lag scrubbing | D-29         | Interactive 60fps scrubber smoothness              | Open floating debugger, scrub rapidly across 200 frames, and verify local scalar variables update fluidly       |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 5s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-10-21
