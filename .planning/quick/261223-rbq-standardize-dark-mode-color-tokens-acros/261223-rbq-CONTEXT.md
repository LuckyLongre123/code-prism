# Quick Task 261223-rbq: Standardize Dark-Mode Color Tokens - Context

**Gathered:** 2026-12-23
**Status:** Ready for planning

<domain>
## Task Boundary

Standardize CodePrism's dark-mode color tokens across the app using ONLY the existing workspace palette (`globals.css`), without inventing/adding new colors or altering layout, spacing, animations, or component logic.

</domain>

<decisions>
## Implementation Decisions

### Palette Source of Truth
- Surfaces: `--background` (`#1a1a1a`), `--panel` / `--card` (`#262626`), `--panel-hover` / `--card-hover` (`#323232`), `--border` / `--panel-border` / `--card-border` (`#303030`)
- Text: `--foreground` (`#eff1f6`), `--muted-fg` (`#b3b3b3`), `--muted` (`#8a8a8a`)
- Core accents: `--accent` / `--color-medium` (`#ffa116`, hover `#ffb340`), `--color-easy` (`#00b8a3`), `--color-easy-alt` (`#2cbb5d`), `--color-lc-blue` (`#0a84ff`, hover `#1a90ff`), `--color-hard` (`#f8615c`)

### Token Additions & Replacements
- Add `--color-accent-fg: #1a1a1a`, `--color-popover: var(--panel)`, `--color-popover-foreground: var(--foreground)`, `--color-secondary: var(--panel-border)`, and error/inline-eval CSS variables in `globals.css`.
- Replace hardcoded dark colors in `src/app/page.tsx`, `MainNavbar.tsx`, `PointerBadge.tsx`, `CategoryFilter.tsx` (sub-pill borders), `ExecutionResultCard.tsx`, `LinkedListNode.tsx`, `frame-layout.ts`, `TimelineScrubber.tsx`, `LinkedListVisualizer.tsx`, `ImplicitGraphVisualizer.tsx`, `UniversalDebugger.tsx`.
- Preserve `setup.ts` (`tokyo-night`), `POINTER_PALETTE`, React Flow dot-grid (`#303030`, gap 16, size 1), cycle back-edge (`#FFA116`), `purple-500/400`, `emerald-500/400`, and non-color layout/logic.

</decisions>
