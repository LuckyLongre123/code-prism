# Quick Task Summary: Fix Workspace Split Separators and Floating Panels Drag Capability

## Issue Summary
1. **Workspace Split Panes Resize Bug**:
   - The vertical (`#sep-horizontal`) and horizontal (`#sep-vertical`) split dividers between Description, Monaco Code Editor, and the Bottom Panel were not resizable.
   - Root Causes:
     - The `<Separator>` elements in `WorkspaceLayout.tsx` had no explicit positive `z-index` and no `shrink-0`. Because subsequent flex siblings (`#panel-right-container`, Monaco Editor, etc.) sat higher in the stacking context, their container boundaries overlapped the separators, intercepting pointer hits.
     - The separator pill children were receiving pointer hits instead of bubbling cleanly to the Separator.
     - Global SVG cursor rules in `globals.css` lacked explicit overrides for `col-resize` and `row-resize` on the separators.
2. **Floating Panels Drag Bug (Visualizer)**:
   - The Code (`FloatingCodePanel`), Variables (`ResizableNodeInspector`), and Timeline (`TimeTravelPlayer`) panels could not be dragged by their headers.
   - Root Causes:
     - In all 3 components, the header content wrapper was marked `pointer-events-none`. This caused mouse clicks and drag events on the grip icons, event badges, and title text to fall through to the canvas underneath rather than triggering `react-rnd`'s drag handle.
     - Global cursor rules needed explicit `!important` to prevent the theme-aware SVG cursor from overriding `grab` / `grabbing`.

## Key Changes
- **`src/app/globals.css`**:
  - Added explicit high-specificity overrides for `#sep-horizontal`, `#sep-vertical`, and `[data-separator]` to guarantee `cursor: col-resize !important` and `cursor: row-resize !important`.
  - Added explicit rules for `.floating-code-panel-header`, `.floating-code-chip-handle`, `.node-inspector-drag-handle`, and `.player-dock-drag-handle` for `cursor: grab !important` and `:active { cursor: grabbing !important; }`.
- **`src/components/workspace/WorkspaceLayout.tsx`**:
  - Added `resizeTargetMinimumSize={{ fine: 16, coarse: 24 }}` to both outer horizontal and inner vertical `<Group>` components for generous hit boundaries.
  - Added `z-30 shrink-0` and explicit `style={{ cursor: 'col-resize' }}` / `style={{ cursor: 'row-resize' }}` to `#sep-horizontal` and `#sep-vertical`.
  - Added `pointer-events-none` to the child indicator pills inside separators so pointer events target the Separator element directly.
- **`src/components/visualizer/FloatingCodePanel.tsx`**:
  - Removed `pointer-events-none` from the header content container, allowing grabbing anywhere on the header while maintaining `cancel` exclusion for interactive buttons.
- **`src/components/visualizer/ResizableNodeInspector.tsx`**:
  - Removed `pointer-events-none` from header title and grip container to enable direct drag-and-drop.
- **`src/components/player/TimeTravelPlayer.tsx`**:
  - Removed `pointer-events-none` from dock header content container to allow dragging by the grip, event badge, or message text.
- **`src/components/visualizer/LinkedListNode.tsx`**:
  - Added direct click inspection (`onClick={() => setInspectedNodeId(id)}`) and `cursor-pointer` to linked list nodes.

## Verification
- Validated TypeScript compilation with `bun x tsc --noEmit` (0 errors).
- Tested and verified through automated browser subagent:
  - Both horizontal and vertical separators change cursor on hover and resize their respective panels smoothly.
  - Time-Travel player dock, node inspector, and floating code panel drag handles respond to pointer drag and update positions as expected.
  - All existing 218 unit tests passing with zero regressions.
