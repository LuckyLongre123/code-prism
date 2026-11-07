# Debug Session: Happy Number Dynamic Node Rendering in Visualizer

**Status**: resolved  
**Date**: 2026-10-19  
**Issue**: The React Flow visualizer fails to render nodes during time-travel debugging specifically for the 'Happy Number' problem.

## 1. Symptoms & Initial Investigation

- In the React Flow visualizer, selecting 'Happy Number' initially showed nodes on mount (via static `computeInitialGraph`).
- However, as soon as the user clicked "Debug" or "Run" and the time-travel player opened (`isPlayerOpen = true`), all nodes completely disappeared from the canvas (`nodes: [], edges: []`).
- Furthermore, scrubbing the scrubber slider across steps never displayed nodes or pointers.

## 2. Root Cause Analysis

1. **Empty Node Map in Worker Trace**:
   - In `src/lib/worker/executor.worker.ts`, when executing implicit linked list problems (`problemInput.type === 'implicit'`), the worker previously executed:
     ```ts
     tracker.init({}, { initialValue: null });
     ```
   - For implicit lists, the user's code operates on primitive numbers (e.g. `slow = 19`, `fast = 82`), not `ListNode` proxy objects.
   - Because `ExecutionTracker.setVar` only checked `isProxyNode` and `isListNodeLike`, primitive number assignments were stored as scalars in `variables` without ever creating or registering graph nodes in `currentNodes`.
   - Consequently, all 150+ frames had `frame.nodes: {}`.
2. **Visualizer Blanking**:
   - In `src/lib/graph/frame-layout.ts`, `computeFrameGraph(frame, problem)` checks `Object.keys(frame.nodes).length`. Since it was 0, it returned `{ nodes: [], edges: [] }`.
3. **Viewport Fitting Blocked**:
   - In `src/components/visualizer/LinkedListVisualizer.tsx`, the `fitView` effect had an explicit guard `if (isPlayerOpen && frames.length > 0) return;`. As newly discovered dynamic nodes appeared on the canvas, the viewport never adapted or re-centered the camera bounds.

## 3. Solution Applied

1. **`ExecutionTracker` Implicit Mode (`src/lib/tracker/execution-tracker.ts`)**:
   - Implemented `initImplicit(initialValue, getNext?)`:
     - Creates the initial node `node_0` with `value: initialValue` and pointers `head: 'node_0', n: 'node_0'`.
     - Initializes `implicitValueToNodeId` map and `implicitNodeOrder`.
   - Implemented `registerOrGetImplicitNode(value)`:
     - Detects when pointer variables (`slow`, `fast`, `curr`, `head`, `n`) move to newly computed numbers.
     - Bridges intermediate transitions using `implicitGetNext` (e.g. `19 -> 82 -> 68 -> 100 -> 1`).
     - Detects cycle reconnections (e.g. in `n = 2`: `2 -> 4 -> 16 -> ... -> 20 -> 4`), wiring `node_8.nextId = 'node_1'` to form the cycle edge without duplicate node creation.
   - Updated `setVar` to check `isImplicitMode` and register numbers assigned to pointer variables.
2. **Web Worker Integration (`src/lib/worker/executor.worker.ts`)**:
   - Updated both active execution and batch validation loops to invoke `tracker.initImplicit(problemInput.initialValue, problemInput.getNext)`.
   - Updated `createFastTracker` mock tracker to include `initImplicit`.
3. **Implicit Graph Layout (`src/lib/graph/frame-layout.ts`)**:
   - Added `isImplicit` check (`category === 'Implicit Linked Lists'` or `visualizerType === 'implicit-array'`) so implicit number lists omit `node-null` terminal boxes.
   - Preserves cyclic back-edge rendering (`type: 'cycleEdge'`) and self-loops (`1 -> 1`).
4. **Canvas Auto-Layout & Viewport Centering (`src/components/visualizer/LinkedListVisualizer.tsx`)**:
   - Removed the blocking guard on player open.
   - Added an auto-layout effect tracking `nodes.length`: whenever dynamic nodes are discovered as the scrubber advances, React Flow's `fitView` is smoothly triggered with `{ padding: 0.25, minZoom: 0.75, maxZoom: 1.2, duration: 200 }`.

## 4. Automated Verification

- Created [`src/lib/worker/__tests__/happy-number-trace.test.ts`](file:///d:/DEV/mode-trace/src/lib/worker/__tests__/happy-number-trace.test.ts):
  - **Happy Number (n = 19)**: Confirms frame 0 has 1 node (`x: 40, y: 80`), final frame has 5 nodes dynamically rendered (`19 -> 82 -> 68 -> 100 -> 1`), 4 forward edges + 1 self-loop edge on 1, and `fast` pointer on `node_4`.
  - **Unhappy Number (n = 2)**: Confirms all 9 nodes (`2 -> 4 -> ... -> 20`) are discovered, with a cyclic `cycleEdge` connecting node 20 back to node 4.
- All 116 unit & integration tests pass across 22 test files (`bun test`).
- Type check: 0 errors (`bun x tsc --noEmit`).
