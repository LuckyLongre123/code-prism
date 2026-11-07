# Quick Task 84: Fix Inline Evaluation Text Rendering in Monaco Editor

## Problem Statement

The Monaco Editor UI was not displaying injected text next to breakpoints (e.g., `while (mid)`), and the execution frame payload was either missing or ignoring the `inlineEvaluation` object. The bottom tracker was also not appending the evaluation formatted text on breakpoint hits.

## Objectives

1. **Fix Worker Payload Construction (`execution-tracker.ts`)**:
   - Ensure AST variables and condition results are attached to frames in `maybePushFrame()` and `evalCond()`.
   - Wrap evaluation in a `try ... catch` safety block so any internal getter/formatting errors fail silently while still emitting the execution frame.
   - Attach pending evaluations before returning frames in `getFrames()`.
2. **Fix Monaco Decoration Mount (`CodeEditor.tsx` & `FloatingCodePanel.tsx`)**:
   - Replace fragile debounced callbacks with dedicated `useEffect` hooks driven directly by `[currentFrame, isDebugMode]`.
   - Update `editor.createDecorationsCollection` immediately with single-frame InjectedText decorations at `model.getLineMaxColumn(currentFrame.line)`.
   - Update `globals.css` with high-specificity `.monaco-editor span.algo-inline-eval-*` rules using `display: inline !important;` and `white-space: pre !important;` to prevent baseline shifting or view line clipping.
3. **Fix Tracker Panel Text (`TimeTravelPlayer.tsx` & `execution-tracker.ts`)**:
   - Format breakpoint messages with `: ${inlineEvaluation.formattedText}` (e.g., `'Breakpoint hit at line 25: [True : mid = Node(1)]'`).
   - In `TimeTravelPlayer.tsx`, compute `displayMessage` to guarantee formatted evaluation text is displayed in the dock.

## Verification

1. `bun test src/lib/instrumentation/__tests__/inline-evaluation.test.ts`
2. `bun test src/components/player/__tests__/time-travel-player.test.ts`
3. `node node_modules/typescript/bin/tsc --noEmit`
4. `bun test` (all 316 tests pass)
