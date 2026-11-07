# Quick Task 33: Custom Cursor Engine & Modal Copywriting Fixes

## Goal

Fix the Next.js 16 prerender build error in `Footer.tsx`, clean up unused imports in `SettingsPage`, implement a global Custom Cursor feature (standard shapes, color tinting, Base64 PNG/SVG upload under 100KB), and update the Danger Zone modal copy to match human-friendly phrasing.

## Key Implementations

1. **Prerender Fix (`src/components/footer/Footer.tsx`)**:
   - Resolved Next.js 16 `new Date()` prerendering error by evaluating `getFullYear()` inside `useEffect` with default fallback.

2. **Custom Cursor Feature (`src/lib/store/settings-store.ts`, `src/components/ui/CustomCursorEngine.tsx`, `src/app/settings/page.tsx`)**:
   - **Store**: Added `cursorStyle` ('default' | 'crosshair' | 'code' | 'custom'), `cursorColor`, `customCursorImage` (Base64 data URL), and setters.
   - **SVG Generators**: Generated SVG cursor data URLs for Default pointer arrow, Crosshair, and Code `< >` bracket shapes.
   - **Custom Image Upload**: File input for `.png` and `.svg` strictly validating `< 100KB` size limit, converting to Base64 data URL with remove capability.
   - **Global Cursor Engine**: `CustomCursorEngine` mounted in `RootLayout`, dynamically applying cursor CSS variables `--cursor-default` and `--cursor-pointer` on `:root` across the entire application without lag.

3. **Settings Page Clean Up & Modal Copywriting Fixes**:
   - Removed all unused imports (`Link`, `DEFAULT_CLICK_EFFECT_COLOR`, `DEFAULT_CLICK_EFFECT_SIZE`, `DEFAULT_CURSOR_STYLE`, `DEFAULT_CURSOR_COLOR`, `CursorStyle`, `Settings`).
   - Modal warning header updated to: `This will permanently delete:`.
   - Items updated to include: `Click animations and cursor settings` and `Theme preferences (resets to dark mode)`.
   - Action button text updated to: `Clear Data`.

4. **Testing & Verification**:
   - Full test suite passed (`bun test`: 66/66 tests).
   - TypeScript verification passed (`bun x tsc --noEmit`: 0 errors).
   - Production build verified (`bun run build` / `next build`: code 0).
