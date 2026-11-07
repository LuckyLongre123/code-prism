# Quick Task: UI/UX Enhancement - Editor Behavior Toggle and Warning Modal

## Overview

Implement platform-specific safeguards and quick toggles for the 'Editor Behavior' setting:

1. **Mobile Warning Modal (`src/app/settings/page.tsx`)**:
   - When on mobile screen (`< 768px`), if the user tries to change Editor Behavior to 'Desktop', prevent immediate switch and show a confirmation modal.
   - Title: `Enable Desktop Editor?`
   - Description: `Desktop mode blocks native touch gestures. Scrolling may break and text might auto-select. We recommend keeping Phone mode on this device.`
   - Buttons: `[Cancel]` and `[Enable Anyway]`.
   - Never triggers on desktop screens.
2. **Desktop Quick Toggle (`src/components/editor/EditorToolbar.tsx`)**:
   - In desktop editor toolbar (`hidden md:flex`), add a quick toggle dropdown for 'Editor Mode'.
   - Lets user switch between 'Desktop Mode (Advanced)', 'Phone Mode (Native Textarea)', and 'Auto'.
   - Clean concise descriptions: Desktop ('Full features (Hover, Context Menu).'), Phone ('Native touch typing & smooth scrolling.'), Auto ('Adapts to screen size (Phone mode < 768px).').
   - Instantly swaps editor without confirmation modals.
3. **Verification**:
   - TypeScript check via `node node_modules/typescript/bin/tsc --noEmit`.
   - Bun unit tests via `bun test`.

## Tasks

- [x] Task 1: Add mobile warning modal in `src/app/settings/page.tsx` for switching to Desktop mode on screens < 768px with full accessible focus trap & restoration.
- [x] Task 2: Add desktop quick mode toggle dropdown in `src/components/editor/EditorToolbar.tsx` with Phone mode note.
- [x] Task 3: Add unit tests to verify warning modal trigger conditions, focus trap logic, toolbar dropdown options, run `bun test` and type check.
