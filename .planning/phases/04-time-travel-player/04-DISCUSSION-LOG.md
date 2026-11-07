# Phase 04: Time-Travel Player - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-10-19  
**Phase:** 04-time-travel-player  
**Areas discussed:** Player Controls Layout & Placement, Playback Engine & Speed Controls, Scrubber Scrubbing & Frame Markers, Canvas Auto-Scroll & Camera Tracking, Keyboard Shortcuts & Focus Management, Active Node Highlighting, Step Messages, Minimization

---

## 1. Player Activation & Controls Placement

| Option                 | Description                                                              | Selected |
| ---------------------- | ------------------------------------------------------------------------ | -------- |
| Floating bottom dock   | Modern glassmorphism pill floating 16px above the canvas bottom          | ✓        |
| Fixed bottom toolbar   | Full-width pinned footer bar anchored directly at the bottom edge        |          |
| Inline header controls | Compact transport controls integrated into the top visualizer header bar |          |

**User's choice:** Floating bottom dock.  
**Critical rule locked by user:** "The time-travel player controls and timeline scrubber must ONLY activate and slide up when the user clicks the 'Debug' button in the Navbar. A standard 'Run' click should only execute the code and show the Test Result panel without opening the time-travel player."

---

## 2. Playback Engine & Timing Loop

| Option                                | Description                                                        | Selected |
| ------------------------------------- | ------------------------------------------------------------------ | -------- |
| requestAnimationFrame with delta-time | Jitter-free 60fps scheduling, auto-pauses when tab is backgrounded | ✓        |
| setInterval / setTimeout              | Traditional fixed-delay timer cleared and reset on speed change    |          |

**User's choice:** `requestAnimationFrame` with delta-time.  
**End-of-execution behavior:** Auto-pause at the final frame (keeps final state/result displayed, resets Play icon).  
**Base speed (1x):** 500ms base step (0.5x = 1000ms, 1x = 500ms, 2x = 250ms, 4x = 125ms).

---

## 3. Scrubber Scrubbing & Frame Markers

| Option                        | Description                                                                    | Selected |
| ----------------------------- | ------------------------------------------------------------------------------ | -------- |
| Direct O(1) synchronous scrub | Instant React Flow node updates during drag using precomputed full snapshots   | ✓        |
| RAF-throttled scrub           | Decouples slider thumb position from graph updates using requestAnimationFrame |          |

**User's choice:** Direct O(1) synchronous scrub.  
**Event tick markers:** Included (amber for `.next` mutations, blue for returns, red for errors).  
**Transport bar:** Full transport bar (Jump to Start, Step Back, Play/Pause, Step Forward, Jump to End, Step Counter chip, Speed dropdown, Camera follow toggle).

---

## 4. Canvas Auto-Scroll & Camera Tracking

| Option                              | Description                                                                           | Selected |
| ----------------------------------- | ------------------------------------------------------------------------------------- | -------- |
| Smart Viewport Tracking with toggle | Only pans if active node moves outside current viewport, with Follow Node toggle icon | ✓        |
| Continuous Centering                | Camera smoothly re-centers on the active node on every step transition                |          |
| Fixed Initial View                  | Keep initial fitView zoom/position; user manually pans canvas when needed             |          |

**User's choice:** Smart Viewport Tracking with toggle button.  
**Manual pan/zoom:** Temporarily suspend auto-follow on manual pan/zoom.

---

## 5. Keyboard Shortcuts & Focus Management

| Option                 | Description                                                                          | Selected |
| ---------------------- | ------------------------------------------------------------------------------------ | -------- |
| Context-aware listener | Normal typing in Monaco/inputs; Space and Arrow keys control playback outside inputs | ✓        |
| Strict container focus | Shortcuts only fire when the visualizer panel is explicitly clicked/focused          |          |

**User's choice:** Context-aware listener.  
**Debug hotkey:** <kbd>Ctrl+Shift+Enter</kbd> / <kbd>Cmd+Shift+Enter</kbd>.  
**Play/Pause hotkey:** <kbd>Space</kbd>.  
**Step hotkeys:** <kbd>Left Arrow</kbd> / <kbd>Right Arrow</kbd>.

---

## 6. Visual Details & Minimization

- **Active Node Highlighting:** Highlight all nodes with active pointers using their respective badge colors, with an intense glow on the most recently moved node.
- **Step Message:** Embedded directly in the floating player dock as a dedicated subtitle line above the scrubber slider.
- **Minimize / Close Toggle:** Included on the dock to collapse it to a tiny pill or close it until Debug is clicked again.
