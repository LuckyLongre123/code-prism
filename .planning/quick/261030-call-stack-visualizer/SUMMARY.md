---
status: complete
date: 2026-10-30
slug: call-stack-visualizer
description: "FEATURE: IMPLEMENT DRAGGABLE GLOBAL CALL STACK VISUALIZER FOR DEBUG MODE"
---

# Quick Task Summary: Draggable Global Call Stack Visualizer for Debug Mode

## Objective
Implement a foundational, floating, draggable, and resizable **Call Stack** visualizer in Debug Mode that gives learners an instant view of their execution context (active function frame and global scope), live line indicators, and execution badges, while laying the groundwork for recursion and multi-frame stack visualization.

## Completed Changes

1. **Execution Store State (`src/lib/store/execution-store.ts`)**:
   - Added `isCallStackOpen: boolean` (default: `true`), `setIsCallStackOpen(isOpen)`, and `toggleCallStack()`.
   - Updated `runDebug` to automatically open the Call Stack (`isCallStackOpen: true`).
   - Integrated clean resets in `stopDebugging()` and `reset()`.

2. **Call Stack Component (`src/components/workspace/CallStackPanel.tsx`)**:
   - Built a floating panel using `framer-motion` (`motion.div`, `useDragControls`) and `usePanelResize`.
   - **Header**: Includes a drag handle (`GripHorizontal`), `<Layers />` icon, "Call Stack" title, active frame count pill (`2`), minimize toggle (`Minus`/`Square`), and close button (`X`).
   - **Two-Tier Frame Hierarchy**:
     - **Active Frame**: Dynamically extracts function signature from starter code (e.g. `hasCycle(head)`), displays dynamic execution line (`Line X`, `step Y`), status indicator dot, and status badge (`Active` or `Error`).
     - **Global Frame**: Displays `<global>` context, `Line 1`, and `Global` badge.
   - **Positioning**: Default bottom-left spawn position (`x: 20, y: containerH - 260`) above the timeline player dock, avoiding overlaps with Floating Code and Node Inspector.
   - **Mobile Isolation**: Enforces `hidden md:flex` so mobile screens (< 768px) remain uncluttered.

3. **Visualizer Integration (`LinkedListVisualizer.tsx`, `ArrayVisualizer.tsx`, `TreeVisualizer.tsx`)**:
   - Added a `<Layers />` toggle button (`Stack`) next to the `</> Code` button in the top-right canvas action bar (`hidden md:flex`).
   - Mounted `<CallStackPanel problem={problem} containerRef={containerRef} />` inside canvas containers.
   - Bound global hotkey: pressing `'s'` / `'S'` in debug mode toggles Call Stack visibility (`useKeyboardShortcuts.ts`).

4. **Unit Test Suite (`src/components/workspace/__tests__/call-stack-panel.test.ts`)**:
   - 12 comprehensive tests covering store integration, function signature extraction, error badge display, frame hierarchy, responsive classes, and spawn coordinates.

## Verification
- `node node_modules/typescript/bin/tsc --noEmit`: 0 errors.
- `bun test`: All 295 tests across 55 test files passing (0 failures).
