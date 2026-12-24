# Context — 261223-t01: Flagship CodePrism Homepage

## Scope & Design Direction
Replace placeholder [page.tsx](file:///d:/DEV/CodePrism/src/app/page.tsx) with a flagship, developer-tool grade homepage modularized under `src/components/home/*`, using 100% semantic Dark & Soft Light theme tokens from [globals.css](file:///d:/DEV/CodePrism/src/app/globals.css).

## Key Constraints
- **60-30-10 color balance**: 60% `bg-background` + masked dot-grid canvas (`var(--border)` dots); 30% `bg-panel` cards + `1px` `border-border` + `font-sans` (`Inter`) / `font-mono` (`JetBrains Mono`); 10% purposeful accents (`bg-accent text-accent-fg`, `text-accent-text`, `bg-easy text-easy-text`, purple `Visualize`, emerald `Ready to Run`, `text-lc-blue`, `bg-error-surface border-error-border text-error-fg`).
- Zero hardcoded `#0a0a0a`, `#000`, `#fff` page/card backgrounds or body text.
- Real verified routes (`/workspace/linked-list-cycle`, `/problems`, `/contact`) and real counts (`8` Full Visualizers, `21` Ready to Run, `303` Catalogued).
- GPU-composited Framer Motion (`transform` / `opacity`) honoring `useReducedMotion()` (`<MotionConfig reducedMotion="user">`), responsive without horizontal overflow, no fake metrics/testimonials.
