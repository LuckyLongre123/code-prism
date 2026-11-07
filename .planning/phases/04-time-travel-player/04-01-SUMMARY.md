---
phase: 04-time-travel-player
plan: 01
subsystem: time-travel-player
tags: [zustand, react-flow, graph-derivation, snapshots, time-travel]

# Dependency graph
requires:
  - phase: 03-sandbox-execution-engine
    provides: Web Worker execution and immutable Frame snapshots
provides:
  - Zustand player slice with currentStep, isPlaying, playbackSpeed, isPlayerOpen, autoFollow
  - Strict step boundary clamping [0, frames.length - 1] (T-04-04)
  - computeFrameGraph O(1) derivation engine transforming Frame snapshots into React Flow nodes and edges
affects: [04-02-PLAN, 04-03-PLAN, visualizer]

# Tech tracking
tech-stack:
  added: []
  patterns:
    [
      O(1) Snapshot Graph Mapping,
      Boundary Clamping,
      Active Node Theme Highlighting,
    ]

key-files:
  created:
    - src/lib/graph/frame-layout.ts
    - src/lib/store/__tests__/player-store.test.ts
    - src/lib/graph/__tests__/frame-layout.test.ts
  modified:
    - src/lib/store/execution-store.ts
    - src/lib/graph/layout.ts

key-decisions:
  - "Direct O(1) graph derivation from precomputed Frame.nodes without delta lag (D-10)"
  - "Strict step index clamping in setCurrentStep, stepForward, and stepBackward (T-04-04)"
  - "Automatic pause when reaching final frame in stepForward"

requirements-completed: [PLAY-01, PLAY-02, PLAY-04, PLAY-05, PLAY-07]

duration: 12min
completed: 2026-10-19
---

# Phase 4 Plan 01: Zustand Player Store & Frame Graph Derivation Summary

**Zustand execution store player slice and high-performance O(1) Frame-to-ReactFlow graph derivation engine.**

## Accomplishments

1. **Zustand Player Slice**:
   - Manages `currentStep`, `isPlaying`, `playbackSpeed`, `isPlayerOpen`, `autoFollow`.
   - Boundary-safe navigation actions: `setCurrentStep`, `stepForward`, `stepBackward`, `jumpToStart`, `jumpToEnd`, `togglePlay`, `setPlaybackSpeed`, `setIsPlayerOpen`, and `toggleAutoFollow`.
   - Guaranteed clamping within `[0, frames.length - 1]` with no uncaught index crashes (`T-04-04`).

2. **Frame Graph Derivation (`computeFrameGraph`)**:
   - Transforms `Frame.nodes` and `Frame.pointers` into React Flow `Node[]` and `Edge[]` in $O(1)$ time without delta recomputation.
   - Preserves horizontal spacing (`x = idx * 150 + 40, y = 80`).
   - Identifies cycle back-edges and routes them with custom `CycleEdge` curved styling.
   - Detects terminal null points and attaches an explicit null node.
   - Highlights active node with canonical pointer theme colors.

3. **Automated Unit Testing**:
   - 10 unit tests for player store state transitions and boundary clamping.
   - 5 unit tests for graph layout transformation, cycle routing, and active node detection.
