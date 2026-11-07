# Quick Task Plan: Comprehensive UI/UX Fix (Native Monaco Error Line, Mobile Editor Mode, Filter Popover, Panel State)

**Task**: COMPREHENSIVE UI/UX FIX: NATIVE MONACO ERROR LINE, MOBILE EDITOR MODE, FILTER POPOVER, AND PANEL STATE
**Date**: 2026-10-28
**Directory**: `.planning/quick/261028-ui-ux-fix-monaco-error-mobile-editor-filter-panel/`

---

## 1. Problem Statement

1. **Problem Filter Panel Overlap (Desktop)**: The Problem Filters panel in `ProblemListDropdown.tsx` was stretching `left-3 right-3`, overlapping and completely obscuring the problem list content beneath it.
2. **Native Monaco Error Line**: The error line highlight needs to exclusively use Monaco's native decoration API (`isWholeLine: true`, `className: 'leetcode-error-line-bg'`) without any custom HTML overlay divs, and styling must be added to `globals.css`.
3. **Mobile "Phone" Editor Mode & Settings Toggle**: Add an `editorBehavior` setting (`'auto' | 'phone' | 'desktop'`) in `settings-store.ts`. In `phone` mode, configure Monaco with strict touch-friendly options (disabling context menu, drag & drop, links, hover, select-all conflicts) while keeping autocomplete active. Ensure the top navbar in the mobile fullscreen editor is strictly `fixed top-0 left-0 w-full z-[60]` with proper container top padding.
4. **Visualizer Read-Only Highlight Bug**: When the floating code panel is minimized and reopened, the active line highlight disappeared due to stale collection references across Monaco instance remounts.
5. **Bottom Panel Collapse & Resize Ribbon Bug**: Clicking the collapse chevron set `maxSize={40}` and CSS `height: 40px !important`, which caused Allotment to hide the sash (resize ribbon) and broke consecutive toggle restoration.

---

## 2. Implementation Steps

### Step 1: Filter Popover Menu (ProblemListDropdown.tsx)

- Anchor the popover directly inside `<div className="relative">` next to the Filter button.
- Position as `absolute right-0 top-full mt-2 w-[300px] z-50`.
- Style as a floating popover with backdrop blur, borders, and clean LeetCode-style compact sections (Status, Difficulty, Topics, Ready to Solve, Reset).
- Outside-click and Escape key dismiss cleanly.

### Step 2: Native Monaco Error Line Decoration (CodeEditor.tsx & globals.css)

- Add `.leetcode-error-line-bg { background-color: rgba(248, 97, 92, 0.15) !important; }` to `globals.css`.
- Update `CodeEditor.tsx`'s `updateErrorHighlight()` to apply native Monaco decorations with `className: 'leetcode-error-line-bg'`.
- Guarantee no custom overlay div is rendered.

### Step 3: Editor Behavior Setting & Mobile Phone Mode (settings-store.ts, CodeEditor.tsx, WorkspaceLayout.tsx, WorkspaceNavbar.tsx, settings/page.tsx)

- Add `EditorBehavior` (`'auto' | 'phone' | 'desktop'`) to `settings-store.ts`.
- In `CodeEditor.tsx`, check if `isPhone` is active and apply:
  `contextmenu: false`, `dragAndDrop: false`, `selectionClipboard: false`, `links: false`, `hover: { enabled: false }`, `selectOnLineNumbers: false`.
  Keep `quickSuggestions` and autocomplete enabled.
- Set navbar to `fixed top-0 left-0 w-full z-[60]` (or `sticky z-[60]`) and mobile fullscreen modal to `z-[55] pt-12` so navbar is permanently accessible and editor never overlaps.
- Add toggle in `settings/page.tsx`.

### Step 4: Floating Code Panel Highlight Restoration (FloatingCodePanel.tsx)

- Reset `decorationsCollectionRef.current = null` on dispose.
- In `handleOnMount`, instantiate fresh collection on the new editor instance and trigger `updateLineHighlight()` and `updateBreakpointDecorations()`.
- Ensure `useEffect` with `isFloatingCodeOpen` dependency re-applies decorations.

### Step 5: Bottom Panel Collapse & Resize Ribbon Restoration (WorkspaceLayout.tsx, WorkspacePanelContext.tsx, globals.css)

- Remove `maxSize={isVisualizerCollapsed ? 40 : undefined}` from `WorkspaceLayout.tsx`.
- Remove `.split-view-view.pane-collapsed { height: 40px !important; }` from `globals.css`.
- Update `WorkspacePanelContext.tsx` to maintain `lastExpandedHeightRef` and toggle cleanly between `40px` and the previous expanded size on consecutive chevron clicks without losing the horizontal resize ribbon.

---

## 3. Verification

- `bunx tsc --noEmit`: 0 errors.
- `bun test`: All tests passing.
- Manual verification of collapse/expand, filter popover, error decoration, and mobile phone editor mode.
