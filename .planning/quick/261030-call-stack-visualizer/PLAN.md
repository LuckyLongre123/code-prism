# Feature Plan: Draggable Global Call Stack Visualizer for Debug Mode

## 1. Overview & Objective

Add a foundational, floating, draggable, and resizable **Call Stack** visualizer to Debug Mode.
This panel gives learners immediate visibility into the execution context (the active function frame and global scope), displaying live line numbers, function signatures, and execution badges as they scrub and step through algorithms, while laying the architectural foundation for future recursion and stack-based visualizers.

---

## 2. User Alignments & Architectural Decisions (from Discuss Phase)

1. **Initial Visibility & Toggle**:
   - Opens automatically by default when entering Debug Mode (`runDebug`).
   - A dedicated canvas action bar button with `<Layers />` icon (`Stack`) allows toggling visibility on/off anytime during debugging.
   - An `X` close button and `Minus` minimize button are provided in the panel header.
2. **Default Spawn Position**:
   - Spawned in the bottom-left of the visualizer canvas (`x: 20`, `y: containerH - 260`), cleanly hovering above the timeline player dock and avoiding any overlap with the Floating Code Panel (top-left) or Node Inspector (top-center/right).
3. **Responsive Mobile Isolation**:
   - Hidden entirely on small screens (`hidden md:flex` / `< 768px`) to prevent cluttering compact mobile viewports, while remaining fully accessible and draggable on desktop and tablet screens.
4. **Frame Information**:
   - Top Frame (Active): Function signature (e.g. `hasCycle(head)` or `middleNode(head)`), current execution line (`Line X`), and an active execution status badge (`Active` or `Error`).
   - Bottom Frame (Global): `<global>` context, script entry (`Line 1`), and a `Global` scope badge.

---

## 3. Detailed Implementation Steps

### Phase 1: Execution Store State (`src/lib/store/execution-store.ts`)

- Add state slice:
  - `isCallStackOpen: boolean` (default: `true`)
  - `setIsCallStackOpen: (isOpen: boolean) => void`
  - `toggleCallStack: () => void`
- Lifecycle integration:
  - Inside `runDebug`: enforce `isCallStackOpen: true` so the Call Stack automatically presents itself when debugging initiates.
  - Inside `stopDebugging()` and `reset()`: ensure state is cleanly restored.

### Phase 2: Call Stack Component (`src/components/workspace/CallStackPanel.tsx`)

- Build standalone floating panel with `framer-motion` (`motion.div`, `useDragControls`) and `usePanelResize` (custom resize handles).
- **Header**:
  - Drag handle grip (`GripHorizontal`).
  - Icon: `<Layers className="h-4 w-4 text-easy" />`.
  - Title: `Call Stack`.
  - Count badge: e.g. `2` active frames.
  - Controls: Minimize toggle (`Minus` / `Square`), close button (`X`).
- **Body / Stack Frame List**:
  - Reversed order presentation (top of stack is the most active frame).
  - Frame 0 (Top / Currently Executing):
    - Function signature extracted from problem definition (e.g. `problem.id` or starter code entry function).
    - Current line number dynamically bound to `currentFrame.line`.
    - Status indicator dot (green pulse for active, red for runtime error).
    - Badge: `Active` (`bg-easy/20 text-easy`) or `Error` (`bg-hard/20 text-hard`).
  - Frame 1 (Global Scope):
    - Name: `<global>`
    - Line: `Line 1`
    - Badge: `Global` (`text-muted border border-border/80`).
- **Resizing & Boundary Bounds**:
  - Initial dimensions: `width: 280px`, `height: 190px`.
  - Min dimensions: `minWidth: 220px`, `minHeight: 130px`.
  - Bound to `containerRef` with `dragConstraints={containerRef}`.
  - Styled with LeetCode dark mode styling: `bg-[#1A1A1A]/95 backdrop-blur-md border border-border/80 rounded-xl shadow-xl`.

### Phase 3: Visualizer Canvas Integration (`src/components/visualizer/`)

- In `LinkedListVisualizer.tsx`:
  - Mount `<CallStackPanel problem={problem} containerRef={containerRef} />` inside `VisualizerFlowCanvas`.
  - In canvas top-right action bar, insert the `<Layers />` toggle button between the `</> Code` button and the Full Screen toggle.
  - Add keyboard shortcut listener for `'s'` / `'S'` (toggle call stack).
- In `ArrayVisualizer.tsx` and `TreeVisualizer.tsx`:
  - Integrate toolbar button and mount `<CallStackPanel />` identically for full multi-problem family consistency.

### Phase 4: Unit Testing & Verification

- Create `src/components/workspace/__tests__/call-stack-panel.test.ts`:
  1. Test state management: `isCallStackOpen`, `setIsCallStackOpen`, `toggleCallStack`.
  2. Test `runDebug` auto-open behavior and `stopDebugging` reset.
  3. Test stack frame data generation: active function signature, live line number updates, error frame badges, and global context.
  4. Test responsive hiding (`hidden md:flex`).
- Run full test suite:
  - `node node_modules/typescript/bin/tsc --noEmit`
  - `bun test`
  - Ensure 100% pass rate with 0 regressions.

---

## 4. Edge Cases & Safeguards

- **Pre-execution / Step 0**: If execution has not produced runtime frames yet, display starter function signature and `Line 1` gracefully without throwing.
- **Runtime Errors**: If `currentFrame.event === 'error'` or `currentFrame.error`, the active frame highlights in red (`text-hard`, `border-hard/40`) with an `Error` badge.
- **Full-Screen Mode**: In full-screen visualizer mode, `containerRef` expands to fill the viewport; Call Stack stays clamped to the full-screen canvas without jumping or disappearing.
- **Zero Layout Shift**: Because it is rendered with `absolute` / floating coordinates inside `VisualizerFlowCanvas`, it has zero impact on React Flow canvas nodes or split-pane allotment.
