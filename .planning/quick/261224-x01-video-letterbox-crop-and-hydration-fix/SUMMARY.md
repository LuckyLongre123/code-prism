---
id: 261224-x01
status: complete
date: 2026-12-24
---

# Summary — 261224-x01: Vertical-Only Demo Video Letterbox Crop & Hydration Fix

1. **Fixed Hydration Mismatch** (`src/components/home/HeroVideoStage.tsx`): Removed render-time `autoPlay={!prefersReducedMotion}` mismatch (SSR `null` vs client `true`/`false`); post-hydration `useEffect` + `IntersectionObserver` triggers `.play()` cleanly only when `!prefersReducedMotion && !manualPaused`.
2. **Measured & Cropped Letterbox Bars** (`src/components/home/HeroVideoStage.tsx`):
   - Measured `public/demo/demo-poster.webp` via `sharp`: `1280x720`, top black bar = `32px`, bottom black bar = `32px`.
   - `32 / 1280 = 2.5%` of container width.
   - Removed `-mt-[5%] scale-[1.03]` from parent `<button>` and applied `-mt-[2.5%] -mb-[2.5%]` directly on `<video>` inside `relative overflow-hidden rounded-xl border border-border`, cropping top/bottom black bars cleanly without scaling or clipping left/right controls and with zero jump between poster and playing video.
