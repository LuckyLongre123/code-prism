# Quick Task 113: Fix Global Debugger TimeTravelPlayer Dock Missing

## Goals
1. **The Issue**:
   - In full-screen/max-size mode for 'code-only' problems (`isVisualizable: false`), the bottom execution tracker/slider was missing when zero breakpoints were set, leaving the user unable to step forward.
2. **Root Cause**:
   - In `StandardExecutionPanel.tsx`, `canDebug` was gating `TimeTravelPlayer`:
     `const canDebug = !isNonVisualizable || (breakpoints && breakpoints.length > 0);`
   - When `isNonVisualizable` was true and zero breakpoints were active (Auto-Step mode), `canDebug` evaluated to `false`, preventing `TimeTravelPlayer` from mounting.
3. **Fix**:
   - Remove the `canDebug` restriction in `StandardExecutionPanel.tsx`. Render `TimeTravelPlayer` whenever `isDebugMode` is true or `frames.length > 0`.
   - Ensure `isOpen` is true when debugging or frames are available (`isTrackerOpen || isPlayerOpen || isDebugMode || Boolean(controlledIsDebugMode) || frames.length > 0`).
   - Upgrade z-index of `TimeTravelPlayer` to `z-[60]` (both desktop and mobile) so it is never obscured by the background or canvas layers.
   - Add unit test in `universal-debugger.test.tsx` verifying that `TimeTravelPlayer` renders for `isVisualizable: false` problems with zero breakpoints.

