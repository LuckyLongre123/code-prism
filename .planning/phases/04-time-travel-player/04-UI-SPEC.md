---
phase: 4
slug: 04-time-travel-player
status: approved
reviewed_at: 2026-10-19
shadcn_initialized: false
preset: none
created: 2026-10-19
---

# Phase 4 — UI Design Contract (Time-Travel Player & Timeline Scrubber)

> Visual and interaction contract for Phase 4: Time-Travel Player. Specifies the floating player dock, scrubber timeline, event tick markers, transport controls, and canvas active-node highlights.

---

## Design System

| Property          | Value                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Component library | Native HTML + Tailwind CSS (LeetCode-dark theme)                                                                          |
| Icon library      | Lucide React                                                                                                              |
| Typography        | Inter (UI) / JetBrains Mono (Step counters & variables)                                                                   |
| Dock Background   | `bg-panel/90 backdrop-blur-md border border-border/80 shadow-2xl rounded-2xl`                                             |
| Scrubber Track    | `h-1.5 w-full rounded-lg bg-panel-border/80 accent-easy`                                                                  |
| Accent Colors     | Green: `#22c55e` (Play/Active), Amber: `#f59e0b` (Mutation pip), Blue: `#3b82f6` (Return pip), Red: `#ef4444` (Error pip) |

---

## Component Layout & Interaction Specifications

### 1. Floating Time-Travel Player Dock (`TimeTravelPlayer.tsx`)

- **Positioning**:
  - `absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-2xl px-4 py-3 select-none`
  - Floating 16px above the canvas bottom to ensure maximum visible graph area.
  - Entrance animation: `animate-in slide-in-from-bottom-4 duration-200 fade-in`.
- **Top Row (Step Action Subtitle & Window Controls)**:
  - Left: Event type badge + action description: `<span className="font-mono text-xs text-muted-fg font-medium truncate">` (e.g. `Pointer fast moved to node_2`).
  - Right: Minimize toggle and Close button (<kbd>×</kbd>) allowing the user to dismiss the dock.
- **Middle Row (Scrubber Track & Milestone Markers)**:
  - Continuous native range slider `<input type="range">` spanning step `0` to `frames.length - 1`.
  - Color-coded event tick pips overlaid on track:
    - Amber (`#f59e0b`) for `mutation` frames
    - Blue (`#3b82f6`) for `return` frames
    - Red (`#ef4444`) for `error` frames
  - Hovering a tick pip displays a clean tooltip with step index and event summary.
- **Bottom Row (Transport Controls)**:
  - Left: Jump to Start (<kbd>|&lt;&lt;</kbd>), Step Back (<kbd>&lt;</kbd>), Play/Pause (<kbd>▶</kbd>/<kbd>❚❚</kbd>), Step Forward (<kbd>&gt;</kbd>), Jump to End (<kbd>&gt;&gt;|</kbd>).
  - Center: Step badge `<span className="font-mono text-xs text-muted font-medium bg-background/60 px-2 py-0.5 rounded border border-border/40">Step {currentStep} / {totalSteps - 1}</span>`.
  - Right:
    - Speed Selector dropdown / pill (`0.5x`, `1x`, `2x`, `4x`).
    - "Follow Node" crosshair toggle icon (glows green when active).

---

### 2. Canvas Node Visual Highlighting (`LinkedListNode.tsx`)

- Nodes with active pointers render their color-coded floating badges.
- The node referenced by the latest event receives an intense glow highlight:
  - Default: `ring-2 ring-easy ring-offset-2 ring-offset-background shadow-[0_0_15px_rgba(34,197,94,0.35)]`.
  - Mutation target: Amber ring `ring-2 ring-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.35)]`.

---

### 3. Dual-Mode Activation (Run vs Debug)

- **Run Button**:
  - Clicking **Run** executes batch validation in Web Worker and opens the **Test Result** tab.
  - The time-travel player dock remains hidden.
- **Debug Button**:
  - Clicking **Debug** (or pressing <kbd>Ctrl+Shift+Enter</kbd>) executes the active test case in Web Worker, automatically switches to the **Visualizer** canvas tab, resets `currentStep = 0`, and slides up the floating player dock.
