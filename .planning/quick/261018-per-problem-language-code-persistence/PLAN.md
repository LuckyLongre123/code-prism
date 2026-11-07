# Quick Task 29: Per-Problem, Per-Language Code Persistence with Debounced Auto-Save

**Date:** 2026-10-18  
**Status:** In Progress

## Context & Objectives

- **Problem**: User code changes are lost on full page reloads, cross-problem navigations, or when switching languages if only kept in memory.
- **Goal**:
  1. **Persistent Cache Architecture**: Save code in `localStorage` under key `algotrace_code_{problem.id}` storing JSON `{ typescript: '...', javascript: '...' }`.
  2. **Debounced Auto-Save**: In `CodeEditor.tsx`, auto-save on Monaco's `onChange` event with 500ms debounce. Flush immediately before language switches or unmount. Wrap in strict try/catch via `safeLocalStorage`.
  3. **Restore on Mount & Switch**: On mount, problem change, or language dropdown switch, restore saved code from `localStorage` if present; fallback to `starterCode`.
  4. **Reset Button Logic**: Clear the active language's cached code from `localStorage` and immediately reset editor to `starterCode`.

## Implementation Details

1. In `src/lib/storage/safe-storage.ts`:
   - Export typed helpers `getProblemStorageKey(problemId)`, `loadProblemCode(problemId)`, `saveProblemCode(problemId, language, code)`, `resetProblemCode(problemId, language)`.
2. In `src/components/editor/CodeEditor.tsx`:
   - Use `loadProblemCode` on mount, problem change, and language switch.
   - Implement debounced auto-save (500ms) with immediate flush on language change and cleanup on unmount.
   - In `handleReset`, call `resetProblemCode(problem.id, language)` and restore starter code.
3. In `src/lib/storage/__tests__/code-storage.test.ts`:
   - Unit tests for persistence, isolation across problems and languages, and reset behavior.
4. In `src/components/editor/__tests__/code-editor-mount.test.ts`:
   - Unit tests verifying persistence and restoration across mounts and language switches.
