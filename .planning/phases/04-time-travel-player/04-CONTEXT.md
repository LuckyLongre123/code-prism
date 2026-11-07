# Phase 04: Time-Travel Player - Context

**Gathered:** 2026-10-19  
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 4 delivers the interactive Time-Travel Player and timeline scrubber for AlgoTrace. When a user clicks **Debug** (or presses <kbd>Ctrl+Shift+Enter</kbd>), the platform safely executes the code in the Web Worker and opens the time-travel player dock floating above the React Flow canvas. Users can play, pause, step forward/backward, jump to start/end, adjust speed, and scrub across frames with instant O(1) visual updates, smart camera tracking, and color-coded event markers.

A standard **Run** click remains dedicated to fast batch validation and the Test Result tab without opening the time-travel player.

</domain>

<decisions>
## Implementation Decisions

### 1. Player Activation & Dual-Mode Execution

- **D-01 (Strict Debug Activation Rule):** The time-travel player controls and timeline scrubber MUST ONLY activate and slide up when the user clicks the **Debug** button in the Navbar or triggers the debug hotkey (<kbd>Ctrl+Shift+Enter</kbd> / <kbd>Cmd+Shift+Enter</kbd>). A standard **Run** click (<kbd>Ctrl+Enter</kbd>) executes the code and switches to the Test Result tab without launching the time-travel player dock.
- **D-02 (Canvas State Before Debug):** Before Debug is clicked (or when 0 frames exist), the player bar remains completely hidden, keeping the canvas clean for initial static problem inspection.
- **D-03 (Player Minimization / Close Toggle):** The floating dock includes a minimize / close button to collapse the player into a subtle pill or close it until Debug is clicked again.

### 2. Player Controls Layout & Placement

- **D-04 (Floating Bottom Dock):** Modern glassmorphism pill dock floating 16px above the canvas bottom (`backdrop-blur-md bg-panel/90 border border-border/80 shadow-2xl`). Preserves maximum canvas viewport area.
- **D-05 (Full Transport Bar):** Transport controls include:
  - Jump to Start (<kbd>|&lt;&lt;</kbd>)
  - Step Backward (<kbd>&lt;</kbd>)
  - Play / Pause toggle (<kbd>▶</kbd> / <kbd>❚❚</kbd>)
  - Step Forward (<kbd>&gt;</kbd>)
  - Jump to End (<kbd>&gt;&gt;|</kbd>)
  - Step Counter badge (`Step X / Y`)
  - Speed Selector dropdown (`0.5x`, `1x`, `2x`, `4x`)
  - "Follow Node" camera toggle icon
- **D-06 (Step Action Subtitle):** An informative action description is rendered directly inside the dock above the timeline slider (e.g., `"Pointer fast moved to node_2"` or `"node_1.next linked to node_3"`).

### 3. Playback Engine & Speed Controls

- **D-07 (RAF Playback Timing Loop):** Auto-advance is implemented using `requestAnimationFrame` with a delta-time accumulator rather than `setInterval`, ensuring 60fps jitter-free scheduling, automatic pausing when the browser tab is backgrounded, and smooth speed scaling.
- **D-08 (Auto-Pause at Final Frame):** When playback reaches the last frame (`step === frames.length - 1`), auto-advance automatically stops, the Play icon resets, and the final state/return value remains displayed (no automatic loop).
- **D-09 (Base Playback Speed):** Base speed (1x) is set to **500ms** per step:
  - `0.5x` = 1000ms
  - `1x` = 500ms
  - `2x` = 250ms
  - `4x` = 125ms

### 4. Scrubber Scrubbing & Frame Markers

- **D-10 (Direct O(1) Synchronous Scrubbing):** Dragging the scrubber slider updates the React Flow node graph synchronously. Because each frame stores a full immutable snapshot (`Record<string, NodeData>`), lookups are O(1) with zero delta drift or scrubbing lag.
- **D-11 (Color-Coded Event Tick Marks):** The scrubber track features subtle visual event pips for key algorithmic milestones:
  - Amber pips for `.next` pointer mutations
  - Blue pips for function returns
  - Red pips for error or limit cutoff frames
  - Hovering a pip displays a tooltip with step number and event description.

### 5. Canvas Auto-Scroll & Camera Tracking

