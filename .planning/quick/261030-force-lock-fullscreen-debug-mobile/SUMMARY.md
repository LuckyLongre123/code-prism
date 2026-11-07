---
status: complete
date: 2026-10-30
slug: force-lock-fullscreen-debug-mobile
description: "FORCE AND LOCK FULL-SCREEN DEBUG MODE ON MOBILE/TABLET"
---

# Quick Task Summary: Force and Lock Full-Screen Debug Mode on Mobile/Tablet

## Objective

On small and medium screens (< 1024px), automatically open the debug visualizer in Full-Screen mode and lock it during active debug mode (requiring "Stop Debug" to exit). Desktop behavior (>= 1024px) remains completely unchanged with its interactive Full Screen / Exit Full Screen toggle button.

## Completed Changes

1. **Auto-Trigger Full-Screen Mode on Mobile/Tablet**:
   - In `src/components/workspace/VisualizerPanel.tsx`, added logic to automatically trigger `setVisualizerFullscreen(true)` when `isDebugMode` flips to `true` on screen widths `< 1024px`.
   - In `LinkedListVisualizer.tsx`, `ArrayVisualizer.tsx`, and `TreeVisualizer.tsx`, ensured `isDebugMode` on screens `< 1024px` locks the visualizer into full-screen mode.
2. **Hide Full-Screen Toggle Button on Mobile/Tablet**:
   - In `LinkedListVisualizer.tsx`, `ArrayVisualizer.tsx`, and `TreeVisualizer.tsx`, applied `hidden lg:flex` to the Full Screen toggle button next to `</> Code`.
   - On screens `< 1024px`, the button is completely hidden from the top-right corner controls, leaving only the testcase selector and `</> Code` button.
3. **Lock Full-Screen Debug Mode on Mobile/Tablet**:
   - In `LinkedListVisualizer.tsx`, `ArrayVisualizer.tsx`, `TreeVisualizer.tsx`, and `CodeOnlyVisualizer.tsx`, updated the `Escape` key handlers to prevent exiting full screen on mobile/tablet devices (`< 1024px`) while `isDebugMode === true`. Mobile users exit debugging cleanly by tapping the "Stop Debug" button.
4. **Desktop Behavior Preserved**:
   - On desktop (`lg:` breakpoint and above, >= 1024px), the Full Screen / Exit Full Screen button is visible (`lg:flex`) and users can freely toggle between split-pane and full-screen visualizer modes or press Escape to exit full screen.

## Verification

- `node node_modules/typescript/bin/tsc --noEmit`: 0 errors.
- `bun test`: All 278 tests across 53 files passing.
