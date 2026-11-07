---
task: Fix Time-Travel dock visibility state, separate panel maximize vs true fullscreen buttons, fix mobile dropdown, and make top navbar sticky
date: 2026-10-19
status: in-progress
---

# Quick Task Plan: Time-Travel Dock Visibility, Panel Maximize vs Fullscreen, Mobile Dropdown, and Sticky Navbar

## Objective

Execute four specific UI/state fixes:

1. **Decouple Dock Close from Debug Exit**:
   - Ensure the player dock's 'X' button only closes/hides the tracker dock (`isTrackerOpen = false` / `isPlayerOpen = false`), but does NOT stop debugging or clear frames (`isDebugMode` remains `true`).
   - Add a floating button 'Show Tracker' on the canvas that appears when `isDebugMode === true` and the dock is hidden (`!isPlayerOpen`). Clicking it restores the dock.
   - Debugging can strictly only be stopped via the Main Navbar's 'Stop Debug' button.
2. **Differentiate Expand Buttons (Tab Bar vs Canvas)**:
   - **Tab Bar Header Button**: Triggers panel maximization within the split-pane layout (`toggleVisualizerMaximize()` via `WorkspacePanelContext`), with tooltip "Maximize Panel (in Split View)" / "Restore Panel".
   - **Canvas Corner Button**: Triggers true full-viewport fullscreen (`toggleVisualizerFullscreen()`, `fixed inset-0 z-50 w-screen h-screen`), with tooltip "Fullscreen Canvas" / "Exit Fullscreen".
3. **Mobile Test Case Dropdown in Tab Bar**:
   - On mobile screens (`max-md`), replace the case pills in the tab bar header with a compact `<select>` dropdown (`flex md:hidden`), while showing the pills on desktop (`hidden md:flex`).
4. **Sticky Top Navbar**:
   - Add `sticky top-0 z-40 bg-background/95 backdrop-blur` to MainNavbar and WorkspaceNavbar so they stay fixed during page scrolls.
   - Ensure true fullscreen visualizer uses `z-50` so it completely covers the sticky navbar.

## Proposed Changes

1. `src/lib/store/execution-store.ts`:
   - Keep `isPlayerOpen` decoupled from `isDebugMode`: closing dock via `setIsPlayerOpen(false)` leaves `isDebugMode` as `true`.
   - Update `setIsPlayerOpen` so it doesn't automatically set `isDebugMode = false`.
2. `src/components/player/TimeTravelPlayer.tsx`:
   - In the dock's 'X' button, call `setIsPlayerOpen(false)` instead of `stopDebugging()`.
3. `src/components/visualizer/LinkedListVisualizer.tsx`:
   - Add floating "Show Tracker" button on canvas when `isDebugMode && !isPlayerOpen && frames.length > 0`.
   - Tab bar header button: wire to `toggleVisualizerMaximize` (split-pane expansion) with Maximize2/Minimize2 icons and clear tooltip.
   - Canvas button: wire to `toggleVisualizerFullscreen` (true fullscreen).
   - In Tab bar header, render responsive `<select>` dropdown for mobile (`flex md:hidden`) and pill group for desktop (`hidden md:flex`).
4. `src/components/navbar/MainNavbar.tsx` & `WorkspaceNavbar.tsx`:
   - Ensure header wrappers have `sticky top-0 z-40 bg-background/95 backdrop-blur-md border-b border-border`.

## Verification

- Run `bun test` and `bun x tsc --noEmit`.
- Verify dock close preserves debug mode and renders 'Show Tracker'.
- Verify tab bar maximize expands within layout; canvas button expands to full viewport.
- Verify testcase dropdown on mobile tab bar and sticky navbar behavior.
