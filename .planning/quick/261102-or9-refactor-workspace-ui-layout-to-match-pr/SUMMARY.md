---
quick_id: 261102-or9
slug: refactor-workspace-ui-layout-to-match-pr
description: Refactor Workspace UI layout to match premium LeetCode style spaced-panel design
date: "2026-11-02"
status: complete
commit: ccd5484
---

# Quick Task Summary: Refactor Workspace UI Layout to LeetCode Spaced-Panel Design

## What Changed

1. **Workspace Layout & Spaced Floating Cards**:
   - Added `p-2` outer margin on the main workspace container (`calc(100dvh - 3rem)`) to eliminate edge-to-edge flush seating.
   - Enclosed all three panels (Left Problem Description, Top-Right Monaco Editor, and Bottom-Right Visualizer/Testcases) inside floating card containers styled with `rounded-lg border border-border bg-panel overflow-hidden shadow-xs`.
   - Applied symmetrical `pr-1` / `pl-1` horizontal split gutters and `pb-1` / `pt-1` vertical split gutters, forming a clean 8px gap between all cards that exactly matches the primary skeleton loader.
   - Connected `difficulty` prop passing from `WorkspaceContent` into `WorkspaceLayout`.

2. **Split-Pane Resizer Ribbon (Divider)**:
   - Configured `--sash-default-indicator` with subtle neutral gray for dark (`rgba(255, 255, 255, 0.22)`) and light (`#D1D5DB`) modes.
   - Configured dynamic difficulty theme colors and soft glow tokens:
     - Easy: Green (`#00B8A3` / `rgba(0, 184, 163, 0.35)`)
     - Medium: Amber/Yellow (`#FFA116` / `rgba(255, 161, 22, 0.35)`)
     - Hard: Red (`#F8615C` / `rgba(248, 97, 92, 0.35)`)
   - **Default State**: subtle, neutral gray centered pill indicator (36px x 3px on vertical dividers, 40px x 3px on horizontal dividers) with no heavy full-line glow.
   - **Hover / Active Resizing State**: smoothly expands symmetrically via CSS transitions into a full-height or full-width highlighted ribbon line glowing in the problem's dynamic difficulty color.
   - Removed full-box background fill on the sash container so only the sleek indicator ribbon glows.

## Verification

- `bun test`: All 334 tests passing across 58 test suites (0 failures).
- `tsc --noEmit`: 0 TypeScript compiler errors.
- Visual & styling conformance verified for both desktop 3-panel split view and mobile layouts.
