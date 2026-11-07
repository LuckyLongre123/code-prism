# Quick Task 30: Fix Mobile Responsive Layouts

## Goal

Fix mobile responsive layouts across the workspace: navbar redundancy, typography scaling, auto-scroll on Run, panel clipping with `100dvh`, and bottom panel collapse minimum height.

## Changes Required

1. **Mobile Navbar Cleanup (`src/components/navbar/WorkspaceNavbar.tsx`)**:
   - Hide the redundant three-dots dropdown menu on mobile screens (`hidden` container).
   - Keep the inline Theme Toggle visible next to the Run/Debug buttons.
   - Standardize navbar height to `h-12` across viewports.

2. **Mobile Typography & Sizing**:
   - `WorkspaceNavbar.tsx`: Increase button padding (`px-3 py-1.5`) and upgrade small text/icons (+2px) for Run, Debug, Theme Toggle, and Problem List dropdown.
   - `LinkedListVisualizer.tsx`: Upgrade tab buttons and text (`text-sm`, `h-4 w-4` icons, larger touch targets).
   - `LinkedListVisualizer.tsx`: Upgrade case pills (`px-3 py-1.5 text-sm`), inputs, and footer action buttons.
   - `ExecutionResultCard.tsx`: Ensure status text (`text-lg`), runtime text (`text-xs`), pills, and diff text are readable and well-padded on mobile.

3. **Auto-Scroll on Run (Mobile)**:
   - In `WorkspaceNavbar.tsx` `handleRunClick` (and `CodeEditor.tsx` `handleRun`): If `window.innerWidth < 1024`, scroll smoothly to `#mobile-bottom-panel` using `element.scrollIntoView({ behavior: 'smooth', block: 'start' })`.
   - Dispatch an event `algotrace:run-mobile` so that if the panel was collapsed, it auto-expands before scrolling.

4. **Mobile Panel Height & Clipping Fix (`src/components/workspace/WorkspaceLayout.tsx` & `WorkspaceContent.tsx`)**:
   - Use `100dvh` instead of `100vh` / `h-screen`:
     - `WorkspaceContent.tsx`: `h-[100dvh]`.
     - `WorkspaceLayout.tsx`: `h-[calc(100dvh-3rem)]` (both mobile stack and desktop layout).
   - Ensure the mobile `flex-col` container has smooth scrolling and avoids overflow clipping.

5. **Mobile Collapse Bug Fix (`src/components/workspace/WorkspaceLayout.tsx`)**:
   - Give the bottom panel container `#mobile-bottom-panel`.
   - When collapsed on mobile (`isVisualizerCollapsed`), retain a strict minimum height of `h-12 min-h-[48px]` (previously `h-9 min-h-[36px]`) so the panel header and 'Expand' button (ChevronDown) always remain visible and clickable.

## Verification

- `bun test` passes (54+ tests).
- `bun x tsc --noEmit` passes with 0 errors.
