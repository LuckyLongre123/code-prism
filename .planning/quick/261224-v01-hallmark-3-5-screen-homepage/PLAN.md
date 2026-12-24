# Plan — 261224-v01: Hallmark 3.5-Screen Homepage

1. **Global Overflow & Footer Fixes**:
   - `src/app/globals.css`: add `overflow-x: clip` on `html, body` and route `body` `font-family` through `var(--font-sans)`.
   - `src/app/layout.tsx`: switch `overflow-x-hidden` to `overflow-x-clip`.
   - `src/components/footer/Footer.tsx`: fix text clipping via `max-w-[1120px]`, `min-w-0 flex-1`, `break-words`, `min-h-[44px]` link targets, and crisp `:focus-visible` outlines.
2. **Homepage Components (`src/components/home/*`)**:
   - `HeroVideoStage.tsx`: Real `<video>` player (`demo-dark.webm`, `demo-dark.mp4`, `demo-poster.webp`) with `IntersectionObserver` auto-pause/resume, `prefers-reduced-motion: reduce` awareness, Play/Pause button, and 3 clickable chapter tabs (`0s`, `6s`, `11s`) synced with `onTimeUpdate`.
   - `FeatureSwitcher.tsx`: Desktop `lg:grid-cols-[minmax(0,35%)_minmax(0,65%)]` switcher + `< lg` expandable accordion rendering 4 sentence-case features with flat, card-in-card-free visual stages.
   - `PatternIndex.tsx`: `What works today` hairline-divided rows linking to `/workspace/linked-list-cycle` and `/problems`, plus inline `In progress` list.
   - `ClosingBand.tsx`: Tight closing strip with `Debug your next pattern visually.`, `Launch workspace`, and `Send beta feedback` (`BETA_FEEDBACK_HREF`).
3. **`src/app/page.tsx`**:
   - Clean 4-screen layout inside `max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8` with `Time-travel debugging for DSA.`, 12-word supporting sentence, dual `min-h-[44px]` CTAs, and ~260–330 total visible words.
4. **Tests & Verification**:
   - Update `src/components/home/__tests__/homepage.test.tsx`, run `bun test`, `eslint`, word count check, token audit, and `bun run build`.
