---
status: complete
date: 2026-10-30
slug: fix-monaco-theme-reset-tab-switch
description: "FIX: MONACO EDITOR THEME RESETS WHEN SWITCHING TABS"
---

# Quick Task Summary: Fix Monaco Editor Theme Resets When Switching Tabs

## Objective

Prevent the Monaco Editor from dropping the custom yellow-accented LeetCode dark theme (`#FFA116` keywords, `#1A1A1A` background) when switching between tabs (Testcase -> Visualizer), and enforce `'JetBrains Mono', monospace` font consistently across all editor instances.

## Root Cause

Monaco's theme engine uses a global singleton (`monaco.editor.setTheme`). In `FloatingCodePanel.tsx`, the `theme` prop was passed as `theme === 'dark' ? 'vs-dark' : 'light'`. Whenever the user switched to the Visualizer tab during debug mode, `FloatingCodePanel` mounted and Monaco applied `'vs-dark'`, globally overriding `'leetcode-dark'` on all editors.

## Key Changes

1. **Global Theme Definition & Initialization (`src/lib/monaco/setup.ts`)**:
   - Ensured `monaco.editor.defineTheme('leetcode-dark', LEETCODE_DARK_THEME)` runs unconditionally on every initialization.
   - Added client-side auto initialization via `loader.init()` to ensure `leetcode-dark` is registered before any editor mounts.
   - Added resilient fallbacks for compiler options and language services in test/headless environments.
2. **Synchronized Theme in Floating Code Panel (`src/components/visualizer/FloatingCodePanel.tsx`)**:
   - Replaced `'vs-dark'` with `'leetcode-dark'`.
   - Added `beforeMount={(monaco) => setupMonaco(monaco)}` to guarantee the theme is defined prior to editor mounting.
   - Re-enforced `monaco.editor.setTheme(theme === 'dark' ? 'leetcode-dark' : 'vs')` on mount and theme state change.
   - Set `fontFamily: "'JetBrains Mono', monospace"`.
3. **Primary Editor Consistency (`src/components/editor/CodeEditor.tsx`, `MobileNativeEditor.tsx`)**:
   - Added a `useEffect` listening to `[theme, activeTab]` to re-assert `leetcode-dark` on tab changes.
   - Updated `fontFamily` in `monacoOptions` and `MobileNativeEditor` to strictly use `"'JetBrains Mono', monospace"`.
4. **Defensive Model Markers Check (`src/lib/store/execution-store.ts`)**:
   - Added `typeof monaco?.editor?.getModelMarkers === 'function'` check to prevent crashes in mock or headless environments.
5. **Unit Test Suite (`src/components/editor/__tests__/monaco-theme-consistency.test.ts`)**:
   - Verified yellow-accented tokens (`#FFA116` keywords), global theme setup, dark theme mapping, and font family enforcement.

## Verification

- `node node_modules/typescript/bin/tsc --noEmit`: 0 errors.
- `bun test`: All 283 tests across 54 files passing (0 failures).
