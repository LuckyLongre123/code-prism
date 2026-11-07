---
id: 261013-fce
slug: fix-cycle-edge-and-custom-testcases
date: 2026-10-13
status: complete
description: Fix React Flow cycle back-edge rendering bug and implement base support for custom test cases
---

# Quick Task Summary: Fix Cycle Edge Rendering & Custom Testcase Support

## Objective

1. **Cycle Edge Rendering Fix**: Update edge creation to route back-edges from bottom handles as curved paths underneath the linear nodes, visually creating a clean cycle loop.
2. **Custom Testcase Support**: Add UI and local state enabling users to input and parse custom JSON test cases and dynamically visualize them on the React Flow canvas.

## Key Changes

1. **`src/components/visualizer/LinkedListNode.tsx`**:
   - Added `target-top` / `source-top` (Position.Top) for self-referential loops.
   - Added `target-bottom` / `source-bottom` (Position.Bottom) for cycle back-edges.
   - Added `target-left` / `source-right` handle IDs for standard linear edges.
2. **`src/components/visualizer/CycleEdge.tsx`**:
   - Created custom edge using `BaseEdge`.
   - Computes cubic bezier curve for cycle back-edges that dips smoothly below the node cards (`arcHeight` scaled with horizontal distance) and sweeps upwards into the target node's bottom handle.
   - Computes loop curve for self-referential loops (`node.next === node`).
3. **`src/lib/graph/layout.ts`**:
   - Configured back-edges to use `type: 'cycleEdge'`, `sourceHandle: 'source-bottom'`, and `targetHandle: 'target-bottom'`.
   - Directed standard linear edges to use `sourceHandle: 'source-right'` and `targetHandle: 'target-left'`.
4. **`src/components/visualizer/LinkedListVisualizer.tsx`**:
   - Registered `edgeTypes = { cycleEdge: CycleEdge }`.
   - Added `customTestCases` local state combined with `problem.testCases`.
   - Added `+ Custom` button in toolbar testcase pills and in Testcases panel.
   - Implemented custom testcase creation form with JSON textarea, helper tips, and format flexibility (accepts `{ "list": [...], "pos": ... }` or raw arrays `[...]`).
   - Added "Add & Visualize" action that automatically appends the custom case, activates its pill, and switches to canvas for immediate inspection.
   - Added custom case deletion support.

## Verification & Quality Gates

- **TypeScript**: `bun x tsc --noEmit` &rarr; 0 errors
- **Build**: `bun run build` &rarr; 0 errors, all 9 routes prerendered
- **Browser UAT**:
  - Verified default test case cycle back-edge curves gracefully under nodes from `-4` to `2`.
  - Created custom test case `{"list": [10, 20, 30, 40], "pos": 1}`, verified dynamic canvas rendering with nodes `10 -> 20 -> 30 -> 40` and back-edge from `40` to `20`.
  - Artifact recording: `cycle_edge_and_custom_testcases_1791904546935.webp`
