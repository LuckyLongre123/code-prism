---
status: resolved
trigger: "The code editor STILL resets to the default code when switching between TypeScript and JavaScript"
created: 2026-10-18T19:21:00.000Z
updated: 2026-10-18T19:24:00.000Z
root_cause: "Programmatic model updates (model.setValue, model language switch, or initial onMount restoration) dispatched Monaco's onDidChangeContent event. The onChange handler in CodeEditor was firing debouncedSave without checking if the change was programmatic or user-initiated, and was referencing stale closure variables (`language` instead of `languageRef.current`). Consequently, switching from TS to JS caused the incoming JS default starter code to be scheduled to save under 'typescript', overwriting the user's custom code in localStorage 500ms later."
fix: "Implemented `isSwitchingRef`, `isHydratingRef`, and `programmaticValueRef` guard flags in `CodeEditor.tsx`. `debouncedSave` and `onChange` now ignore all events triggered during mount, problem change, and language switching. In addition, `languageRef.current` is strictly used for all persistence operations instead of closure variables, and pending debounce timers are cleared immediately before switching languages."
verification: "Added regression test in `src/components/editor/__tests__/code-editor-mount.test.ts` verifying that simulated Monaco onDidChangeContent events fired with default starter code during language switches are strictly blocked and never overwrite user custom code in localStorage. Full test suite passes (55 tests across 11 files)."
files_changed:
  - src/components/editor/CodeEditor.tsx
  - src/components/editor/__tests__/code-editor-mount.test.ts
---

## Symptoms

- expected: Custom code typed in TypeScript is preserved in localStorage when switching to JavaScript and back to TypeScript.
- actual: Switching to JavaScript and back to TypeScript causes the editor to reset to the default starter code.
- errors: None reported in console; localStorage cache was silently overwritten by default starter code.
- timeline: Observed when switching languages after adding per-problem per-language persistence.
- reproduction:
  1. Type custom code in TS.
  2. Switch language to JS.
  3. Switch language back to TS. Custom TS code was lost and replaced with default code.

## Root Cause

When the user switched languages (e.g. from TS to JS):

1. `model.setValue(targetCode)` was called with the incoming JS starter code.
2. Monaco immediately fired `onDidChangeContent`, triggering `@monaco-editor/react`'s `onChange`.
3. The `onChange` handler was not guarding against programmatic updates, and called `debouncedSave(language, nextVal)` where `language` in that render closure was still `'typescript'` and `nextVal` was the JS starter code.
4. When the debounce timer fired, it wrote the JS starter code into `localStorage` under `typescript`, destroying the user's custom code.

## Fix

1. Added `isSwitchingRef` (active during language switch), `isHydratingRef` (active during mount), and `programmaticValueRef` (matching value set by code).
2. Inside `debouncedSave` and `onChange`, if `isSwitchingRef.current || isHydratingRef.current`, the event is completely ignored.
3. Updated all persistence and reset calls to always use `languageRef.current` rather than render closure variables.
4. Added timeout settling window (150ms) to ensure all asynchronous Monaco buffer and language notifications complete before allowing `onChange` to persist.

## Verification

- Unit test in `src/components/editor/__tests__/code-editor-mount.test.ts` simulates the exact race condition and asserts `loadProblemCode(problemId).typescript` is never overwritten.
- All 55 tests pass in `bun test`.
- TypeScript verification passes with 0 errors via `bun x tsc --noEmit`.
