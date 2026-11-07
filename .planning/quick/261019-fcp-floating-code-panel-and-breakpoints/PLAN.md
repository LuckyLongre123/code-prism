# Quick Task 42: Draggable Floating Code Panel & Interactive Breakpoints

## Goal

Implement a high-productivity full-screen debugging experience:

1. Draggable, resizable floating code panel (`react-rnd`) over the React Flow visualizer in fullscreen mode with a synced, read-only Monaco editor and active line highlight.
2. Interactive breakpoints in the Monaco gutter (`GUTTER_GLYPH_MARGIN` onMouseDown) rendered with standard red circle glyphs.
3. Checkpoint navigation in the Time-Travel Player dock to step backward and forward between user-defined breakpoints.
4. Breakpoint visualization markers on the timeline scrubber track.

## Planned Changes

### 1. Execution Store Extensions (`src/lib/store/execution-store.ts`)

- State:
  - `breakpoints: number[]` (unique line numbers)
  - `isFloatingCodeOpen: boolean` (default: true in fullscreen, toggleable)
- Actions:
  - `toggleBreakpoint: (line: number) => void`
  - `setBreakpoints: (lines: number[]) => void`
  - `clearBreakpoints: () => void`
  - `setIsFloatingCodeOpen: (open: boolean) => void`
  - `toggleFloatingCode: () => void`
  - `jumpToNextBreakpoint: () => void`: finds next frame where `breakpoints.includes(frame.line)` and sets `currentStep`
  - `jumpToPreviousBreakpoint: () => void`: finds previous frame where `breakpoints.includes(frame.line)` and sets `currentStep`

### 2. Interactive Breakpoints in Main Code Editor (`src/components/editor/CodeEditor.tsx` & `globals.css`)

- Configure Monaco editor with `glyphMargin: true`.
- Listen to `editor.onMouseDown` and detect `e.target.type === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN`.
- When clicked, toggle the clicked line in `useExecutionStore.getState().toggleBreakpoint(lineNumber)`.
- Render breakpoint decorations using `glyphMarginClassName: 'algo-breakpoint-glyph'` for all active breakpoints.
- Add CSS in `globals.css` for `.algo-breakpoint-glyph` / `.monaco-editor .algo-breakpoint-glyph` (vibrant red circle with soft glow).

### 3. Floating Code Panel in Fullscreen Visualizer (`src/components/visualizer/FloatingCodePanel.tsx` & `LinkedListVisualizer.tsx`)

- Install `react-rnd` (completed).
- Create `FloatingCodePanel.tsx`:
  - Uses `<Rnd>` with default bounds (e.g. top-right or top-left, width: 440px, height: 360px).
  - Drag handle header with "Execution Code Context", active line badge, and close/minimize button.
  - Mounts a read-only Monaco Editor instance displaying `currentCode`.
  - Subscribes to `currentFrame.line` to highlight executing line.
  - Also displays breakpoint glyphs and allows toggling breakpoints directly from fullscreen.
- In `LinkedListVisualizer.tsx`:
  - When `visualizerFullscreen` is true, render `FloatingCodePanel` (if `isFloatingCodeOpen` is true).
  - Add a toggle button in the fullscreen header to show/hide the floating code panel.

### 4. Checkpoint Navigation & Scrubber Markers (`TimeTravelPlayer.tsx` & `TimelineScrubber.tsx`)

- In `TimeTravelPlayer.tsx`:
  - Add "Prev Breakpoint" and "Next Breakpoint" buttons (`SkipBack` / `SkipForward` with breakpoint indicator or dedicated icons).
  - Hook them up to `jumpToPreviousBreakpoint` and `jumpToNextBreakpoint`.
  - Disable buttons if no active breakpoints or no earlier/later breakpoint frames exist.
- In `TimelineScrubber.tsx`:
  - Read `breakpoints` and `frames`.
  - Identify frames matching breakpoints: calculate percentage `(idx / (totalSteps - 1)) * 100%`.
  - Render small red marker pips on the scrubber track for visual checkpoints.

### 5. Automated Tests & Verification

- Unit test in `src/lib/store/__tests__/execution-store.test.ts` for breakpoint toggling and next/previous jump logic.
- Run `bun test` and `bun run build`.
