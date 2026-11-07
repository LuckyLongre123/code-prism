# Quick Plan: Upgrade Time-Travel Debugger UI & Fix State Leak on Testcase Switch

## Problems & Scope

1. **Recoverable & Minimizable Code Panel**: Clicking 'X' on the floating code panel should not permanently close it; instead, it sets `isFloatingCodeOpen` to `false` and displays a subtle draggable pill chip showing the main function signature (e.g. `</> hasCycle()`). Clicking the chip restores the panel.
2. **Draggable & Resizable Player Dock**: Wrap the bottom Time-Travel controls dock in `react-rnd`'s `<Rnd>`. Allow free dragging around the canvas (with `bounds="parent"` and header drag handle) and width resizing (lock height).
3. **Cross-Device Responsiveness**: Compute default initial x/y coordinates and dimensions dynamically based on window/container bounds. On mobile screens (`max-md`, < 768px), disable dragging/resizing and snap to a fixed bottom-sheet layout.
4. **Fix State Leak on Testcase Switch**: Ensure switching test cases in active debug session preserves `isDebugMode = true`, `isPlayerOpen = true`, only resets `currentStep = 0`, and smoothly loads new frames without unmounting the tracker UI.

## Proposed Changes

### 1. `src/lib/store/execution-store.ts`

- In `setActiveTestCaseIndex`: Preserve `isDebugMode` and ensure `isPlayerOpen` stays `true` when in debug mode.
- In `runDebug`: If `caseIndex !== undefined`, allow execution even if a prior state was resolving, and strictly maintain `isDebugMode: true` and `isPlayerOpen: true`.

### 2. `src/components/player/TimeTravelPlayer.tsx`

- Wrap dock inside `react-rnd`'s `<Rnd>`.
- Enable horizontal resizing only (`enableResizing={{ right: true, left: true, ... }}`).
- Add `dragHandleClassName="player-dock-drag-handle"` on the header row.
- Support `isMobile` check to disable dragging/resizing on mobile (<768px) and snap dock to bottom (`fixed inset-x-2 bottom-2`).
- Prevent unmounting when frames are loading: show a clean loading indicator inside dock when `frames.length === 0` instead of returning `null`.

### 3. `src/components/visualizer/FloatingCodePanel.tsx`

- When `isFullscreen && !isFloatingCodeOpen`, render a small, draggable chip `<Rnd enableResizing={false} bounds="parent">` with button displaying `</> ${functionSignature}` and optional line badge.
- Clicking the chip sets `setIsFloatingCodeOpen(true)`.
- Support mobile responsiveness: on `< 768px`, disable drag/resize and format nicely.

### 4. `src/components/visualizer/LinkedListVisualizer.tsx`

- Render `<TimeTravelPlayer />` when `(isPlayerOpen || isDebugMode)`.

## Verification

- Unit tests for testcase switching with debug mode preservation.
- Full test suite run (`bun test`).
- Type check (`bun x tsc --noEmit`).
- Production build validation (`bun run build`).
