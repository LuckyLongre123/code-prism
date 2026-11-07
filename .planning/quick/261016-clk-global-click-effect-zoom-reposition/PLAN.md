# Quick Task 20: Permanent Global Click Effect, Zoom Controls Reposition, and Clean Tree Commit

**Task Directory:** `.planning/quick/261016-clk-global-click-effect-zoom-reposition/`  
**Target Scope:** Global tactile & ripple click effect across all devices, Monaco editor zoom controls positioned top-left next to language selector, and atomic git commit.

## Tasks

### Task 1: Permanent Global Tactile & Ripple Click Effect

- Re-apply tactile click scaling (`active:scale-95 duration-75`) globally in `src/app/globals.css` across buttons, links, tabs, pills, and interactive elements.
- Add mobile touch listener (`touchstart`) in `src/components/ui/ClickEffect.tsx` to ensure `:active` triggers reliably on iOS Safari and mobile WebKit.
- Ensure `.click-ripple` color and burst animation are permanently active on all viewport sizes.

### Task 2: Reposition Monaco Editor Zoom Buttons

- In `src/components/editor/EditorToolbar.tsx`, move `+` (Zoom In) and `-` (Zoom Out) icon buttons to the top-left directly adjacent to the Language selection dropdown.
- Structure with responsive flexbox layout to guarantee zero layout shift or overflow on small mobile screens.

### Task 3: Verification & Clean Tree Commit

- Verify unit tests via `bun test`.
- Verify production build via `bun run build`.
- Update `.planning/STATE.md`.
- Commit all changes to git with a descriptive commit message.
