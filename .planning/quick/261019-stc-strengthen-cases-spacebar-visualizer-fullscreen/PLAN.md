# Quick Task 40: Strengthen Cycle Test Cases, Fix Spacebar Conflict, and Visualizer Fullscreen Toggle

## Goal

Resolve three critical user experience and algorithm verification issues:

1. Prevent false-positive passes in Linked List Cycle when incorrect logic advances pointers by 1 step, by adding a multi-node linear testcase (`[1, 2, 3], pos: -1`).
2. Fix the global Spacebar keydown listener preventing users from typing space characters in the Monaco editor by checking `document.activeElement` and Monaco DOM markers.
3. Add a dedicated Maximize / Fullscreen icon button to the top-right corner of the React Flow Visualizer canvas with `Escape` key exit support and viewport resize fitting.

## Planned Changes

### 1. Strengthen Test Cases (`src/problems/linked-list-cycle.ts`)

- Add default testcase `cycle-5`:
  - `id: 'cycle-5'`
  - `name: 'No Cycle: Multi-node linear list'`
  - `input: { list: [1, 2, 3], pos: -1 }`
  - `expected: false`
  - `explanation: 'Linear list with multiple nodes pointing to null has no cycle.'`
- Verify that flawed pointer logic (where `fast = fast.next` advances by 1 step) fails on this case with `Wrong Answer`.

### 2. Fix Spacebar Conflict (`src/components/player/useKeyboardShortcuts.ts`)

- Update `isEditableElement` to inspect both `e.target` and `document.activeElement` for:
  - `INPUT`, `TEXTAREA`, `SELECT`
  - `isContentEditable`
  - `role === 'textbox'` or `getAttribute('role') === 'textbox'`
  - Class name containing `monaco-editor`, `inputarea`, or `monaco-mouse-cursor-text`
  - Closest ancestor matching `.monaco-editor`, `.inputarea`, `.monaco-mouse-cursor-text`, or `[role="textbox"]`
- In `handleKeyDown`, check `if (isEditableElement(e.target) || isEditableElement(document?.activeElement)) return;` so `e.preventDefault()` is never called when typing in Monaco or text inputs.

### 3. Visualizer Fullscreen Canvas (`src/components/visualizer/LinkedListVisualizer.tsx`)

- In `VisualizerFlowCanvas`:
  - Add `const [isFullscreen, setIsFullscreen] = useState(false);`
  - Add `Escape` keydown handler to exit fullscreen.
  - Dynamically toggle container class between `relative h-full w-full` and `fixed inset-0 z-50 w-screen h-screen bg-background`.
  - Add top-right corner button with `Maximize2` / `Minimize2` icon, clear tooltip, and aria-label.
  - Re-center/fit the graph on toggle via React Flow `fitView`.

### 4. Tests & Verification

- Add unit test in `src/lib/worker/__tests__/strict-validation.test.ts` verifying that flawed 1-step cycle logic fails on `cycle-5`.
- Add unit test in `src/components/player/__tests__/keyboard-shortcuts.test.ts` verifying `isEditableElement` against `.inputarea` and `role="textbox"` as well as `document.activeElement`.
- Run `bun test` and `bun run build`.
