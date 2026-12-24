# Quick Task 261223-rbq: Research Findings

## Undefined Tailwind Utility Tokens Found
- `text-accent-fg`: used in `src/app/settings/page.tsx:837` and `src/components/workspace/WorkspaceLayout.tsx:236`; missing `--color-accent-fg` in `@theme inline`.
- `bg-popover` / `text-popover-foreground`: used in `src/components/player/TimelineScrubber.tsx:115,141`; missing `--color-popover` / `--color-popover-foreground` in `@theme inline`.
- `bg-secondary` / `bg-secondary/80`: used in `src/components/visualizer/LinkedListVisualizer.tsx:173`; missing `--color-secondary` in `@theme inline`.

## Hardcoded Surface / Error / Accent Locations
- Error surface hexes (`#281414`, `#482020`, `#f87171`): `ExecutionResultCard.tsx`, `LinkedListVisualizer.tsx`, `ImplicitGraphVisualizer.tsx`, `UniversalDebugger.tsx`, and `.algo-error-text` in `globals.css`.
- Inline eval hexes (`#a9b1d6`, `#5eead4`, `#fda4af`, `rgba(...)`): `.algo-inline-eval-*` in `globals.css`.
- `src/app/page.tsx:3`: `bg-[#0a0a0a] text-white`.
- `src/components/navbar/MainNavbar.tsx`: `bg-black/50`, `bg-black/80`, `border-white/10`, `text-white`, `text-zinc-400`, `hover:text-zinc-200`, `text-zinc-300`, `bg-white/10`, `hover:bg-white/5`, `hover:bg-white/10`. Note: `src/components/navbar/__tests__/main-navbar.test.tsx` asserts these classes and must be updated alongside `MainNavbar.tsx`.
- `src/components/visualizer/PointerBadge.tsx`: `bg-zinc-900/95`, `border-zinc-700/80` (plus inner zinc borders/text in tooltip).
- `src/components/dashboard/CategoryFilter.tsx`: `border-zinc-600/80` on active sub-topic pills (`catalog-redesign.test.tsx:235` checks `bg-zinc-800 text-foreground font-semibold`, which stays intact).
- Teal/green & blue drift: `LinkedListNode.tsx:21-22` (`#22c55e`), `frame-layout.ts:31,37,666,673` (`#22c55e`, `#3b82f6`), `ExecutionResultCard.tsx:408,579,580,670,747,748` (`text-green-500`), `TimelineScrubber.tsx:39` (`#3b82f6`).
