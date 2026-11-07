# Quick Task: Fix Monaco Editor Theme Resets When Switching Tabs

## Task Description

The user prefers a specific yellow-accented color scheme (`leetcode-dark` with yellow keyword `#FFA116` and dark `#1A1A1A` background) in the Monaco editor. Currently, switching to the 'Visualizer' tab causes the Monaco editor to drop this custom theme and revert to a default dark scheme (`vs-dark`), and can revert font to Consolas.

## Root Cause

Monaco's `monaco.editor.setTheme` operates as a global singleton across all editor instances in the window. `FloatingCodePanel.tsx` had `theme={theme === 'dark' ? 'vs-dark' : 'light'}`. When switching to the Visualizer tab during debug mode, `FloatingCodePanel` mounted and invoked `setTheme('vs-dark')`, overwriting `leetcode-dark` for the primary `CodeEditor` as well. Furthermore, fonts in `CodeEditor`, `FloatingCodePanel`, and `MobileNativeEditor` were falling back to system monospace instead of `'JetBrains Mono', monospace`.

## Key Changes

1. **Global Theme Registration & Setup (`src/lib/monaco/setup.ts`)**:
   - Ensure `monaco.editor.defineTheme('leetcode-dark', LEETCODE_DARK_THEME)` is executed on every mount/setup and initialized via `loader.init()`.
   - Add operator and delimiter styling tokens.
   - Defensive checks for optional Monaco compiler properties.
2. **Eliminate 'vs-dark' from Visualizer (`src/components/visualizer/FloatingCodePanel.tsx`)**:
   - Change `theme` prop to `theme === 'dark' ? 'leetcode-dark' : 'vs'`.
   - Call `setupMonaco(monaco)` in `beforeMount`.
   - Synchronize `monaco.editor.setTheme(theme === 'dark' ? 'leetcode-dark' : 'vs')` on mount and theme state change.
   - Set editor font family strictly to `'JetBrains Mono', monospace`.
3. **Primary Editor Consistency (`src/components/editor/CodeEditor.tsx`, `MobileNativeEditor.tsx`)**:
   - Add `useEffect` on `[theme, activeTab]` to re-enforce `leetcode-dark` on tab changes.
   - Enforce `'JetBrains Mono', monospace` font in options and textarea styles.
4. **Resilience & Testing (`src/lib/store/execution-store.ts`, `monaco-theme-consistency.test.ts`)**:
   - Defensively verify `typeof monaco?.editor?.getModelMarkers === 'function'`.
   - Add unit tests covering `leetcode-dark` theme definitions, `setupMonaco` registration, and font family enforcement.

## Verification

- `bun test src/components/editor/__tests__/monaco-theme-consistency.test.ts`
- `node node_modules/typescript/bin/tsc --noEmit`: 0 errors
- `bun test`: All 283 tests across 54 files passing
