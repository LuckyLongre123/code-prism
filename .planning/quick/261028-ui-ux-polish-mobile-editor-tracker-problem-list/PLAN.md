# Quick Plan: Comprehensive UI/UX Polish

**Slug:** 261028-ui-ux-polish-mobile-editor-tracker-problem-list
**Date:** 2026-10-28

## Scope of Work

1. **Mobile Editor Overlay & Button Fixes**:
   - Hide Resize Ribbon: lower sash z-index to `z-20`, set mobile editor modal to `z-45` with body class hiding sashes when open.
   - Hide Fullscreen Icon: add `hidden md:flex` to Full Screen button in `EditorToolbar.tsx`.
   - Mobile Collapse Button: fix `setCollapsed` RAF timing and Allotment pane props so chevron button `(^)` expands/collapses reliably.

2. **LeetCode-Style Red Error Line (All Screens)**:
   - Monaco decoration: `isWholeLine: true`, `className: 'algo-error-line'`, and `inlineClassName: 'algo-error-text'`.
   - CSS: subtle dark red background across the full width, bright red text `#F87171` on that line, and pointer-events passing through to editor.

3. **Floating Read-Only Editor Bugs (Visualizer)**:
   - State Restoration: run `updateLineHighlight` and `updateBreakpointDecorations` when `isFloatingCodeOpen` becomes true.
   - Resize Anchor Fix: position floating panel anchored to top-left (`left` and `top`) instead of `right: 20` so dragging right edge expands to the right.

4. **Tracker UX Fixes (Visualizer)**:
   - Close/Show Button: unmount `TimeTravelPlayer` when `!isTrackerOpen && !isPlayerOpen`, and display "Show Tracker" button whenever closed while frames or debug are active.
   - Speed Dropdown: replace cycle button with sleek dropdown menu supporting `0.25x`, `0.5x`, `1x`, `2x` (and `4x`).

5. **Problem List Optimization & LeetCode Filter UI**:
   - LocalStorage Caching: persist fetched problems in `localStorage` / Zustand store so DB is hit at most once and loads with 0ms delay.
   - LeetCode Filter UI: implement a modern LeetCode-style Filter popover with Status, Difficulty, Topics, Ready to Solve, and Reset filters.
