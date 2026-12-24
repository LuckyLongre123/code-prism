---
phase: quick-261223-rbq
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/app/globals.css
  - src/app/page.tsx
  - src/components/navbar/MainNavbar.tsx
  - src/components/navbar/__tests__/main-navbar.test.tsx
  - src/components/visualizer/PointerBadge.tsx
  - src/components/dashboard/CategoryFilter.tsx
  - src/components/visualizer/LinkedListNode.tsx
  - src/lib/graph/frame-layout.ts
  - src/components/visualizer/ExecutionResultCard.tsx
  - src/components/visualizer/LinkedListVisualizer.tsx
  - src/components/visualizer/ImplicitGraphVisualizer.tsx
  - src/components/visualizer/UniversalDebugger.tsx
  - src/components/player/TimelineScrubber.tsx
autonomous: true
must_haves:
  truths:
    - "All undefined Tailwind tokens (accent-fg, popover, popover-foreground, secondary) resolve in @theme inline"
    - "Error container and inline-eval hexes are mapped to named CSS variables without changing dark-mode appearance"
    - "Home page, MainNavbar, PointerBadge, and CategoryFilter sub-pills use semantic tokens from globals.css"
    - "HEAD/CURR/SLOW node glow and pointer color use #00b8a3; Accepted uses text-easy; standard blue uses #0a84ff"
    - "Monaco tokyo-night theme, POINTER_PALETTE, React Flow dot-grid, and cycle back-edge remain untouched"
    - "bun run build and targeted tests pass with zero TypeScript or build errors"
  artifacts:
    - path: "src/app/globals.css"
      provides: "Missing @theme inline tokens and named error/inline-eval CSS custom properties"
    - path: "src/components/navbar/MainNavbar.tsx"
      provides: "Semantic token glassmorphism navbar styling"
  key_links:
    - from: "src/components/visualizer/LinkedListNode.tsx"
      to: "src/lib/graph/frame-layout.ts"
      via: "HEAD/CURR/SLOW #00b8a3 activePointerColor"
---

# Quick Task 261223-rbq: Standardize Dark-Mode Color Tokens

## Tasks
1. Define missing `@theme inline` tokens (`--color-accent-fg`, `--color-popover`, `--color-popover-foreground`, `--color-secondary`, `--color-error-surface`, `--color-error-border`, `--color-error-fg`) and named CSS variables for error containers and `.algo-inline-eval-*` in `src/app/globals.css`.
2. Replace stray hardcoded dark backgrounds/borders/text in `src/app/page.tsx`, `src/components/navbar/MainNavbar.tsx` (+ update `main-navbar.test.tsx`), `src/components/visualizer/PointerBadge.tsx`, `src/components/dashboard/CategoryFilter.tsx`, `src/components/visualizer/ExecutionResultCard.tsx`, `src/components/visualizer/LinkedListVisualizer.tsx`, `src/components/visualizer/ImplicitGraphVisualizer.tsx`, and `src/components/visualizer/UniversalDebugger.tsx`.
3. Align teal/green & blue drift in `src/components/visualizer/LinkedListNode.tsx`, `src/lib/graph/frame-layout.ts`, `src/components/visualizer/ExecutionResultCard.tsx`, and `src/components/player/TimelineScrubber.tsx`, preserving `setup.ts`, `POINTER_PALETTE`, dot-grid, and cycle back-edge.
4. Run token grep audit, unit tests, and `bun run build`.
