# Plan — 261223-t01: Flagship CodePrism Homepage

## Architecture (`src/components/home/*` + `src/app/page.tsx`)
1. **`HeroShowcase.tsx` + `HeroCycleSimulator.tsx`**:
   - Masked dot-grid background (`radial-gradient` using `var(--border)`).
   - Eyebrow pill: `Public Beta · 8 Full Visualizers · 21 Ready to Run`.
   - `<h1>` headline + concise 2-line subheadline + Dual CTAs (`Try Linked List Cycle Live →` -> `/workspace/linked-list-cycle`, `Explore Problems` -> `/problems`) + micro-line `No signup required · Runs in your browser`.
   - Centerpiece interactive 16-step Linked List Cycle (`3 -> 2 -> 0 -> -4` with curved amber back-edge `-4 -> 2`, `HEAD`/`SLOW`/`FAST` badges, meeting detection on Step 12 / cycle highlight on Step 13+, floating mini Call Stack & `slow = slow.next; fast = fast.next.next` snippet with live inline variable eval chips, interactive Play/Pause + Step Prev/Next + Step 1..16 scrubber + Speed toggle) inside a CSS perspective / subtle Framer Motion mouse-parallax frame (`prefers-reduced-motion` safe) with scroll-linked depth reveal.
2. **`PipelineStrip.tsx`**:
   - Interactive 4-stage under-the-hood strip (`1. Write JS/TS in Monaco` -> `2. Babel AST Instrumentation` -> `3. Isolated Web Worker Sandbox` -> `4. React Flow Canvas + Time-Travel Snapshots`) with hover/click stage inspection.
3. **`FeatureBentoGrid.tsx`**:
   - 6 interactive visual Bento cards:
     1. Time-Travel Debugger (step controls, breakpoints, 1x speed, mutation/return/breakpoint ticks, inline eval).
     2. LeetCode-Style Workspace (split-pane preview, `Ctrl+Enter` Run / `Ctrl+Shift+Enter` Debug, Auto-saved, Cases 1–4+, Accepted badge).
     3. Toggleable Floating Debug Panels (`Code Editor (C)`, `Call Stack (S)`, `Variables`, `Hash Maps` toggles).
     4. Zero-Freeze Web Worker Sandboxing (`MAX_EXECUTION_TIME = 2000ms`, `MAX_FRAMES = 1000` guard preview).
     5. Curated Problem Library (`Visualize 8` purple & `Ready to Run 21` emerald pills vs `303` broader catalogue).
     6. Built for Long Sessions (split Dark `#1a1a1a` vs Soft Light `#eef0f3` live mini-preview card).
4. **`BeforeAfterComparison.tsx`**:
   - Two-column contrast: Left `The Old Way` (`console.log` spam & cryptic null errors styled with `bg-error-surface border-error-border text-error-fg`) vs Right `The CodePrism Way` (clean live pointer nodes, amber cycle edge, inline annotations, `border-easy/40` border).
5. **`PatternRoadmap.tsx`**:
   - Transparent status grid: `LIVE NOW` (`Fast & Slow Pointers · 8 Full Visualizers`, `Arrays & Kadane's · Ready-to-Run + Breakpoints`) vs `COMING NEXT` (`Sliding Window`, `Binary Trees & Recursion Tree`, `Graphs BFS/DFS`, `Structured Study Roadmaps & Pattern Tracking`).
6. **`FinalConversionBanner.tsx`**:
   - Closing CTA (`Debug Your Next Pattern Visually` -> `/workspace/linked-list-cycle` & `/problems`) + subtle Beta Feedback strip (`Spotted a bug or want a specific visualizer next?` with clearly marked `BETA_FEEDBACK_URL` / `/contact` + placeholder constant for easy replacement).
7. **`src/app/page.tsx`**:
   - Composes `<Navbar />` + `<main>` sections inside `<MotionConfig reducedMotion="user">` with clean semantic layout.
