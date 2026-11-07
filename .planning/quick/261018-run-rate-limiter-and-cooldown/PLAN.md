# Quick Task 37: Run Button Rate Limiter with Visual Cooldown and Warning Toast

## Goal

Implement a strict rate limiter for the 'Run' execution engine (max 2 runs per 5 seconds) across both Zustand state store and the Web Worker dispatch boundary. Provide visual countdown feedback on the Run button (`Wait {X}s`), auto-disable/re-enable upon expiration, and display a human-friendly themed warning toast ("Whoa, too fast! Please wait a few seconds.").

## Key Implementations

1. **Zustand Rate Limiter & RateLimitError (`src/lib/store/execution-store.ts`)**:
   - Define `RateLimitError` carrying `secondsRemaining: number`.
   - Track `runTimestamps: number[]`.
   - In `triggerRun` and `runExecution`:
     - Filter out timestamps older than 5000ms.
     - If >= 2 runs in the 5-second window, compute `Math.max(1, Math.ceil((5000 - (now - oldest)) / 1000))`.
     - Throw `RateLimitError(secondsRemaining)`.
     - If under the limit, append `Date.now()` and execute.
   - Clean `runTimestamps` on `reset()` and `resetExecution()`.

2. **Web Worker Dispatch Security (`src/lib/worker/executor-client.ts`)**:
   - Enforce timestamp tracking directly wrapping `worker.postMessage(...)` to guarantee that worker thread execution cannot physically be triggered more than twice per 5 seconds.

3. **Visual Cooldown on Run Button (`src/components/navbar/WorkspaceNavbar.tsx`)**:
   - Catch `RateLimitError` on Run action.
   - Set local state `cooldown: number`.
   - When `cooldown > 0`:
     - Disable Run button.
     - Display text `Wait {X}s` (e.g. `Wait 3s`).
     - Run `useEffect` 1-second interval counting down to 0 and re-enabling the button exactly when the cooldown expires.

4. **Human Warning Toast (`src/components/ui/Toast.tsx` & `src/components/navbar/WorkspaceNavbar.tsx`)**:
   - When rate limited, show themed popup with amber warning icon: `"Whoa, too fast! Please wait a few seconds."`.
   - Auto-dismisses after 3 seconds.

5. **Testing & Verification**:
   - Unit tests verifying:
     - Rate limiter allows up to 2 runs in 5 seconds.
     - 3rd run throws `RateLimitError` with exact `secondsRemaining`.
     - Cooldown calculations and reset behavior.
   - Run `bun test`, `bun x tsc --noEmit`, and `bun run build`.
