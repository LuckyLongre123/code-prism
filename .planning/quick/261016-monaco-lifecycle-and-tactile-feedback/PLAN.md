# Quick Task 18: Fix Monaco Lifecycle Crashes ('InstantiationService' & 'ERR Canceled'), Safe Routing, and Global Tactile Click Feedback

**Task Directory:** `.planning/quick/261016-monaco-lifecycle-and-tactile-feedback/`  
**Target Scope:** Monaco Editor unmount cleanup and unique problem key, ProblemListDropdown safe native Link routing, Global tactile click feedback, and Cursor verification.

## Tasks

### Task 1: Monaco Lifecycle Cleanup & Problem Key Binding

- **Files**:
  - `src/components/editor/CodeEditor.tsx`
  - `src/lib/monaco/setup.ts`
- **Actions**:
  - In `CodeEditor.tsx`:
    - Add unique `key={problem.id}` directly to the `<Editor />` component AND its immediate parent container `<div key={`editor-container-${problem.id}`}>`.
    - In `useEffect` cleanup hook on `problem.id`, safely dispose of the active Monaco model first (`editor.getModel()?.dispose()`) before clearing refs, terminating pending Monaco worker/suggestion promises and preventing `InstantiationService has been disposed` / `ERR Canceled`.
  - In `src/lib/monaco/setup.ts`:
    - Add initialization guard so Monaco theme and extraLib definitions are not redundantly registered on every mount.

### Task 2: Safe ProblemListDropdown Routing

- **Files**:
  - `src/components/navbar/ProblemListDropdown.tsx`
- **Actions**:
  - Use Next.js native `<Link href={`/workspace/${prob.id}`}>` with `onClick={onClose}`.
  - Avoid competing `useTransition` / `router.push()` state overlaps that conflict with the editor's unmount/mount cycle.
  - Automatically triggers `nextjs-toploader` on click and allows Next.js route prefetching.

### Task 3: Global Tactile Click Feedback & Theme-Aware Cursor

- **Files**:
  - `src/app/globals.css`
- **Actions**:
  - Add global active press feedback (`transition: transform 75ms; active:scale-95`) to all buttons, navigation icons, clickable cards, and pills.
  - Confirm theme-aware custom SVG pointer cursors remain globally applied across light and dark modes.

## Verification

- Run `bun test` to verify unit test suite.
- Run `bun run build` to verify clean production compilation.
- Browser test: navigate repeatedly between problems using ProblemListDropdown, verify 0 console errors, verify tactile click shrink on buttons, and verify custom cursor.
