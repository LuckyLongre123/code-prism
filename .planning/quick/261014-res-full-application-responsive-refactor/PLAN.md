---
id: 261014-res
slug: full-application-responsive-refactor
date: 2026-10-14
status: in_progress
description: Comprehensive responsive refactoring across Dashboard, Workspace Shell, Resizable Panels, Navbar, Editor Toolbar, Visualizer canvas resize, and Problem List Dropdown.
---

# Quick Task: Full Application Responsive Refactor

## Objectives

1. **Dashboard & Problem Library (`app/page.tsx`, `ProblemTable.tsx`)**:
   - Wrap filter tags gracefully with flex-wrap and responsive spacing.
   - Ensure the problem table has `overflow-x-auto` container with min-width on columns so table content is never crushed on mobile.
   - Adapt hero / stats cards to single column on mobile, 2 columns on tablet, 4 columns on desktop.
2. **Workspace Shell (`WorkspaceLayout.tsx`, `WorkspaceContent.tsx`)**:
   - Provide responsive switching: on desktop (`lg` and above), use `react-resizable-panels` 3-panel split.
   - On `< lg` (tablets and mobile devices), switch to a responsive stacked layout with strict order:
     1. Code Editor (Top)
     2. Visualizer/Testcase (Middle)
     3. Problem Description (Bottom)
   - Ensure each stacked section has adequate height and scrolling behavior.
3. **Navbar (`Navbar.tsx`)**:
   - Keep Logo and Problem List dropdown button visible on all viewports.
   - Keep Run button always accessible.
   - Collapse secondary actions (Debug, theme toggle details) into clean icons or mobile dropdown on small screens.
4. **Editor Toolbar (`EditorToolbar.tsx`)**:
   - Text labels for Language dropdown, Format, Reset, and Fullscreen toggle hidden on `< sm` / `< md`, showing clear icons with tooltip/accessible names.
5. **Visualizer & Testcases (`LinkedListVisualizer.tsx`)**:
   - Add window resize event listener in `VisualizerFlowCanvas` to trigger `fitView` dynamically when viewport dimensions change or panels resize.
   - Ensure testcase variable input rows flex-wrap labels and stretch inputs to 100% width on narrow screens.
6. **Problem List Overlay (`ProblemListDropdown.tsx`)**:
   - Full 100vw width modal on mobile (`< sm`), fixed at `inset-x-0 top-12`, with `w-full` taking full screen width.
