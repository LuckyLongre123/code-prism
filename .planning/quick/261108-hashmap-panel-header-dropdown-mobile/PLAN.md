# Quick Task 114: Draggable HashMap Panel, Panels Header Dropdown & Mobile Responsiveness

## Execution Steps

### Step 1: Type Definitions & Map Serialization
- Update `src/types/index.ts`:
  - Add `SerializedMapEntry`: `{ key: string; keyType: string; val: unknown; valType: string }`.
  - Add `_maps?: Record<string, SerializedMapEntry[]>` to `Frame`.
- Update `src/lib/tracker/execution-tracker.ts`:
  - Implement `snapshotMaps()` helper that extracts all Map instances in current scope stack, formats keys and values, and attaches `_maps` to emitted frames.
  - Intercept Map mutation methods (`set`, `delete`, `clear`) so `map.set()` triggers tracking and frame emission.
  - In `setVar()`: detect when a `Map` is declared or assigned, wrap it to intercept mutations, and record it in tracked maps.
- Update `src/lib/worker/executor.worker.ts`:
  - Ensure `sanitizePayload` handles `Map` safely without `DataCloneError`, preserving `_maps` data.

### Step 2: Floating HashMap Panel Component
- Create `src/components/visualizer/FloatingHashMapPanel.tsx`:
  - Draggable & resizable container using `framer-motion` and `usePanelResize`.
  - Header with Drag Handle, Database/Hash icon, entry counter, and Close button.
  - Glassmorphic table / grid: `Key [type] -> Value [type]`.
  - Responsive mode: on `< 768px`, renders as docked bottom sheet with `width: 100%`, restricted height, and drag disabled.
  - Tab selector when multiple maps exist in scope.

### Step 3: State Management for HashMap Panel
- Update `src/lib/store/execution-store.ts`:
  - Add `isFloatingHashMapOpen: boolean`.
  - Add `toggleFloatingHashMap: () => void`.
  - Add `setIsFloatingHashMapOpen: (isOpen: boolean) => void`.
  - Implement auto-open logic when `_maps` has entries and panel hasn't been explicitly closed.
  - Reset `isFloatingHashMapOpen: false` on debug exit.
  - Implement mobile single-panel enforcement (< 768px): opening one panel closes the others.

### Step 4: Consolidate Header Toggles into 'Panels' Dropdown
- Update `src/components/visualizer/StandardExecutionPanel.tsx`:
  - Replace individual inline buttons (`Code`, `Stack`, `Vars`) with a sleek `Panels` dropdown menu (`LayoutGrid` icon).
  - Include toggleable checklist: Code Editor, Call Stack, Variables, Hash Maps.
  - Mount `<FloatingHashMapPanel containerRef={containerRef} isDebugMode={isDebugMode} />`.

### Step 5: Verification & Quality Assurance
- Add unit test suite for Map serialization and tracking:
  - `map.set()` and `map.delete()` tracking.
  - `_maps` payload format with explicit types.
- Add unit tests for `FloatingHashMapPanel` and `Panels` dropdown.
- Run `bun test` across the full test suite.
- Run `tsc --noEmit`, `npx eslint src --fix`, and `npx prettier --write .`.

