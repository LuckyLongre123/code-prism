# Quick Task 261106-upg: Dynamic-Hierarchical Layout for LinkedListVisualizer - Plan

**Status:** COMPLETED
**Owner:** GSD Executor

## Tasks

- [x] Task 1: Implement Dynamic-Hierarchical Topological Ordering Engine
  - Create topological chain extraction in `src/lib/graph/frame-layout.ts`.
  - Calculate in-degrees, prioritize chain heads (`head`, `prev`, `curr`, etc.), extract linear chains and cycle roots.
  - Compute dynamic coordinates: assign positions based on current chain topological flow, positioning reversed sublists left-to-right (e.g. `4 -> 3 -> null` places 4 at $x=40$ and 3 at $x=260$).
  - Position disjoint chains in parallel rows ($y = 80 + row \times 180$).
  - Support both `dynamic-hierarchical` (default) and `contiguous-tape` (legacy).

- [x] Task 2: Layout State & Canvas Controls
  - Update `useExecutionStore` with `layoutMode: 'dynamic-hierarchical' | 'contiguous-tape'` and `setLayoutMode`.
  - In `src/components/visualizer/LinkedListVisualizer.tsx`, wire `layoutMode` into `computeFrameGraph` and add a layout mode toggle pill in the canvas controls.
  - Update `scripts/sync-fast-slow-pointers.ts`, `src/problems/catalog-fallback.json`, and problem files to configure `algorithm: 'dynamic-hierarchical'`.

- [x] Task 3: Unit Testing & Verification
  - Add comprehensive test suite in `src/lib/graph/__tests__/dynamic-hierarchical-layout.test.ts`.
  - Verify that reversed sublists physically order from left to right.
  - Verify that Reorder List split and merge states render without overlapping spaghetti edges.
  - Verify cycle detection back-edges are preserved.
  - Run full test suite (`bun test`) and TypeScript check (`tsc --noEmit`).
