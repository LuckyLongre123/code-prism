# Quick Plan: Fix Browser Tracking Prevention Storage Warning & Monaco ERR Canceled Error

Fix the browser Tracking Prevention storage warning and the Monaco Editor 'ERR Canceled' console error.

## Changes

1. Safe LocalStorage Wrappers:
   - Create `src/lib/storage/safe-storage.ts` providing `safeLocalStorage` with in-memory fallback.
   - Use `createJSONStorage(() => safeLocalStorage)` in `src/lib/store/theme-store.ts` and `src/lib/store/problem-store.ts`.
   - Update `src/app/workspace/[id]/error.tsx` and `src/app/workspace/[id]/WorkspaceContent.tsx` to use `safeLocalStorage` without logging errors.
2. Monaco Strict Teardown:
   - In `src/components/editor/CodeEditor.tsx`, implement strict teardown calling `editor.getModel()?.dispose()` before `editor.dispose()`.
   - Enhance global unhandled rejection & error listeners to cleanly suppress Monaco cancellation errors (`Canceled`, `ERR Canceled`).

## Verification

- `bun test`: All 37 tests across 7 files pass.
- `bun x tsc --noEmit`: 0 errors.
- `bun run build`: Next.js Turbopack build succeeds.
