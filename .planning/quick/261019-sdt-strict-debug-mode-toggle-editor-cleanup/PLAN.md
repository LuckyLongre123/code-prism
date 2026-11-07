# Quick Plan: Strict Debug Mode Toggle, Editor Read-Only Cleanup, and Monaco Spacebar Typing Fix

## Problem

1. When Debug mode is active, the Navbar 'Debug' button remains static instead of transforming into a prominent 'Stop Debugging' control.
2. When debugging, users can still edit code or, conversely, when debugging stops, Monaco decorations / read-only states may linger and hinder typing.
3. The Spacebar keyboard shortcut (play/pause) can still intercept typing in Monaco because Monaco captures keystrokes with an internal `<textarea class="inputarea">`.
4. Closing the Time-Travel Player dock with 'X' does not cleanly exit debug mode, leaving active line glow or inconsistent state.

## Proposed Changes

### 1. Execution Store (`src/lib/store/execution-store.ts`)

- Introduce `isDebugMode: boolean` (default `false`).
- In `runDebug`, set `isDebugMode: true`.
- Introduce `stopDebugging: () => void`:
  - Sets `isDebugMode: false`
  - Sets `isPlayerOpen: false`
  - Sets `currentStep: 0`
  - Sets `isPlaying: false`
- In `reset()`, reset `isDebugMode: false`.
- If `runExecution` is called (standard Run), ensure `isDebugMode: false`.

### 2. Monaco Editor (`src/components/editor/CodeEditor.tsx`)

- Read `isDebugMode` from `useExecutionStore`.
- Update editor options dynamically: `editor.updateOptions({ readOnly: isDebugMode })`.
- When `isDebugMode` becomes `false` (or when `frames.length === 0` / player closed):
  - Clear line execution decorations immediately (`decorationsCollectionRef.current?.clear()` / empty deltaDecorations).
  - Ensure editor is editable (`readOnly: false`).

### 3. Navbar (`src/components/layout/Navbar.tsx`)

- Read `isDebugMode` and `stopDebugging` from `useExecutionStore`.
- When `isDebugMode` is `true`, transform the 'Debug' button into a red 'Stop Debugging' (or 'Exit Debug') button with a stop icon (Square / X).
- Clicking it invokes `stopDebugging()`.

### 4. Player Dock Close Action (`src/components/player/TimeTravelPlayer.tsx`)

- The 'X' button in `TimeTravelPlayer` header should call `stopDebugging()`, ensuring uniform cleanup.

### 5. Keyboard Shortcuts (`src/components/player/useKeyboardShortcuts.ts`)

- In the `keydown` handler, add strict bulletproof check:
  `if (document.activeElement?.tagName === "TEXTAREA" || document.activeElement?.tagName === "INPUT" || document.activeElement?.getAttribute('role') === 'textbox' || document.activeElement?.closest('.monaco-editor')) return;`
- Ensure Spacebar NEVER prevents default or triggers play/pause if the user is focused inside an input or Monaco textarea.

## Verification

- Unit tests in `execution-store.test.ts` for `isDebugMode` and `stopDebugging`.
- Run `bun test`, `bun x tsc --noEmit`, and `bun run build`.
