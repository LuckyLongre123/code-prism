---
quick_id: 261102-or9
slug: refactor-workspace-ui-layout-to-match-pr
description: Refactor Workspace UI layout to match premium LeetCode style spaced-panel design
date: "2026-11-02"
---

# Quick Task 261102-or9: Refactor Workspace UI Layout to LeetCode Spaced-Panel Design

## Objective

Refactor the Workspace UI layout into a premium "LeetCode" style spaced-panel design with floating card panels, clean margins/gaps matching the primary skeleton loader, and a dynamic resizer ribbon that shows a subtle neutral indicator when idle and expands into a difficulty-colored highlighted ribbon line on hover/active resizing.

## Tasks

1. Update `src/components/workspace/WorkspaceLayout.tsx` & `src/app/workspace/[id]/WorkspaceContent.tsx`:
   - Introduce `p-2` outer margins on workspace layout.
   - Wrap the Left Description, Top-Right Editor, and Bottom-Right Visualizer panels into floating cards (`rounded-lg border border-border bg-panel overflow-hidden shadow-xs`).
   - Add split-pane gap spacing (`pr-1` / `pl-1` horizontally, `pb-1` / `pt-1` vertically) ensuring an exact 8px gutter between cards where the resizer sits.
   - Pass problem difficulty to `WorkspaceLayout`.
2. Update `src/app/globals.css`:
   - Configure `--sash-default-indicator` (neutral subtle gray for light and dark modes).
   - Configure difficulty variables: Easy (`#00B8A3` / Green), Medium (`#FFA116` / Amber), Hard (`#F8615C` / Red) with refined glow variables.
   - Refactor vertical and horizontal split-pane resizer handles:
     - Default state: subtle, neutral gray centered pill (36px x 3px vertical, 40px x 3px horizontal, no full-line glow).
     - Hover & active resizing state: expands smoothly to full-length / full-height ribbon with difficulty accent color and professional, non-blinding glow.
3. Verification:
   - Run `bun test` to ensure 0 test regressions across the entire suite.
   - Verify layout and styling conformance across desktop and mobile.
