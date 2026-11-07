---
phase: 04-time-travel-player
plan: 02
subsystem: time-travel-player
tags:
  [
    react,
    glassmorphism,
    slider,
    timeline,
    requestAnimationFrame,
    playback-engine,
  ]

# Dependency graph
requires:
  - phase: 04-time-travel-player (plan 01)
    provides: Zustand player state and computeFrameGraph
provides:
  - TimeTravelPlayer floating glassmorphism dock 16px above canvas
  - TimelineScrubber component with milestone event tick markers
  - 60fps requestAnimationFrame delta-time playback loop with speed scaling and auto-pause
affects: [04-03-PLAN, visualizer]

# Tech tracking
tech-stack:
  added: []
  patterns:
    [
      RAF Delta-Time Accumulator,
      Glassmorphism Floating Dock,
      Milestone Timeline Ticks,
    ]

key-files:
  created:
    - src/components/player/TimeTravelPlayer.tsx
    - src/components/player/TimelineScrubber.tsx
    - src/components/player/usePlaybackEngine.ts
    - src/components/player/__tests__/playback-engine.test.ts
    - src/components/player/__tests__/time-travel-player.test.ts
  modified:
    - src/components/visualizer/LinkedListVisualizer.tsx

key-decisions:
  - "Floating dock positioned 16px above canvas bottom with backdrop blur and minimize toggle (D-04, D-03)"
  - "Timeline scrubber with synchronous range input for instant 60fps frame switching (D-10)"
  - "Color-coded event tick pips (amber for mutation, blue for return, red for error) (D-11)"
  - "60fps requestAnimationFrame engine with 500ms base interval scaling by speed preset (D-07, D-09)"
  - "Background tab pause detection via document.visibilityState (T-04-02)"

requirements-completed: [PLAY-01, PLAY-02, PLAY-03, PLAY-05, PLAY-06]

duration: 15min
completed: 2026-10-19
---

# Phase 4 Plan 02: Floating Player Dock, Scrubber & RAF Playback Engine Summary

**Floating Time-Travel Player dock, tactile timeline scrubber with color-coded milestone ticks, and 60fps RAF delta-time playback loop.**

## Accomplishments

1. **Floating TimeTravelPlayer Dock**:
   - Modern glassmorphism floating bottom bar 16px above canvas bottom (`D-04`).
   - Top action subtitle row displaying current frame event badge, operation message, minimize toggle, and close button (`D-06`, `D-03`).
   - Full transport controls: Jump to Start (`|<<`), Step Back (`<`), Play/Pause (`▶`/`❚❚`), Step Forward (`>`), Jump to End (`>>|`).
   - Monospace Step counter badge: `Step {currentStep} / {totalSteps - 1}`.
   - Quick speed selector button cycling across `[0.5x, 1x, 2x, 4x]`.
   - Camera auto-follow toggle button with green active glow.

2. **Timeline Scrubber with Milestone Ticks (`TimelineScrubber.tsx`)**:
   - Continuous native slider range input synchronized directly with Zustand `currentStep`.
   - Milestone event ticks rendered directly on the track:
     - Amber pins (`#f59e0b`) for `mutation` frames.
     - Blue pins (`#3b82f6`) for `return` frames.
     - Red pins (`#ef4444`) for `error` frames.
   - Interactive hover tooltips showing step index, event type, and operation description.

3. **60fps RAF Playback Engine (`usePlaybackEngine.ts`)**:
   - Frame delta-time accumulator based on `performance.now()`.
   - Scales interval with playback speed presets: `500ms / speed` (`0.5x` = 1000ms, `1x` = 500ms, `2x` = 250ms, `4x` = 125ms).
   - Auto-pauses and resets play icon at the final frame (`D-08`).
   - Automatically pauses on tab backgrounding to protect CPU/battery (`T-04-02`).

4. **Live Visualizer Integration (`LinkedListVisualizer.tsx`)**:
   - Mounts `<TimeTravelPlayer />` seamlessly above the React Flow canvas when debugging.
   - Derives and updates the canvas graph live on every step and scrub at 60fps.
