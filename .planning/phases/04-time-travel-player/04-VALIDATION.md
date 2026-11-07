---
phase: 4
slug: 04-time-travel-player
status: approved
nyquist_compliant: true
wave_0_complete: true
created: 2026-10-19
---

# Phase 04 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property               | Value                                                           |
| ---------------------- | --------------------------------------------------------------- |
| **Framework**          | Bun Test (`bun:test`)                                           |
| **Config file**        | `package.json`                                                  |
| **Quick run command**  | `bun test src/lib/store/ src/components/player/ src/lib/graph/` |
| **Full suite command** | `bun test ; bun run build`                                      |
| **Estimated runtime**  | ~2 seconds                                                      |

---

## Sampling Rate

- **After every task commit:** Run `bun test src/lib/store/ src/components/player/`
- **After every plan wave:** Run `bun test ; bun run build`
- **Before `/gsd-verify-work`:** Full suite must be green (113+ automated tests)
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID  | Plan | Wave | Requirement                                 | Threat Ref | Secure Behavior                                              | Test Type   | Automated Command                                                     | File Exists | Status   |
| -------- | ---- | ---- | ------------------------------------------- | ---------- | ------------------------------------------------------------ | ----------- | --------------------------------------------------------------------- | ----------- | -------- |
| 04-01-01 | 01   | 1    | PLAY-01, PLAY-03, PLAY-04, PLAY-05, PLAY-06 | T-04-04    | Clamps step within [0, frames.length - 1]                    | unit        | `bun test src/lib/store/__tests__/player-store.test.ts`               | ✅          | ✅ green |
| 04-01-02 | 01   | 1    | PLAY-02, PLAY-07                            | T-04-01    | O(1) graph derivation from Frame snapshots                   | unit        | `bun test src/lib/graph/__tests__/frame-layout.test.ts`               | ✅          | ✅ green |
| 04-02-01 | 02   | 2    | PLAY-01, PLAY-02, PLAY-05, PLAY-06          | T-04-01    | Slider and transport controls update store state             | component   | `bun test src/components/player/__tests__/time-travel-player.test.ts` | ✅          | ✅ green |
| 04-02-02 | 02   | 2    | PLAY-03, PLAY-06                            | T-04-02    | Delta-time RAF loop scales with speed and pauses on tab blur | integration | `bun test src/components/player/__tests__/playback-engine.test.ts`    | ✅          | ✅ green |
| 04-03-01 | 03   | 3    | EDIT-03, EDIT-06                            | T-04-03    | Context-aware hotkeys ignore inputs when typing in editor    | integration | `bun test src/components/player/__tests__/keyboard-shortcuts.test.ts` | ✅          | ✅ green |
| 04-03-02 | 03   | 3    | PLAY-07                                     | T-04-01    | Smart Viewport Tracking pans only when node leaves viewport  | unit        | `bun test src/lib/graph/__tests__/viewport-tracker.test.ts`           | ✅          | ✅ green |

_Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky_

---

## Wave 0 Requirements

- [x] `src/lib/store/__tests__/player-store.test.ts` — stubs for player store actions and boundary clamping
- [x] `src/lib/graph/__tests__/frame-layout.test.ts` — stubs for frame-to-flow graph mapping
- [x] `src/components/player/__tests__/keyboard-shortcuts.test.ts` — stubs for Space/Arrow/Ctrl+Shift+Enter hotkeys

---

## Manual-Only Verifications

| Behavior                                      | Requirement   | Why Manual                                        | Test Instructions                                                                          |
| --------------------------------------------- | ------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Floating dock glassmorphism visual aesthetics | D-04          | CSS backdrop-filter and floating shadow rendering | Inspect dock floating 16px above canvas bottom with dark blur in browser                   |
| Smooth canvas auto-scroll animation           | PLAY-07, D-12 | React Flow smooth zoom and camera transitions     | Step through LinkedList Cycle frames and verify canvas camera glides to follow active node |
| Node active glow ring                         | D-14          | Visual CSS ring and pointer badge coloring        | Verify that the active node receives an intense glow matching the active pointer color     |
