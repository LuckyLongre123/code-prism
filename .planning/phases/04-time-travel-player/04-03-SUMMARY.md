---
phase: 04-time-travel-player
plan: 03
subsystem: time-travel-player
tags:
  [
    keyboard-shortcuts,
    smart-viewport,
    camera-tracking,
    debug-activation,
    node-glow,
  ]

# Dependency graph
requires:
  - phase: 04-time-travel-player (plans 01, 02)
    provides: Player dock, store slice, and visualizer integration
provides:
  - Navbar Debug button dual-mode trigger (Debug opens visualizer; Run opens test results)
  - Monaco Ctrl+Shift+Enter / Cmd+Shift+Enter debugger shortcut
  - Global useKeyboardShortcuts hook with strict focus isolation (Space, Arrows, Home, End)
  - useSmartViewport camera tracking hook with jitter-free safe boundary detection
  - Glowing ring highlight for active nodes on the canvas
affects: [visualizer, navbar, editor]

# Tech tracking
tech-stack:
  added: []
  patterns:
    [
      Dual-Mode Execution Dispatch,
      Focus-Isolated Hotkeys,
      Safe Margin Camera Centering,
      Active Glowing Rings,
    ]

key-files:
  created:
    - src/components/player/useKeyboardShortcuts.ts
    - src/components/player/useSmartViewport.ts
    - src/lib/graph/viewport-tracker.ts
    - src/components/player/__tests__/keyboard-shortcuts.test.ts
    - src/lib/graph/__tests__/viewport-tracker.test.ts
  modified:
    - src/lib/store/execution-store.ts
    - src/components/navbar/WorkspaceNavbar.tsx
    - src/components/editor/CodeEditor.tsx
    - src/components/visualizer/LinkedListNode.tsx
    - src/components/visualizer/LinkedListVisualizer.tsx

key-decisions:
  - "Debug activation mandate (D-01): Debug opens visualizer and player dock; Run opens test result tab"
  - "Monaco editor registers Ctrl+Shift+Enter / Cmd+Shift+Enter to trigger Debug (EDIT-03)"
  - "Context-aware hotkeys strictly ignore inputs when typing inside Monaco or text inputs (T-04-03, D-15)"
  - "Smart camera pans only when active node approaches or exits the safe viewport bounds (PLAY-07, D-12)"
  - "Manual user drag or zoom on canvas temporarily suspends camera follow (D-13)"
  - "Active node renders glowing ring highlight in pointer color (D-14)"

requirements-completed: [PLAY-07, EDIT-03, EDIT-06]

duration: 16min
completed: 2026-10-19
---

# Phase 4 Plan 03: Debug Activation, Hotkeys & Smart Viewport Summary

**Dual-mode Debug activation from Navbar and Monaco editor, focus-isolated playback keyboard shortcuts, and smart canvas camera tracking with active node glow.**

## Accomplishments

1. **Dual-Mode Execution Routing (`D-01`)**:
   - **Debug Button**: Directly wired in `WorkspaceNavbar.tsx` to `runDebug()`, switching to the Visualizer tab, mounting the Time-Travel Player dock, and setting `currentStep = 0`.
   - **Run Button**: Continues to execute batch testcases and navigate to the Test Result tab without opening the player dock.
   - Bound <kbd>Ctrl+Shift+Enter</kbd> / <kbd>Cmd+Shift+Enter</kbd> directly inside Monaco editor (`EDIT-03`).

2. **Focus-Isolated Keyboard Shortcuts (`useKeyboardShortcuts.ts`)**:
   - Binds <kbd>Space</kbd> (play/pause), <kbd>ArrowLeft</kbd> (step back), <kbd>ArrowRight</kbd> (step forward), <kbd>Home</kbd> (jump to start), and <kbd>End</kbd> (jump to end) (`EDIT-06`, `D-15`).
   - Strict focus guard checks (`T-04-03`): if user is typing in Monaco editor, an `<input>`, `<textarea>`, or contenteditable container, keystrokes pass through untouched without hijacking or accidental space insertion.

3. **Smart Viewport Camera Tracking (`useSmartViewport.ts`)**:
   - Computes node visibility in the React Flow viewport coordinate space with an 80px safe margin (`D-12`).
   - Only triggers smooth centering (`setCenter`) when the moving active node approaches or leaves the visible canvas bounds, eliminating jitter during local pointer movements.
   - Automatically suspends auto-centering if the user manually drags, pans, or zooms the canvas (`D-13`), resuming on the next step transition or manual re-enable.

4. **Active Node Glowing Highlight (`LinkedListNode.tsx`)**:
   - Active nodes render with an intense glowing ring (`ring-2 ring-offset-2 ring-offset-background shadow-lg`) in the color matching the active pointer (emerald for fast/slow/head, amber for mutations, blue for curr/prev) (`D-14`).
