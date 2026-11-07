# Quick Task: Upgrade Time-Travel Player to IDE-Level Debugger

**Task ID**: 41
**Date**: 2026-10-19
**Status**: in-progress

## Goals

1. **Frame Noise Reduction (Smart Filtering)**:
   - In `src/lib/tracker/execution-tracker.ts`, filter out redundant micro-steps from internal helper loops (e.g. digit squaring in Happy Number).
   - Only emit/save a frame if a tracked pointer changes, a node mutates, or a significant block-level variable updates.
   - Discard duplicate consecutive frames where the visual state of the graph doesn't change.
   - Retain execution step counting and step limit enforcement (`MAX_FRAMES = 1000`) for infinite loop protection.
2. **Monaco Editor Line Highlighting**:
   - In `src/components/editor/CodeEditor.tsx`, read `currentStep`, `frames`, and `isPlayerOpen` from `useExecutionStore`.
   - Read `currentFrame.line` and use `editor.deltaDecorations` to dynamically highlight the currently executing line with a custom CSS class (`algo-executing-line`) and subtle glyph.
   - Reveal executing line in viewport using `editor.revealLineInCenterIfOutsideViewport`.
   - Clear decorations when player is closed or no line is executing.
   - Add styles to `src/app/globals.css`.
3. **In-Visualizer Testcase Switcher**:
   - In `src/components/visualizer/LinkedListVisualizer.tsx`, in the visualizer tab's top-right header right next to the Fullscreen icon, replace static case text with clean minimal pills/dropdown for switching between 'Case 1', 'Case 2', etc.
   - Also provide switcher in `VisualizerFlowCanvas` when in fullscreen mode.
   - Instantly swap the active visualizer state and smoothly fit the canvas view.
4. **Auto-Fullscreen on Debug**:
   - Add `visualizerFullscreen`, `setVisualizerFullscreen`, and `toggleVisualizerFullscreen` to `useExecutionStore`.
   - Update `triggerDebug` / `runDebug`:
     - If pre-run TypeScript validation fails or execution yields a compilation/runtime error: stay in normal view (`visualizerFullscreen: false`) and switch to `Test Result` tab (`activeTab: 'result'`).
     - If code compiles and runs without critical errors: switch to `visualizer` tab, open player, and automatically trigger the Fullscreen state (`visualizerFullscreen: true`).
   - Wire `VisualizerFlowCanvas` and header fullscreen buttons to use `useExecutionStore`.

## Verification Steps

1. Run `bun test` to ensure all existing 116 unit tests continue to pass.
2. Run Happy Number trace test and verify frame count is reduced from 151+ to ~10-15 frames.
3. Test line highlighting, auto-fullscreen, and testcase switcher.
4. Run `bun x tsc --noEmit` and `bun run build`.
