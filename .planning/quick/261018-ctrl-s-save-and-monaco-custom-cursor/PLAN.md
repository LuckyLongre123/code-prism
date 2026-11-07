# Quick Task 35: Monaco Ctrl+S Save Interception & Custom Cursor Override

## Goal

Implement custom Ctrl+S save interception in Monaco Editor with state-aware inline toolbar feedback ("Saving..." / "Auto-saved") and a themed toast notification ("Code saved locally"), and enforce seamless custom cursor inheritance across all Monaco Editor surfaces (overriding the default browser I-beam cursor).

## Key Implementations

1. **Monaco Custom Cursor Override (`src/app/globals.css` & `src/components/ui/CustomCursorEngine.tsx`)**:
   - In `globals.css`, add strict rules targeting `.monaco-editor`, `.monaco-editor .monaco-mouse-cursor-text`, `.monaco-editor .margin`, `.monaco-editor .lines-content`, `.monaco-editor .view-line`, `.monaco-editor .view-lines`, etc., setting `cursor: var(--cursor-default) !important;`.
   - In `CustomCursorEngine.tsx`, inject/update a dynamic `<style id="algotrace-cursor-overrides">` rule applying the exact active cursor URL with `!important`.
   - Guarantees seamless transition from workspace panels into Monaco without flickering and preserves custom cursor over editable code instead of defaulting to browser I-beam.

2. **Themed Toast Component (`src/components/ui/Toast.tsx`)**:
   - Modern, lightweight toast styled with Tailwind semantic tokens: `bg-panel`, `border-border`, `text-foreground`, `shadow-lg`, `backdrop-blur-md`.
   - Displays check icon in `text-easy` and message: "Code saved locally".
   - Automatically auto-dismisses after 2 seconds.

3. **Inline Editor Save Status (`src/components/editor/EditorToolbar.tsx`)**:
   - Add state-aware inline indicator between language dropdown and action buttons.
   - While typing or explicitly saving: displays pulsing accent dot with `"Saving..."`.
   - Once localStorage operation completes: displays green indicator with `"Auto-saved"`.

4. **Ctrl+S Key Interception & Storage Sync (`src/components/editor/CodeEditor.tsx`)**:
   - Register `editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, ...)` inside `handleOnMount`.
   - Add window keydown listener for `Ctrl+S` / `Cmd+S` to completely prevent the default browser HTML save dialog.
   - Explicitly triggers `saveProblemCode(problem.id, language, code)` in `safeLocalStorage`, updates `saveStatus`, and triggers the themed Toast popup.

5. **Testing & Verification**:
   - Unit tests for Toast rendering and Ctrl+S storage synchronization.
   - Run `bun test`, `bun x tsc --noEmit`, and `bun run build`.
