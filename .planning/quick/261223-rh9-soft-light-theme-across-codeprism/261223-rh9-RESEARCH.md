# Quick Task 261223-rh9: Research Findings

## Theme Mechanism
- `useThemeStore` (`src/lib/store/theme-store.ts`) persists `"dark" | "light"` (`"dark"` default).
- `MainNavbar.tsx` and `WorkspaceNavbar.tsx` toggle `dark` / `light` classes on `document.documentElement`.
- `globals.css` uses `:root` as light baseline and `.dark, html.dark` for dark overrides, with `@custom-variant dark (&:where(.dark, .dark *));`.

## Light-Mode Contrast Gaps Found
- `globals.css`: `:root` had `#ffffff` bg/card, `#262626` text, `var(--sash-default-indicator)` overridden to `#d1d5db` at line 794, and dark-only `.algo-inline-eval-*` / `.algo-error-line` rules.
- `CategoryFilter.tsx`: `#catalog-filter-popover` forced `backgroundColor: "#18181b"`, feature toggles used `*-400`/`*-300` without `dark:` prefix, and Done button used `text-white`.
- `ProblemListDropdown.tsx` & `src/app/problems/page.tsx`: feature pills (`emerald-400`, `purple-400`, `sky-400`) and Info note (`text-sky-200/90`, `text-sky-300`) lacked dark-on-light contrast.
- `ProblemTable.tsx`: difficulty badges hardcoded `#00B8A3`/`#FFA116`/`#F8615C` text.
- `WorkspaceNavbar.tsx`: `Stop Debug` used `text-rose-400`, `Wait Xs` used `text-amber-500`.
- `PointerBadge.tsx`, `LinkedListNode.tsx`, `ImplicitGraphVisualizer.tsx`, `LinkedListVisualizer.tsx`, `UniversalDebugger.tsx`: dot grid `#E5E5E5` on `#eef0f3` was too faint, edges/cycle back-edges hardcoded `#8A8A8A` / `#FFA116`, and active nodes used neon `boxShadow` glow.
- `setup.ts`, `CodeEditor.tsx`, `FloatingCodePanel.tsx`: Monaco was locked to `"tokyo-night"` even when `theme === "light"`.