- **D-12 (Smart Viewport Tracking):** Camera auto-pan (`setCenter`) triggers only when the active node moves outside or near the boundary of the visible React Flow canvas viewport, avoiding disorienting camera jitter when pointers move between nearby nodes.
- **D-13 (Manual Pan/Zoom Independence):** If the user manually drags or zooms the canvas during playback, auto-scroll is temporarily suspended so the camera never fights user mouse interaction.
- **D-14 (Node Glow Highlighting):** All nodes referenced by active pointers display their respective pointer badges; the node most recently referenced in the current step receives an intense visual glow/ring in that pointer's theme color.

### 6. Keyboard Shortcuts & Focus Management

- **D-15 (Context-Aware Hotkeys):**
  - <kbd>Ctrl+Enter</kbd> / <kbd>Cmd+Enter</kbd>: Triggers **Run** (batch validation + Test Result tab).
  - <kbd>Ctrl+Shift+Enter</kbd> / <kbd>Cmd+Shift+Enter</kbd>: Triggers **Debug** (execution + open Time-Travel Player on canvas).
  - <kbd>Space</kbd>: Toggles Play / Pause when focus is NOT inside Monaco editor or text inputs.
  - <kbd>Left Arrow</kbd> / <kbd>Right Arrow</kbd>: Step Backward / Step Forward when focus is NOT inside text inputs.

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing:**

### Architecture & Requirements

- `GEMINI.md` — Technical constraints (Zustand store drives player, MAX_FRAMES = 1000, Full snapshots per frame)
- `.planning/REQUIREMENTS.md` §PLAY — PLAY-01 to PLAY-07, EDIT-03, EDIT-06
- `.planning/PROJECT.md` §Time-Travel Player (Zustand) — Player slider, auto-scroll, speed controls

### Data Contracts & State

- `src/types/index.ts` — `Frame`, `NodeData`, `FrameEventType` interfaces
- `src/lib/store/execution-store.ts` — `ExecutionStore` state, `frames[]`, `runExecution`
- `src/components/visualizer/LinkedListVisualizer.tsx` — Visualizer canvas container and React Flow provider
- `src/components/navbar/WorkspaceNavbar.tsx` — Navbar Run & Debug buttons

</canonical_refs>

<code_context>

## Existing Code Insights

### Reusable Assets

- `src/lib/store/execution-store.ts`: Already manages `frames[]`, `isRunning`, `executionResult`, and `activeTab`. Ready to be expanded with `currentStep`, `isPlaying`, `playbackSpeed`, `isPlayerOpen`, `autoFollowActiveNode`.
- `src/components/visualizer/LinkedListVisualizer.tsx`: Hosts `VisualizerFlowCanvas`, `ReactFlowProvider`, and `useReactFlow()`.
- `src/components/visualizer/LinkedListNode.tsx`: Custom React Flow node rendering value and pointer badges; ready for active node glow effect.

### Established Patterns

- Split-pane layout with react-resizable-panels and LeetCode dark styling.
- Global Monaco keyboard shortcut registration via `editor.addCommand()`.

### Integration Points

- `src/components/player/TimeTravelPlayer.tsx`: New component rendering the floating glassmorphism dock.
- `src/components/navbar/WorkspaceNavbar.tsx`: Wire the `Debug` button to `triggerDebug()`.
- `src/components/visualizer/LinkedListVisualizer.tsx`: Connect `currentStep` to drive `nodes` and `edges` for the active frame.

</code_context>

<specifics>
## Specific Ideas

- **Dock Aesthetics:** Clean pill dock with dark glassmorphism (`backdrop-blur-md bg-panel/90 border border-border/80 shadow-2xl`), subtle accent glow on the Play button.
- **Active Node Highlighting:** Ring / border glow matching the canonical color of the active pointer (`curr` = blue, `slow` = amber, `fast` = emerald, `prev` = purple).

</specifics>

<deferred>
## Deferred Ideas

- **Variables Panel Tab Synchronization:** Real-time variables panel displaying scalar variables alongside the frame history (Phase 6).
- **Mutated Edge 300ms Flash & Traversal Dash Animation:** Dynamic edge animations on pointer motion (Phase 6).
- **Implicit Lists Virtual Node Transitions:** `getNext` abstraction for Happy Number and Find Duplicate (Phase 5).

</deferred>

---

_Phase: 04-Time-Travel-Player_  
_Context gathered: 2026-10-19_
