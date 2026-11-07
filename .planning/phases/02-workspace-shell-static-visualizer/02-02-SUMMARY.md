---
phase: 02-workspace-shell-static-visualizer
plan: 02
status: complete
date: 2026-10-13
commit: 2eff74b
requirements_covered: [EDIT-01, EDIT-02, EDIT-04, EDIT-05]
---

# Plan 02-02 Summary: Monaco Editor with Scalable Language Dropdown & ListNode IntelliSense

## Objective Achieved

Integrated the Monaco Editor into the Top-Right panel of the workspace with a scalable language selector supporting TypeScript and JavaScript, full `ListNode` IntelliSense/autocomplete via extraLibs, Format and Reset actions with confirmation modal, and a custom LeetCode dark theme synced with the global theme store.

## Deliverables

1. **`setup.ts`**:
   - Registered custom `'leetcode-dark'` theme (`#1A1A1A` background, `#262626` line highlight, `#595959` gutter).
   - Configured TypeScript and JavaScript compiler defaults (`ES2020`, `allowNonTsExtensions: true`).
   - Injected global `ListNode` class declaration (`val: number`, `next: ListNode | null`) via `addExtraLib`.
2. **`EditorToolbar.tsx` & `ResetConfirmModal.tsx`**:
   - Language selector dropdown menu with decoupled `SUPPORTED_LANGUAGES` (currently TypeScript and JavaScript).
   - "Format Code" action button running Monaco's document formatter.
   - "Reset Code" action button with modal dialog preventing accidental template overwrites.
3. **`CodeEditor.tsx`**:
   - Dynamically mounted `@monaco-editor/react` with theme synchronization (`leetcode-dark` vs `vs`).
   - Handled keyboard shortcut `Ctrl+Enter` / `Cmd+Enter` for running code.
   - Bottom action bar with prominent "Run Code" button (`bg-easy text-black font-semibold`).
4. **`WorkspaceContent.tsx`**:
   - Mounted `CodeEditor` with `key={problem.id}` to cleanly handle problem switching.

## Verification

- `bun x tsc --noEmit` &rarr; 0 errors.
- `bun run lint` &rarr; 0 errors.
- Commit: `2eff74b` (`feat(02-02): implement Monaco editor with JS/TS language selector, format/reset toolbar, and ListNode autocomplete`).
