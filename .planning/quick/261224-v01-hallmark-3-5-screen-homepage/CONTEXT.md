# Context — 261224-v01: Hallmark 3.5-Screen Homepage Redesign

## Goal
Compress CodePrism's homepage (`src/app/page.tsx` and `src/components/home/*`) into a tight, zero-slop, fully responsive 3.5-screen product homepage using real recorded demo video (`public/demo/demo-dark.*` + `demo-poster.webp`), locked Dark & Soft Light tokens, and clean `overflow-x: clip` layout discipline.

## Verified Assets & Counts
- Video assets verified in `public/demo/`: `demo-dark.webm` (349,541 B), `demo-dark.mp4` (304,893 B), `demo-poster.webp` (24,280 B).
- Verified catalog counts: `8` visualizers, `21` ready-to-run, `303` total catalogued; Linked List Cycle route: `/workspace/linked-list-cycle`.
- Global overflow fix: `overflow-x: clip` on `html, body` in `globals.css` and `overflow-x-clip` in `layout.tsx`.
- Footer fix: `Footer.tsx` updated to `max-w-[1120px]` with `min-w-0 flex-1` and `break-words` so tagline wraps cleanly across 375px–1920px without clipping.
