# Quick Task 83: Fix Monaco Editor Theme Reset/Blink on Bottom Tab Switch

## Problem Statement

When switching between 'Testcase' and 'Visualizer' tabs in the bottom panel, the Monaco Editor was losing its custom 'Tokyo Night' yellow keywords (`#FFA116`) and reverting to the default `vs-dark` theme (purple/blue keywords).

## Objectives

1. **Global Theme Registration Outside React Lifecycle**:
   - Register `tokyo-night` theme with `monaco.editor.defineTheme('tokyo-night', ...)` once globally outside React.
   - Guard against duplicate registration or re-tokenization resets using idempotency flags.
2. **Strict Editor Memoization**:
   - Memoize `CodeEditor` and isolate it from bottom panel `activeTab` state.
   - Memoize `WorkspaceLayoutInner` and `WorkspaceLayout` via `React.memo`.
   - Wrap `topRightPanel` in `React.useMemo` with `[problem.id]`.
3. **Lock Theme Prop**:
   - Hardcode `theme="tokyo-night"` on all Monaco `<Editor />` instances (`CodeEditor.tsx` and `FloatingCodePanel.tsx`).
   - Eliminate dynamic `theme` prop calculations that could momentarily fall back to `vs-dark`.

## Verification Plan

1. `bun test src/components/editor/__tests__/monaco-theme-consistency.test.ts`
2. `node node_modules/typescript/bin/tsc --noEmit`
3. `bun test`
