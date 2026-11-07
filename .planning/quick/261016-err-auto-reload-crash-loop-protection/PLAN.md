# Quick Task 19: Auto-Reload Fallback Mechanism with Infinite Loop Protection

**Task Directory:** `.planning/quick/261016-err-auto-reload-crash-loop-protection/`  
**Target Scope:** Workspace Error Boundary auto-reload, localStorage loop protection, recovering UI state, and successful mount counter reset.

## Tasks

### Task 1: Auto-Reload & Loop Protection in Error Boundary

- **Files**:
  - `src/app/workspace/[id]/error.tsx`
- **Actions**:
  - In `error.tsx`:
    - Read `workspace_crash_count` from `localStorage` in `useEffect`.
    - If `count < 3`: Increment `workspace_crash_count` and call `window.location.reload()`.
    - If `count >= 3`: Reset `workspace_crash_count` to 0 and redirect to `/` via `window.location.href = '/'`.
    - Display minimal recovery UI ("Recovering workspace...") with spinning indicator while auto-reload processes to eliminate broken page flashes.

### Task 2: Success Reset in Workspace Content

- **Files**:
  - `src/app/workspace/[id]/WorkspaceContent.tsx`
- **Actions**:
  - Add `useEffect` on mount/`problemId` change that resets `workspace_crash_count` to `'0'` in `localStorage`.

## Verification

- Run `bun test` to ensure unit tests pass.
- Run `bun run build` to verify clean compilation.
- Browser test: verify recovery behavior and localStorage counter reset on successful load.
