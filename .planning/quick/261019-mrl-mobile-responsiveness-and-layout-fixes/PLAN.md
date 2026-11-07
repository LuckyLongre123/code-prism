---
task: Fix critical mobile responsiveness layout issues in Visualizer, Tab Bar, and Fullscreen Rnd components
date: 2026-10-19
status: in-progress
---

# Quick Task Plan: Visualizer, Tab Bar, and Fullscreen Mobile Responsiveness

## Objective

Address mobile responsiveness and layout hierarchy issues identified in Visualizer, Tab Bar, and Fullscreen components:

1. Prevent tab bar overflow and pill squishing on small viewports with horizontal scrolling / wrapping.
2. Resolve touch/drag conflicts in `react-rnd`: disable dragging and resizing on `< 768px`, snap Tracker Dock to `bottom-0 w-full fixed` and position Code Panel cleanly.
3. Clean up Fullscreen layout hierarchy: implement a dedicated backdrop-blur top header bar containing testcase pills and code button with correct z-index hierarchy.
4. Truncate step text gracefully on mobile in the Tracker Dock and format `[object Object]` returns cleanly so controls never overflow.

## Proposed Changes

### 1. `src/app/globals.css`

- Add `.scrollbar-hide` utility class to suppress scrollbars while preserving touch/trackpad scrolling.

### 2. `src/components/visualizer/LinkedListVisualizer.tsx`

- **Tab Bar Layout**: Update the panel header container to support `overflow-x-auto whitespace-nowrap scrollbar-hide` with proper spacing so tabs (`Visualizer`, `Testcase`, `Result`) and right action items (`Case 1`, `Case 2`, fullscreen, collapse) never get squashed or cut off on mobile.
- **Fullscreen Header Bar**: In fullscreen mode, render a clean, distinct top bar across the top of the canvas (`bg-background/90 backdrop-blur border-b border-border z-40`) housing problem title/badge on the left and testcase pills (`Case 1`, `Case 2`), code panel toggle, and exit fullscreen button on the right.
- **Z-Index Layering**: Establish clear z-index stacking:
  - React Flow canvas: `z-0`
  - Canvas overlays/warnings: `z-10`
  - Code Panel & Tracker Dock: `z-30`
  - Top Fullscreen Header: `z-40`

### 3. `src/components/player/TimeTravelPlayer.tsx`

- **Mobile Snapping**: On mobile screens (`isMobile === true`), snap dock to `fixed bottom-0 inset-x-0 w-full z-30 rounded-t-xl rounded-b-none border-t border-border/80 bg-panel/95 backdrop-blur-md` with `disableDragging={true}` and `enableResizing={false}`.
- **Touch & Drag Handling**: Configure `cancel="button, input, select, [role='slider'], .timeline-scrubber"` to avoid blocking touch events.
- **Step Text Graceful Truncation**: Add `min-w-0` to the flex container and `truncate max-w-[170px] xs:max-w-[220px] sm:max-w-none` to the step text span so it never pushes the window controls out of bounds.

### 4. `src/components/visualizer/FloatingCodePanel.tsx`

- **Mobile Code Panel Positioning**: On mobile screens, dock the code panel cleanly above the tracker dock or as a dedicated slide-in sheet, completely disabling drag and resize (`disableDragging={true}`, `enableResizing={false}`).
- **Touch Cancellation**: Add `cancel="button, input, .monaco-editor"` to ensure Monaco and touch taps are never captured or blocked by `react-rnd`.

### 5. `src/lib/tracker/execution-tracker.ts`

- Improve `returnVal` formatting to stringify objects or `ListNode(val=...)` properly instead of returning `[object Object]`.

## Verification

- Run `bun test` to ensure all existing tests continue passing.
- Run `bun x tsc --noEmit` to verify type safety.
- Verify responsive layout at 375px (mobile portrait) and fullscreen desktop.
