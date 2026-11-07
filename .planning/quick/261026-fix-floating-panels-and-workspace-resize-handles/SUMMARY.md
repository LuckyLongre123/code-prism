# Quick Task Summary: Migrate Drag & Resize Libraries to Framer Motion and Allotment

## Overview

Replaced `react-rnd` and `react-resizable-panels` with `framer-motion` and `allotment` across the visualizer canvas and workspace split panes.

## Key Changes

1. **Floating Panels Migration to `framer-motion`**:
   - Removed `react-rnd` completely from:
     - `src/components/player/TimeTravelPlayer.tsx`
     - `src/components/visualizer/ResizableNodeInspector.tsx`
     - `src/components/visualizer/FloatingCodePanel.tsx`
   - Replaced `<Rnd>` with `<motion.div drag dragControls={dragControls} dragListener={false} dragMomentum={false} className="nodrag ...">`.
   - Wired drag handle initiation directly to `onPointerDown={(e) => { if (!target.closest('button, input, select, [role="button"]')) dragControls.start(e); }}` with `style={{ touchAction: 'none' }}`.
   - Preserved the critical `nodrag` CSS class so React Flow canvas panning does not intercept or steal pointer drag gestures.

2. **Workspace Split Panes Migration to `allotment`**:
   - Installed `allotment@1.20.6` and uninstalled `react-resizable-panels@4.14.5` and `react-rnd@10.5.3`.
   - Replaced `<Group>`, `<Panel>`, and `<Separator>` in `src/components/workspace/WorkspaceLayout.tsx` with `<Allotment>` and `<Allotment.Pane>`.
   - Replaced `PanelImperativeHandle` in `src/components/workspace/WorkspacePanelContext.tsx` with `AllotmentHandle`.

3. **Dynamic Difficulty Theming & Wider, Clean Resize Handles**:
   - `src/app/globals.css`:
     - Added CSS custom properties scoped to `[data-difficulty="easy"]` (Teal/Blue `#2dd4bf`), `[data-difficulty="medium"]` (Amber/Yellow `#fbbf24`), and `[data-difficulty="hard"]` (Red `#f87171`):
       - `--theme-diff-text`, `--theme-diff-bg`, `--theme-diff-border`, `--theme-diff-hover`
     - Configured Allotment sash sizing: `--sash-size: 14px;` for an unmistakably clear draggable hit area.
     - Styled custom indicator ribbon (`width: 3px` vertical, `height: 3px` horizontal).
     - Styled hover & active states to highlight cleanly in `var(--theme-diff-text)` with `box-shadow: none` on hover (eliminating harsh, distracting bloom).

4. **Floating Panel Resizing, Mobile Tracker & Hard Difficulty Readability**:
   - `src/lib/hooks/usePanelResize.tsx`:
     - Implemented `usePanelResize` and `PanelResizeGrip` with window-level pointer event tracking, edge/corner handlers, and viewport clamping.
   - `FloatingCodePanel.tsx`, `ResizableNodeInspector.tsx`, `TimeTravelPlayer.tsx`:
     - Integrated `usePanelResize` and interactive `PanelResizeGrip` handle icon at the bottom-right corner.
   - `TimeTravelPlayer.tsx` Mobile Responsiveness:
     - Replaced tight header with responsive `flex-col md:flex-row` layout.
     - Removed aggressive `max-w-[170px]` message truncation, allowing step text (e.g., `'Pointer cur points to...'`) to wrap cleanly and take full width.
     - Formatted timeline controls and transport buttons to stack into a clean vertical flow on mobile.
   - Inline `<code>` Readability & High Contrast:
     - Refined `--theme-diff-text: #f87171` (bright red-400), `--theme-diff-bg: rgba(248, 113, 113, 0.1)` (subtle 10% tint), and `font-semibold` on all inline code pills for crystal-clear readability.

5. **Mobile Workspace Resizing (Bottom Panel)**:
   - `src/components/workspace/WorkspaceLayout.tsx`:
     - Replaced static flex column layout on mobile (`!isDesktop`) with a vertical resizable `Allotment` split between the Monaco Editor and the Bottom Panel (Visualizer/Testcase).
   - `src/app/globals.css`:
     - Added mobile touch rules: `--sash-size: 16px` (`h-4`), `touch-action: none !important`, and an iOS/Android bottom-sheet style center grab pill (`width: 44px; height: 4px; border-radius: 9999px`) directly above the Bottom Panel's tab bar.

## Verification Results

- **TypeScript Check**: `bun x tsc --noEmit` completed with 0 errors.
- **Browser Automation Verification**:
  - Verified Hard difficulty (`/workspace/circular-array-loop`): Bright red high-contrast text on subtle 10% background with `font-semibold` — 100% legible.
  - Verified floating panels resizing: `FloatingCodePanel` and `TimeTravelPlayer` drag to resize cleanly via the bottom-right grip icon.
  - Verified mobile viewport (375x700): Description message wraps cleanly without ellipsis truncation, controls stack cleanly into dedicated rows.
  - Verified mobile workspace resizing: Touch-friendly 16px horizontal splitter directly above the bottom panel allows smooth dragging and resizing of the editor vs visualizer space.
