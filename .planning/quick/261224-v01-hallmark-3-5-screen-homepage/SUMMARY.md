---
id: 261224-v01
status: complete
date: 2026-12-24
---

# Summary — 261224-v01: Hallmark 3.5-Screen Homepage

## Replaced Architecture
- Deleted 6 bloated 7-screen homepage components (`HeroCycleSimulator.tsx`, `PipelineStrip.tsx`, `FeatureBentoGrid.tsx`, `BeforeAfterComparison.tsx`, `PatternRoadmap.tsx`, `FinalConversionBanner.tsx`).
- Built tight 4-screen architecture:
  1. `src/app/page.tsx` + `src/components/home/HeroVideoStage.tsx`: Single-weight `Time-travel debugging for DSA.`, 12-word supporting sentence, dual `min-h-[44px]` CTAs, real `<video>` (`demo-dark.webm` / `demo-dark.mp4` / `demo-poster.webp`) with `IntersectionObserver` + `prefers-reduced-motion: reduce` support, Play/Pause control, and 3 synced chapter tabs (`0s`, `6s`, `11s`).
  2. `src/components/home/FeatureSwitcher.tsx`: Desktop `35% / 65%` switcher (`lg:grid-cols-[minmax(0,35%)_minmax(0,65%)]`) and `< lg` accordion with 4 sentence-case features and flat visual stages.
  3. `src/components/home/PatternIndex.tsx`: Clean hairline-divided `What works today` list + inline `In progress` line.
  4. `src/components/home/ClosingBand.tsx`: Horizontal closing band with `Debug your next pattern visually.`, `Launch workspace`, and `Send beta feedback` (`BETA_FEEDBACK_HREF` at line 9).
- Global fixes:
  - `src/app/globals.css`: `overflow-x: clip` on `html, body` and `font-family: var(--font-sans)` on `body`.
  - `src/app/layout.tsx`: `overflow-x-clip` on `body`.
  - `src/components/footer/Footer.tsx`: `max-w-[1120px]`, `min-w-0`, `break-words`, and `min-h-[44px]` touch targets eliminating description clipping across 375px–1920px.
