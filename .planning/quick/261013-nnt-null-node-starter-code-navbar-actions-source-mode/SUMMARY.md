# Quick Task Summary: Null Node, Empty Starter Code, Navbar Actions & Testcase Source Mode

**Date**: 2026-10-13  
**Task ID**: `261013-nnt`  
**Status**: Completed

## Delivered Changes

### 1. Explicit 'Null' Node in Visualizer

- **Graph Builder (`src/lib/graph/layout.ts`)**: When an explicit linked list has no cycle (or is empty), dynamically generates a distinct `null` node and draws a directed edge from the tail node into the `null` node.
- **Node Component (`src/components/visualizer/LinkedListNode.tsx`)**: Formats `null` nodes with a distinct, faded look (dashed border, transparent background, and muted italic `null` text).

### 2. Editor Empty Starter Code

- **Problem Definitions (`src/problems/*.ts`)**: Updated `linked-list-cycle.ts`, `middle-of-linked-list.ts`, `reorder-list.ts`, and `happy-number.ts` so `starterCode` only contains the commented `ListNode` definition (if applicable) and empty function signature. Pre-filled solutions have been completely removed.

### 3. Navbar Action Buttons & Editor Fullscreen Toggle

- **Navbar Actions (`src/components/navbar/Navbar.tsx`)**: Added `Run` (with Play icon and `Ctrl+↵` shortcut badge) and `Debug` (with Bug icon and `v2` badge) buttons to the Navbar.
- **Code Editor (`src/components/editor/CodeEditor.tsx`)**: Removed the bottom action bar, giving Monaco editor 100% pane height. Connected editor to `useExecutionStore` for `Ctrl+Enter` and Navbar `Run` triggering.
- **Editor Toolbar (`src/components/editor/EditorToolbar.tsx`)**: Added a `Full Screen` toggle button (`Maximize2`/`Minimize2`) next to `Format` and `Reset`.

### 4. Testcase 'Source' Mode Toggle

- **LinkedListVisualizer (`src/components/visualizer/LinkedListVisualizer.tsx`)**:
  - Added `isSourceMode` state and `getRawSourceLines` helper.
  - Interactive `</> Source` button at the bottom-left of the Testcases panel toggles between standard GUI mode and Source mode.
  - In Source mode, case tabs are hidden, and a numbered gutter list displays the vertically-stacked raw parameter inputs matching LeetCode.

## Verification

- `bun x tsc --noEmit` passed with 0 errors.
- `bun run build` completed successfully.
- Browser subagent verified live in browser:
  - Explicit `null` node on the canvas for Case 3 (`pos = -1`).
  - Empty starter code in Monaco without pre-filled solution.
  - Navbar `Run` and `Debug` buttons functioning with message triggers.
  - Bottom action bar removed from Monaco editor.
  - Full screen toggle button present.
  - Testcase `</> Source` button toggles between GUI and raw numbered text view cleanly.
