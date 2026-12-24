---
id: 261224-y01
status: complete
date: 2026-12-24
---

# Summary — 261224-y01: Screen 2 Feature Switcher Screenshots & Stage Overhaul

1. **Inspected Screenshots (`public/features/`)**:
   - `scrubber.png`: `3140 x 1144` (Tab 1: `Scrub backward and forward`)
   - `workspace.png`: `2304 x 1820` (Tab 3: `Focused IDE workspace`)
   - `inline-eval.png`: `2044 x 792` (Tab 4: `Skip console.log dry-runs`)
2. **Overhauled `src/components/home/FeatureSwitcher.tsx`**:
   - Removed the redundant repeated feature title from the right visual stage and removed `justify-between` vertical voids.
   - Locked desktop stage container to a single `aspect-[16/10] rounded-xl border border-border bg-panel overflow-hidden` frame (`lg:items-stretch` with `flex-1` left rows) so all 4 tabs match height cleanly with zero layout jump.
   - Tabs 1, 3, and 4 render real screenshots via `next/image` with `w-full h-full object-contain` inside `p-3 sm:p-4` (zero edge cropping) and `opacity` crossfade via `AnimatePresence` (`useReducedMotion()` respected).
   - Tab 2 (`Real code, instrumented live`) renders a centered `User code` (`slow = slow.next;`) / `Instrumented` (`__trace(18, { slow, fast });`) bar above the 4-row hairline-divided pipeline (`Parse / Babel`, `Wrap / Proxy`, `Isolate / Worker 2000ms`, `Snapshot / 1,000 frames`).
   - Mobile/tablet (`< lg`) accordion adapts Tab 2 height cleanly (`aspect-auto sm:aspect-[16/10]`) and keeps screenshot tabs at `aspect-[16/10]`.
3. **Hero Video Check (`src/components/home/HeroVideoStage.tsx`)**:
   - Retained exact `-mt-[2.5%] -mb-[2.5%]` vertical-only negative margin crop for the `32px` (`32 / 1280 = 2.5%`) top/bottom black strips inside `overflow-hidden rounded-xl border border-border`.
