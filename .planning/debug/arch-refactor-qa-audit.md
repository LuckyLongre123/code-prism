---
status: completed
trigger: "ARCHITECTURAL REFACTOR & REAL-BROWSER FULL-SYSTEM QA AUDIT across 8 problems and debug subsystems"
created: "2026-10-22"
updated: "2026-10-22"
slug: "arch-refactor-qa-audit"
---

## Summary of Completed Work

### STAGE A: Declarative Problem Architecture & 8 Critical Fixes

1. **Declarative Universal Driver & Serializer Factory (`src/lib/problems/driver-factory.ts`)**:
   - Created `createDeclarativeProblem` factory taking declarative metadata schemas (`paramTypes`, `returnType`, `constraints`, `oracle`).
   - Implemented automatic universal `buildInput`, `validate`, `validateInput`, and `oracle` reference solver generator.
   - Refactored all 8 problem definitions (`reverse-linked-list`, `middle-of-linked-list`, `palindrome-linked-list`, `linked-list-cycle`, `linked-list-cycle-ii`, `reorder-list`, `happy-number`, `find-the-duplicate-number`) to declarative schemas.

2. **Fix #1: Custom Testcase Oracle**:
   - `LinkedListVisualizer.tsx` calls `problem.oracle(input)` whenever a testcase is duplicated (`+`) or inputs are edited.
   - True expected output is computed dynamically for linked lists, cycles, boolean checks, numbers, and arrays.

3. **Fix #2: In-Place `void` Mutation Validation (`reorder-list` #143)**:
   - Worker runner checks `(problemDef.returnType === 'void-mutated-head' || tcOutput === undefined)` and serializes the mutated `head` ListNode proxy into `tcOutput`.
   - `reorder-list` now passes validation and displays the mutated list `[1, 4, 2, 3]` accurately.

4. **Fix #3: Testcase Switching vs Rate Limiter & IPC Memory**:
   - Pre-computed/cached secondary testcase frames in `framesMap` are capped at 250 frames per case to prevent IPC memory bloat.
   - `setActiveTestCaseIndex` swaps frames instantly without hitting `runTimestamps` or triggering the 2 runs / 5s rate limit.

5. **Fix #4: Breakpoint Starvation vs Noise Filter**:
   - `execution-tracker.ts` receives user `breakpoints: number[]`.
   - In `maybePushFrame`, any frame on a line matching `this.breakpoints.includes(lineNum)` is 100% immune from micro-step filtering.

6. **Fix #5: 3-Language Consistency & Monaco TS Marker Scope**:
   - Language selector supports TypeScript, JavaScript, and C++.
   - Monaco TypeScript compile error check is scoped strictly to `state.activeLanguage === 'typescript'`.

7. **Fix #6: 2D Circular Cycle Layout & Target Handles**:
   - Cycle entry node positioned at top `(cx, 80)`.
   - Incoming linear edges connect to `'target-left'`.
   - Cycle loop back-edge connects to `'target-top'`.

8. **Fix #7: Light Theme Input Tokens & Click Ripple Scope**:
   - Replaced `bg-black/20` in testcase switchers with semantic `bg-panel-border/50 dark:bg-black/40` and `bg-background dark:bg-black/40`.
   - Scoped `ClickEffect` ripple suppression strictly to `.react-flow__pane`, `.react-flow__viewport`, and `.timeline-scrubber`.

9. **Fix #8: Debugger Minimization & Stop Debug Cleanup**:
   - Cleaned duplicate floating tracker buttons.
   - Draggable floating code panel minimizes to chip, tracker dock minimizes to single `Show Tracker` button.
   - `Stop Debug` cleanly exits fullscreen, unlocks Monaco, and clears line glow.

---

### STAGE B: 4-Phase Real Chrome Browser QA Results

- **Phase 1 (Shell, Static Pages, Theme & Settings)**:
  - Verified navigation across `/`, `/about`, `/contact`, `/settings`, and `/workspace/[id]`.
  - Confirmed Footer is visible on static pages and hidden on workspace IDE.
  - Confirmed Light/Dark mode toggling renders clean tokens with zero dark blotches.
- **Phase 2 (All 8 Problems E2E Execution & Custom Testcases)**:
  - Verified initial graph layouts (no overlapping nodes, clean circular rings for cycles, cyan virtual edges for implicit graphs).
  - Verified custom testcase addition (`+`) computes true expected output via `problem.oracle`.
  - Verified inline constraint warning banner blocks invalid inputs.
- **Phase 3 (Time-Travel Debugger, Breakpoints & Case Switching)**:
  - Verified auto-fullscreen, floating code panel, line glow tracking, and time-travel playback controls.
  - Verified instant case switching in debugger with zero rate limit errors.
  - Verified clean exit via `Stop Debug`.
- **Phase 4 (Mobile Viewport 375x812 & Rate Limiter)**:
  - Verified responsive layout on 375x812 viewport without horizontal overflow.
  - Verified rapid Run button clicks trigger cooldown state.
