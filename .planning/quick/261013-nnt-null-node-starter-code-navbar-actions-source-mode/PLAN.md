---
id: 261013-nnt
slug: null-node-starter-code-navbar-actions-source-mode
date: 2026-10-13
status: complete
description: Implement explicit null node in visualizer, clean empty starter code templates, Navbar Run/Debug buttons, editor fullscreen toggle, and Testcase Source mode toggle.
---

# Quick Task: Null Node, Empty Starter Code, Navbar Actions & Testcase Source Mode

## Objectives

1. **Explicit 'Null' Node in Visualizer**:
   - In `src/lib/graph/layout.ts`, if an explicit linked list ends without a cycle (or is empty), dynamically generate a distinct `null` node and draw a directed edge from the tail to `null`.
   - In `src/components/visualizer/LinkedListNode.tsx`, render `null` nodes with a distinct faded aesthetic (dashed border, transparent background, muted italic text `null`).
2. **Editor Starter Code**:
   - Update `linked-list-cycle.ts`, `middle-of-linked-list.ts`, `reorder-list.ts`, and `happy-number.ts` starter code to only contain the LeetCode commented class definition and empty function signature without the pre-filled solution body.
3. **Navbar Action Buttons & Editor Toolbar**:
   - Move `Run` button into `src/components/navbar/Navbar.tsx`, and add a `Debug` stub button beside it.
   - Remove the bottom action bar from `src/components/editor/CodeEditor.tsx`, giving the Monaco editor full pane height.
   - In `src/components/editor/EditorToolbar.tsx`, add a `Full Screen` toggle button (`Maximize2` / `Minimize2`).
   - Implement `useExecutionStore` for communication between Navbar and CodeEditor.
4. **Testcase 'Source' Mode Toggle**:
   - Add `isSourceMode` state in `src/components/visualizer/LinkedListVisualizer.tsx`.
   - Make `</> Source` button at the bottom-left toggle between GUI case tabs/inputs and raw text view with line numbers.
   - When in Source mode, hide GUI pills and display raw testcase values vertically stacked with line numbers.
