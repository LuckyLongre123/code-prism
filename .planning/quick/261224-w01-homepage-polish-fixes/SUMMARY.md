---
id: 261224-w01
status: complete
date: 2026-12-24
---

# Summary — 261224-w01: Homepage 5 Polish Fixes

1. **Removed Video Letterbox Bars** (`src/components/home/HeroVideoStage.tsx`): Replaced `aspect-video` with `w-full h-auto block` so the video renders edge-to-edge at its intrinsic ratio inside its 1px `border-border` frame.
2. **Blocked Browser PiP Overlay** (`src/components/home/HeroVideoStage.tsx`): Added `disablePictureInPicture`, `controlsList="nodownload noplaybackrate"`, and `pointer-events-none` on `<video>`, routing click-to-toggle-play cleanly through the accessible parent `<button>`.
3. **Single-Line Hero Headline** (`src/app/page.tsx`): Tuned `<h1>` to `text-3xl sm:text-4xl lg:text-5xl ... leading-[1.1] text-balance` so `"Time-travel debugging for DSA."` sits cleanly on one line at `1280px+`.
4. **Shortened Chapter Subtitles** (`src/components/home/HeroVideoStage.tsx`): Updated subtitles to `"HEAD, SLOW, FAST on cycle"`, `"Draggable code & inline eval"`, and `"Collision at -4 returns true"`, removing `truncate` and `line-clamp-1`.
5. **Screen 2 Alignment + SVG Connectors + `layoutId` Polish** (`src/components/home/FeatureSwitcher.tsx` & `HeroVideoStage.tsx`): Switched desktop split to `lg:items-stretch` with `h-full flex flex-col justify-between`, added inline SVG forward arrows + amber cycle back-edge (`var(--accent)`) on `Scrub backward and forward`, and added `layoutId="hero-chapter-active"` and `layoutId="feature-row-active"` guarded by `useReducedMotion()`.
