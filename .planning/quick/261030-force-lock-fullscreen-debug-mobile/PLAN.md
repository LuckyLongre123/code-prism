# Quick Task: Force and Lock Full-Screen Debug Mode on Mobile/Tablet

## Task Description

On small and medium screens (< 1024px), the debug visualizer must automatically open in Full-Screen mode upon entering debug mode and prevent the user from exiting full-screen (forcing them to use 'Stop Debug' to exit). On desktop (>= 1024px / `lg`), the Full-Screen toggle button remains visible and interactive, preserving the desktop split-pane experience.

## Steps

1. **Auto-Trigger Full Screen on Mobile (`VisualizerPanel.tsx`, `LinkedListVisualizer.tsx`, `ArrayVisualizer.tsx`, `TreeVisualizer.tsx`)**:
   - In `VisualizerPanel.tsx`, add an effect listening to `isDebugMode`. When `isDebugMode === true` and screen width `< 1024px`, call `setVisualizerFullscreen(true)`.
   - In the visualizers, ensure `Escape` key does not exit full screen on mobile/tablet during active debug mode (`isDebugMode && window.innerWidth < 1024`).
2. **Hide Full-Screen Toggle Button on Mobile (`LinkedListVisualizer.tsx`, `ArrayVisualizer.tsx`, `TreeVisualizer.tsx`)**:
   - Add `hidden lg:flex` to the Full Screen / Exit Full Screen button next to `</> Code` in the canvas top-right corner.
   - On mobile/tablet, the canvas top-right action bar only displays the Test Case Selector and `</> Code` toggle button.
3. **Preserve Desktop Behavior**:
   - On large screens (`lg` and above), the button is visible via `lg:flex` and users can freely toggle full screen or press Escape to return to the split-pane layout.
4. **Verification**:
   - Update tests in `floating-code-panel.test.ts` and `fullscreen-testcase-selector.test.ts`.
   - Run `node node_modules/typescript/bin/tsc --noEmit` and `bun test`.
