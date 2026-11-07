# Quick Task 261106-upg: Dynamic-Hierarchical Layout for LinkedListVisualizer - Context

## Problem

The current "contiguous-tape" layout algorithm pins linked list nodes to static horizontal coordinates ($y = 80$, $x = colIdx \times 220 + 40$) sorted strictly by their initial creation IDs (`node_0`, `node_1`, `node_2`, `node_3`).
When a list is reversed or reordered (such as in Reorder List #143 or Reverse Linked List #206), backwards and cross-chain edges are drawn overlapping back and forth over the static sequence, creating visual spaghetti where nodes appear to have multiple outgoing edges and arrows criss-cross.

## Solution

1. **Dynamic-Hierarchical Layout Engine**:
   - Recalculate node positions on every frame based on their CURRENT topological connections (`next` pointers), not their creation history.
   - Decompose the directed graph of nodes into topological chains / sublists starting from natural heads (nodes with in-degree 0, prioritizing `head`, `prev`, `curr`, `first`, `second`, etc.) or cycle roots.
   - For reversed sublists (e.g., `4 -> 3 -> null`), physically position node 4 at column 0 ($x = 40$) and node 3 at column 1 ($x = 260$), maintaining a natural left-to-right logical flow.
   - Arrange disjoint sublists (e.g., during Reorder List split or reverse) on clean parallel horizontal tiers ($y = 80 + row \times 180$).
   - When lists are merged, seamlessly flow the unified chain across a single horizontal row with clean straight forward edges.
   - Seamlessly preserve cycle routing for cyclic lists (`cycleEdge` curving underneath).
2. **Layout Mode Configuration & Quick Toggle**:
   - Support both `'dynamic-hierarchical'` (default) and `'contiguous-tape'` (legacy).
   - Add state in `useExecutionStore` (`layoutMode`, `setLayoutMode`).
   - Add a sleek floating Layout Mode toggle button on `VisualizerFlowCanvas`.
   - Update `reorder-list` and related configs in problem registry and sync script to specify `layoutInstruction: { algorithm: 'dynamic-hierarchical' }`.
3. **Verification**:
   - Unit tests covering dynamic topological ordering, reversed sublist left-to-right placement, multi-chain parallel rows, and cycle edge preservation.
   - Zero regressions across existing test suite (`bun test`).
