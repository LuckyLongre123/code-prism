# Quick Task 37: Run Button Rate Limiter with Visual Cooldown and Human Warning Toast — Summary

## Overview

Implemented strict rate limiting (max 2 runs per 5 seconds) across the Zustand execution store and the physical Web Worker dispatch boundary. When the threshold is reached, execution is blocked, the Run button switches to a visual countdown state (`Wait {X}s`), and a themed warning toast prompts the user with natural human copywriting: _"Whoa, too fast! Please wait a few seconds."_

## Changes Made

1. **Zustand State Tracking (`src/lib/store/execution-store.ts`)**:
   - Added `runTimestamps: number[]` to `ExecutionStore`.
   - Exported `RateLimitError` class containing `secondsRemaining: number` and the human-friendly message: `"Whoa, too fast! Please wait a few seconds."`.
   - Updated `triggerRun()` to filter timestamps older than 5000ms. If `valid.length >= 2`, calculates exact remaining seconds and throws `RateLimitError(secondsRemaining)`. If under limit, records `Date.now()` and dispatches execution.
   - Updated `runExecution()` with deduplication logic: ignores duplicate recording if the run was already registered by `triggerRun()` within 500ms, while preventing direct invocations from bypassing rate limits.
   - Cleared `runTimestamps: []` on `reset()` and `resetExecution()`.

2. **Web Worker Dispatch Security Barrier (`src/lib/worker/executor-client.ts`)**:
   - Added module-level `dispatchTimestamps` and `checkWorkerDispatchRateLimit()`.
   - Wrapped `worker.postMessage(...)` inside `executeCode`: if >= 2 runs occur in 5000ms, worker dispatch is physically prevented and returns a resolved `RateLimitError` response without spawning thread work.

3. **Error Translator (`src/lib/worker/error-translator.ts`)**:
   - Added `'RateLimitError'` to `ErrorType` union.

4. **Visual Cooldown & Warning Toast (`src/components/navbar/WorkspaceNavbar.tsx`)**:
   - Added `cooldown: number` and `showWarningToast: boolean` states.
   - Integrated `useEffect` 1-second interval to decrement `cooldown` down to 0, automatically re-enabling the button.
   - Handled `RateLimitError` in `handleRunClick`, setting `cooldown` and displaying the toast.
   - Added event listener for `algotrace:rate-limit` window events to synchronize cooldown when runs are initiated from keyboard shortcuts.
   - Updated Run button UI:
     - Disabled when `isRunning || cooldown > 0`.
     - When `cooldown > 0`, button shows `<Clock className="animate-pulse" />` and `Wait {cooldown}s`.
   - Mounted `<Toast>` with `position="top-center"`, `variant="warning"`, and message `"Whoa, too fast! Please wait a few seconds."`.

5. **Monaco Shortcut Integration (`src/components/editor/CodeEditor.tsx`)**:
   - Caught `RateLimitError` on Ctrl+Enter / Cmd+Enter runs and dispatched `'algotrace:rate-limit'` custom event with `secondsRemaining` to trigger the Navbar cooldown and toast.

6. **Themed Toast Component (`src/components/ui/Toast.tsx`)**:
   - Supported `position="top-center"` (centered below navbar) and `variant="warning"` (amber border, background pill, and warning icon).

7. **Unit Tests & Verification (`src/lib/store/__tests__/execution-store.test.ts`)**:
   - Added unit test suite covering:
     - Permitting 2 runs within 5 seconds.
     - Throwing `RateLimitError` on the 3rd run with natural copywriting and valid `secondsRemaining`.
     - Pruning expired timestamps older than 5000ms.
     - Resetting timestamps on `reset()`.
     - Worker dispatch barrier rate limit verification.
   - All 74 tests passed.
   - `tsc --noEmit` passed with zero errors.
   - `bun run build` completed successfully (12/12 static pages).
