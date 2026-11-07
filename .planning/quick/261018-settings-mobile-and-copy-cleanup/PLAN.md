# Quick Task 36: Settings Page & Footer Mobile Refactor and Copy Clean-Up

## Goal

Refactor the Settings page and Footer for mobile responsiveness and strip out all lengthy descriptive paragraphs (AI slop) in favor of crisp, 2-4 word labels, clean `flex-col` stacking on mobile, and balanced width distribution in the Footer.

## Key Implementations

1. **Footer Layout Fix (`src/components/footer/Footer.tsx`)**:
   - Update main layout to `flex flex-col items-center text-center gap-4 w-full md:flex-row md:justify-between md:text-left`.
   - Ensure the content distributes evenly across the entire 6xl width without empty 30% space on the right.
   - Stack links and socials cleanly on mobile devices down to 320px viewport without overflow.

2. **Settings Microcopy & Anti-Slop (`src/app/settings/page.tsx`)**:
   - Completely remove all lengthy, redundant explanatory paragraphs under settings toggles, pickers, and cards.
   - Use crisp, minimal 2-4 word headers and labels: `'Theme Preferences'`, `'Click Animations'`, `'Accent Color'`, `'Custom Cursor'`, `'Cursor Shape'`, `'Cursor Color'`, `'Clear Local Data'`.

3. **Settings Mobile Layout & Stacking (`src/app/settings/page.tsx`)**:
   - Main layout uses `flex flex-col gap-4 sm:gap-6 w-full max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-10`.
   - Use clean flex-col stacking on small screens with `gap-4 sm:gap-5` inside section panels.
   - Prevent horizontal overflow on 320px mobile viewports (`overflow-x-hidden`, responsive swatch grids, flexible buttons).
   - Add inline Theme Preferences selection (Dark / Light) for cohesive visual control.

4. **Testing & Verification**:
   - Run `bun test`, `bun x tsc --noEmit`, and `bun run build`.
   - Verify layout on small viewports (320px).
