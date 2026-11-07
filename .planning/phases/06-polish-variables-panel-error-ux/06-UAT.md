---
status: testing
phase: 06-polish-variables-panel-error-ux
source:
  - 06-01-SUMMARY.md
  - 06-02-SUMMARY.md
  - 06-03-SUMMARY.md
started: "2026-10-24T19:20:00Z"
updated: "2026-10-24T19:20:00Z"
---

## Current Test

<!-- OVERWRITE each test - shows where we are -->

number: 1
name: Left Panel Variables Tab & Camera Centering
expected: |
Open any problem (e.g. /problems/linked-list-cycle) and click Run or Debug.

1. The left panel automatically switches to (or displays) the "Variables" tab.
2. The tab shows categorized "Active Pointers" (head, slow, fast, etc. with color badges and target node values) and "Primitive Variables" (scalars with type pills).
3. Clicking any pointer row smoothly pans and centers the canvas camera on that target node.
   awaiting: user response

## Tests

### 1. Left Panel Variables Tab & Camera Centering

expected: Open a problem (e.g. /problems/linked-list-cycle) and click Run/Debug. Left panel switches to "Variables" tab showing categorized Active Pointers and Primitive Variables. Clicking any pointer row smoothly pans/centers canvas camera on that node.
result: [pending]

### 2. Pointer Badge Hover Tooltip

expected: On the visualizer canvas, hover your cursor over a pointer badge on a node (e.g. head, slow, or fast). After ~150ms, a rich tooltip appears showing the pointer name in uppercase, node value, next value, memory ID, and an Expand button.
result: [pending]

### 3. Floating Resizable Node Inspector

expected: Click the "Expand" button in the pointer tooltip. A frosted dark floating inspector panel appears on canvas. You can drag it by its header and resize it from its edges/corners. It displays node memory details, referencing pointers, and step transition history.
result: [pending]

### 4. Active Node Glow & Edge Animations

expected: Step forward through the timeline using the player controls. Active nodes show a breathing glow with subtle scale(1.04). Edges traversed by moving pointers display animated forward marching dashes in the pointer's accent color. Any edge whose target is mutated flashes emerald green (#10B981) for 300ms.
result: [pending]

### 5. Monaco Error Line Highlight & Gutter Glyph

expected: Write code that causes a runtime crash (e.g. accessing .next of null). Click Run. In the Monaco editor, the offending line is highlighted with a full-width red background tint, a red circle glyph in the gutter margin, and a red overview ruler mark.
result: [pending]

### 6. Pinned Error Banner & Jump to Crash Frame

expected: On runtime crash, a pinned red banner displays above the visualizer canvas with a plain diagnosis and a "Jump to Crash Frame" button. Clicking the button jumps the player directly to the crash step, pauses playback, centers the canvas on the crash node, and renders a red timeline scrubber pip.
result: [pending]

### 7. Cycle-Safe Stdout Capture & Copy

expected: Add console.log("node:", head) in your solution and run. In the Test Result tab, a dark monospaced Stdout block appears displaying clean output without circular reference errors, with a working "Copy Stdout" button.
result: [pending]

### 8. Subtle Debug Hint on WA / TLE

expected: Run a solution that produces a Wrong Answer or infinite loop (TLE). In the Test Result tab, observe a subtle italic plain-text hint: "💡 Tip: Step through the time-travel visualizer above to see exactly where your logic broke." with no distracting buttons.
result: [pending]

## Summary

total: 8
passed: 0
issues: 0
pending: 8
skipped: 0
blocked: 0

## Gaps

[none yet]
