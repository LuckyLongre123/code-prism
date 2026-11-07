# Quick Task: Fix Mobile Panel Controls, Visualizer Node Sizing, Custom Theme Cursor & Global Click Effect

**Task Directory:** `.planning/quick/261015-clk-mobile-panel-controls-cursor-click-effects/`
**Target Scope:** Workspace Mobile Layout, Visualizer Canvas & React Flow, Theme-Aware CSS Cursors, Global Click Micro-Animation

## Tasks

### Task 1: Fix Mobile Panel Controls (Maximize & Collapse)

- **Files**:
  - `src/components/workspace/WorkspacePanelContext.tsx`
  - `src/components/workspace/WorkspaceLayout.tsx`
  - `src/components/visualizer/LinkedListVisualizer.tsx`
- **Actions**:
  - Update `WorkspacePanelContext`: when `panelRef.current` is null (mobile fallback layout), toggle internal state (`isVisualizerCollapsed`, `isVisualizerMaximized`) so callbacks always take effect.
  - In `WorkspaceLayout.tsx` (mobile view `< lg`): apply dynamic CSS height states:
    - Collapsed: `h-10 min-h-[40px]`
    - Maximized: `h-[85vh] min-h-[500px]`
    - Normal: `h-[45vh] min-h-[350px]`
  - In `LinkedListVisualizer.tsx`: hide canvas/body when `isVisualizerCollapsed` is true on mobile.

### Task 2: Visualizer Node Sizing & Mobile Touch Optimizations

- **Files**:
  - `src/components/visualizer/LinkedListVisualizer.tsx`
- **Actions**:
  - Increase `minZoom` in `<ReactFlow>` from `0.2` to `0.7` so nodes don't shrink into tiny dots on mobile viewports.
  - Set `fitViewOptions={{ padding: 0.25, minZoom: 0.7, maxZoom: 1.2 }}`.
  - Set container minimum height to `min-h-[350px]`.
  - Ensure touch gestures `panOnDrag={true}`, `zoomOnPinch={true}`, `zoomOnDoubleClick={true}` remain active.

### Task 3: Theme-Aware Custom Cursor & React Flow Override

- **Files**:
  - `src/app/globals.css`
- **Actions**:
  - Generate SVG data URIs for custom pointer cursor:
    - Light mode (`:root`): Dark/black `#1A1A1A` arrow with `#FFFFFF` outline.
    - Dark mode (`.dark`): Light/white `#EFF1F6` arrow with `#1A1A1A` outline.
  - Set `--cursor-default` and `--cursor-pointer` on `:root` and `.dark`.
  - Override `.react-flow__pane` so it uses the theme-aware cursor instead of hiding or clashing in light mode.

### Task 4: Global Click Effect & Micro-Animations

- **Files**:
  - `src/components/ui/ClickEffect.tsx` (new)
  - `src/app/layout.tsx`
  - `src/app/globals.css`
- **Actions**:
  - Create a lightweight client-side `ClickEffect` component that renders a subtle, stylish ripple burst at click coordinates (`pointer-events: none`).
  - Add keyframe animation `@keyframes click-burst` in `globals.css`.
  - Ensure interactive buttons have `active:scale-95 transition-transform duration-100`.

## Verification

- Run `bun run build` to ensure clean TypeScript compilation.
- Browser test at 375px mobile viewport: test Maximize & Collapse buttons, verify node sizing at minZoom 0.7.
- Browser test light and dark mode: verify theme-aware custom cursor and click burst effect.
