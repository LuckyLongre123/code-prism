# Quick Task: Comprehensive Mobile & Responsive Audit & Optimization (320px to 768px viewports)

**Task Directory:** `.planning/quick/261015-mob-comprehensive-mobile-responsive-audit/`
**Target Breakpoints:** 320px (iPhone SE / small mobile), 375px/390px (standard mobile), 640px (sm/tablet portrait), 768px (md/tablet landscape), 1024px (lg desktop boundary)

## Objective

Audit and fix all responsiveness issues across active components, ensuring horizontal scroll leaks are eliminated, layout falls back to vertical flex stacking below 1024px with appropriate vh proportions, the Navbar is compact and clean, the Problem List modal is full-screen on mobile, the visualizer auto-fits and positions controls at bottom-right, and testcase inputs stack cleanly without squeeze.

## Tasks

### Task 1: Horizontal Scroll Leak Hunt & Root Containers Stabilization

- **Files**:
  - `src/app/layout.tsx`
  - `src/app/page.tsx`
  - `src/app/workspace/[id]/WorkspaceContent.tsx`
  - `src/components/navbar/Navbar.tsx`
- **Actions**:
  - Replace any `w-screen` with `w-full max-w-full overflow-x-hidden` across root containers.
  - Add `overflow-x-hidden max-w-full` to `body` in `layout.tsx` and main pages.
  - Ensure Navbar container does not exceed viewport width even with paddings/margins.

### Task 2: Workspace Fallback (320px - 1023px) Vertical Proportions & Heights

- **Files**:
  - `src/components/workspace/WorkspaceLayout.tsx`
- **Actions**:
  - Adjust mobile/tablet vertical stack below `lg` (1024px):
    - Editor: `h-[45vh] min-h-[320px]`
    - Visualizer/Testcase: `h-[45vh] min-h-[340px]`
    - Problem Description: `min-h-[50vh] flex-grow h-auto`
  - Use `w-full max-w-full overflow-x-hidden` on the vertical container.

### Task 3: Mobile Navbar (320px - 640px) Refactoring & Problem List Overlay

- **Files**:
  - `src/components/navbar/Navbar.tsx`
  - `src/components/navbar/ProblemListDropdown.tsx`
- **Actions**:
  - In `Navbar.tsx`:
    - Responsive height: `h-11 sm:h-12`
    - Brand logo: compact `h-6 w-6` with smaller icon on `< sm`.
    - Problem list button: icon-only or condensed on mobile (`px-1.5 py-1 text-xs`).
    - Run button: compact on mobile (`px-2 py-1 text-xs`), hiding shortcut badge.
    - Secondary actions (Debug v2, etc.): hidden in mobile dropdown menu.
  - In `ProblemListDropdown.tsx`:
    - Mobile overlay: `w-[100vw] h-[100dvh] left-0 top-0 fixed bg-background z-50` on `< sm`, reverting to anchored dropdown `sm:top-12 sm:h-[calc(100vh-3rem)] sm:w-[420px] sm:bg-panel` on `>= sm`.
    - Prominent close button with accessible back-to-workspace behavior.

### Task 4: React Flow Visualizer Auto-Fit, Scaling & Controls Positioning

- **Files**:
  - `src/components/visualizer/LinkedListVisualizer.tsx`
- **Actions**:
  - Position `<Controls />` cleanly at bottom-right (`!bottom-2 !right-2 !left-auto !top-auto !m-0`).
  - Prevent canvas squishing below minimum viable height (`min-h-[260px]`).
  - Verify `ResizeObserver` dynamically triggers `fitView({ padding: 0.2, duration: 150 })`.
  - Ensure double-tap zoom and pan are enabled.

### Task 5: Typography, Padding & Testcase Input Shrinking

- **Files**:
  - `src/components/visualizer/LinkedListVisualizer.tsx`
  - `src/components/workspace/ProblemDescriptionPanel.tsx`
  - `src/components/workspace/MarkdownRenderer.tsx`
- **Actions**:
  - In `LinkedListVisualizer.tsx`:
    - Testcase variable rows: stack label and input cleanly on `< 400px` (`flex flex-col space-y-1.5`).
    - Input takes `w-full min-w-0 text-xs sm:text-sm`.
    - Case pills: wrap gracefully with `gap-1.5` and smaller padding on mobile.
  - In `ProblemDescriptionPanel.tsx`:
    - Example cards: reduce padding from `p-4` to `p-2.5 sm:p-3.5 md:p-4`.
    - Input/output code blocks: `text-xs sm:text-[13.5px]`.
    - Constraints list: compact padding `p-2.5 sm:p-3.5`.
  - In `MarkdownRenderer.tsx`:
    - Responsive font sizing and pre/code block margin reduction on mobile.

## Verification

- Run `bun run build` to confirm 0 TypeScript or Next.js build errors.
- Test in browser subagent at 320px, 375px, 640px, and 768px widths.
- Confirm zero horizontal scrollbar on body, smooth vertical scrolling, proper modal overlay, and responsive layout.
