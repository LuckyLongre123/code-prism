---
id: 261013-fce
slug: fix-cycle-edge-and-custom-testcases
date: 2026-10-13
status: complete
description: Fix React Flow cycle back-edge rendering bug and implement base support for custom test cases
---

# Quick Task: Fix Cycle Edge Rendering & Implement Custom Testcase Support

## Objective

1. **Cycle Edge Rendering Fix**:
   - Update `LinkedListNode.tsx` with top (`target-top`, `source-top`) and bottom (`target-bottom`, `source-bottom`) handles in addition to left/right handles.
   - Create custom curved edge `CycleEdge.tsx` using `BaseEdge` and cubic bezier / parabolic arc calculations for cycle back-edges and self-loops.
   - Update `src/lib/graph/layout.ts` to assign bottom handles (`sourceHandle: 'source-bottom'`, `targetHandle: 'target-bottom'`) and `type: 'cycleEdge'` on detected back-edges so they curve below the linear nodes with arrow pointing up into target.
   - Register `edgeTypes: { cycleEdge: CycleEdge }` in `LinkedListVisualizer.tsx`.
2. **Custom Testcase Base Implementation**:
   - Add local UI state (`customTestCases`) in `LinkedListVisualizer.tsx`.
   - Add `+` / `Custom` pill in the case selector toolbar and dedicated "Custom Case" creation view in the Testcases tab.
   - Implement textarea/form with sample input placeholder, JSON validation, and error feedback.
   - Support adding custom test cases (e.g. `{ "list": [1, 2, 3], "pos": 0 }` or raw array `[1, 2, 3, 4]`) and automatically appending to test case list.
   - When a custom case is added, select it immediately and trigger graph layout visualization on the canvas.
