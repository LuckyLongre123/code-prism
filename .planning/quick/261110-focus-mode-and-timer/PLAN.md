# Quick Task Plan: Focus Mode & Navbar Timer/Stopwatch

## Scope
1. **Focus Mode (`isFocusMode`)**:
   - Add `isFocusMode`, `setIsFocusMode`, and `toggleFocusMode` to `useExecutionStore` (`src/lib/store/execution-store.ts`).
   - Create `getEditorFocusOptions` (`src/lib/monaco/focus-options.ts`) to disable `quickSuggestions`, `suggestOnTriggerCharacters`, `parameterHints`, `snippetSuggestions`, and word/suggest popups when active, and restore defaults when inactive.
   - Add a `Focus` toggle button with `Expand`/`Shrink` icon to `EditorToolbar` and bind full-workspace expansion + Escape dismissal in `CodeEditor` and `WorkspaceLayout` (setting background sidebars/bottom panel `inert` + `invisible` without mutating user Allotment split sizes).
2. **Timer / Stopwatch (`WorkspaceTimer` & `useTimerStore`)**:
   - Implement global drift-free `useTimerStore` (`src/lib/store/timer-store.ts`) defaulting to `status: "idle"` (OFF).
   - Build `WorkspaceTimer` (`src/components/navbar/WorkspaceTimer.tsx`) with accessible `Stopwatch` and `Timer` tabs inside a popover, `Start Stopwatch` button, `Hours`/`Minutes` numeric inputs + presets + `Start Timer` button, and active navbar pill showing live `HH:MM:SS` readout with inline Pause/Resume & Reset buttons.
   - Isolate the 1Hz tick inside `TimerDigitalReadout` so parent workspace/navbar components do not re-render every second.
3. **Verification**:
   - Unit tests in `src/components/editor/__tests__/focus-mode.test.tsx` and `src/components/navbar/__tests__/workspace-timer.test.tsx`.
   - TypeScript (`tsc --noEmit`), ESLint, and full `bun test` suite.
