---
task: Overhaul mobile performance, fix Debugger state desync, and optimize UI layouts for small screens
date: 2026-10-19
status: in-progress
---

# Quick Task Plan: Mobile Performance Overhaul, Debugger Desync & UI Layout Optimization

## Objective

Address mobile performance, debugger state desync, layout overflow, and test case navigation issues:

1. Ensure global footer renders correctly on all static/list pages (including `/`, `/problems`, etc.) and is ONLY hidden on the specific active coding workspace route `/workspace/[id]`.
2. Move the "Resume Debugger" button out of the normal document flow to a fixed position (`fixed bottom-6 right-6 z-50 shadow-lg`) so it's always accessible on low-height mobile screens.
3. Eliminate mobile lag: disable global click ripple on `< 768px` and wrap React Flow custom nodes (`LinkedListNode`, `CycleEdge`) in `React.memo`.
4. Strict "Stop Debug" teardown: reset `isDebugMode: false`, exit fullscreen, clear `frames: []`, close panels (`isPlayerOpen: false`, `isFloatingCodeOpen: false`), and reset `activeTab: 'visualizer'`.
5. Error Guard & Instant Case Switch: NEVER open debugger on syntax or runtime errors; route directly to 'Test Result' tab with error details. Prevent 'Initializing debugger...' freeze on case switch.
6. Compact Dropdown UI: Replace horizontal 'Case 1', 'Case 2' pills with styled `<select>` dropdowns in both the Result panel and Fullscreen header.

## Proposed Changes

### 1. `src/components/footer/Footer.tsx` & `src/app/problems/page.tsx`

- In `Footer.tsx`, refine route check to only match active workspace coding routes: `/^\/workspace\/[^/]+/`.
- Create `src/app/problems/page.tsx` that exports `ProblemLibraryPage` so `/problems` renders the list page with the footer intact.

### 2. `src/components/visualizer/LinkedListVisualizer.tsx`

- Replace inline/canvas-bottom Resume button with a fixed floating action button: `fixed bottom-6 right-6 z-50` when `frames.length > 0 && (!isPlayerOpen || !isDebugMode)`.
- Replace horizontal testcase pills in Fullscreen header with a compact styled `<select>` dropdown.

### 3. `src/components/ui/ClickEffect.tsx`

- Skip ripple generation if `window.innerWidth < 768` (mobile screens).

### 4. `src/components/visualizer/LinkedListNode.tsx` & `CycleEdge.tsx`

- Wrap both components in `React.memo` to eliminate aggressive re-renders during scrubber time-travel.

### 5. `src/lib/store/execution-store.ts`

- Enhance `stopDebugging()`: reset `isDebugMode: false`, `isPlayerOpen: false`, `isFloatingCodeOpen: false`, `visualizerFullscreen: false`, `frames: []`, `isPlaying: false`, `currentStep: 0`, and `activeTab: 'visualizer'`.
- In `runDebug`:
  - If `response.error` occurs, always set `activeTab: 'result'`, `isDebugMode: false`, `isPlayerOpen: false`, `visualizerFullscreen: false`, and clear `frames: []`. Never leave player open.
  - In `catch`, route directly to `activeTab: 'result'` with `isPlayerOpen: false`, `isDebugMode: false`.

### 6. `src/components/visualizer/ExecutionResultCard.tsx`

- Replace horizontal pill list with a compact dropdown selector with check/cross indicators and a status badge.

## Verification

- Run `bun test` to verify all 128 tests pass.
- Run `bun x tsc --noEmit` to verify type safety.
- Test footer visibility on static pages vs `/workspace/[id]`.
- Verify mobile ripple suppression and fixed Resume button.
