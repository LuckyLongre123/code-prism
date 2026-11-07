# Phase 04: Time-Travel Player - Research

**Date:** 2026-10-19  
**Status:** Complete  
**Phase:** 04-time-travel-player

---

## Executive Summary

Phase 4 implements the centerpiece of AlgoTrace: the interactive **Time-Travel Player and Timeline Scrubber**. While Phase 3 established safe, sandboxed execution returning immutable `Frame[]` snapshots, Phase 4 connects these snapshots directly to the React Flow visualizer canvas and provides user-driven time-travel controls (play, pause, step forward/backward, jump start/end, speed presets, slider scrubbing, and smart camera tracking).

Crucially, as established in the Phase 4 discussion decisions:

1. **Strict Debug Activation (`D-01`):** The floating time-travel player dock and scrubber ONLY activate when the user clicks **Debug** in the Navbar or triggers <kbd>Ctrl+Shift+Enter</kbd>. A standard **Run** click remains dedicated to batch validation and the Test Result tab.
2. **Direct O(1) Scrubbing (`D-10`):** Because every `Frame` records a full, immutable clone of the node graph (`Record<string, NodeData>`) and pointer map, scrubber movement executes in $O(1)$ time without delta reconstruction or scrubber lag.
3. **`requestAnimationFrame` Playback Engine (`D-07`):** Auto-advance is driven by a 60fps delta-time RAF loop with automatic tab-background pausing, speed scaling (`0.5x` to `4x`), and auto-pause at the final frame (`D-08`).
4. **Smart Viewport Tracking (`D-12`, `D-13`):** Canvas camera panning occurs only when the active node moves outside the visible viewport, and is temporarily suspended during manual user dragging.

---

## Technical Architecture & Deep Dives

### 1. React Flow Graph Derivation from `Frame` Snapshots

#### The Data Transformation Pipeline

In Phase 3, the Web Worker records `Frame` objects conforming to:

```ts
export interface Frame {
  step: number;
  line: number;
  event: FrameEventType; // 'init' | 'line' | 'mutation' | 'pointer' | 'return' | 'error'
  nodes: Record<string, NodeData>; // full snapshot of all nodes: { id, value, nextId }
  pointers: Record<string, string | null>; // e.g. { head: 'node_0', curr: 'node_1', slow: 'node_0', fast: 'node_2' }
  variables: Record<string, unknown>;
  message?: string;
  error?: TranslatedError;
}
```

To render the active step on React Flow, we map `Frame` into `Node[]` and `Edge[]`:

1. **Node Positions:** Nodes in a linked list are laid out horizontally spaced at `X_OFFSET = 150px`, centered at `y = 100px`. If nodes participate in a cycle, cycle nodes can be arranged with back-edges to the cycle entry node.
2. **Pointers Mapping:** For each node `nodeId`, we collect all pointer names `p` where `frame.pointers[p] === nodeId`.
3. **Active Node Glow:** The node matching the latest pointer movement or mutation event receives `isActive: true` and `activePointerColor: getPointerThemeColor(pointerName)`.
4. **Edges Construction:** For each node where `nextId !== null`, we create an edge `e-${id}-${nextId}`. If `nextId` refers to an earlier node index, we use the custom `CycleEdge` with distinct curve and color.

```
Zustand Store: useExecutionStore
   ├─ frames: Frame[]
   ├─ currentStep: number (0 to frames.length - 1)
   └─ isPlayerOpen: boolean
          │
          ▼
computeFrameGraph(frame, problem)
   ├─ Map frame.nodes -> CustomFlowNode[]
   │     ├─ data.val = node.value
   │     ├─ data.pointers = matching pointer names
   │     └─ data.isActive = isMostRecentNode
   └─ Map node.nextId -> Edge[]
          │
          ▼
ReactFlow Canvas (60fps render)
```

---

### 2. Time-Travel Scrubber & High-Frequency Scrubbing Performance

#### O(1) Scrubbing without Delta Reconstruction

Unlike debugger architectures that store initial states and delta mutations (which require replaying all intermediate deltas from step 0 on every backward scrub), AlgoTrace's `ExecutionTracker` stores complete immutable snapshots per frame:

```ts
const currentFrame = frames[currentStep];
const { nodes, edges } = useMemo(
  () => computeFrameGraph(currentFrame),
  [currentFrame],
);
```

- **Time Complexity:** $O(V + E)$ where $V \le 20$ nodes and $E \le 20$ edges $\implies < 0.2\text{ms}$ per scrub step.
- **Scrubbing Responsiveness:** Moving the range slider across 500 frames produces immediate, fluid visual feedback with zero frame lag.

#### Timeline Marker Calculations

The timeline track displays color-coded tick pips for key algorithmic milestones:

```ts
const eventTicks = useMemo(() => {
  if (frames.length <= 1) return [];
  return frames
    .map((f, idx) => {
      let color: string | null = null;
      if (f.event === "mutation")
        color = "#f59e0b"; // Amber
      else if (f.event === "return")
        color = "#3b82f6"; // Blue
      else if (f.event === "error") color = "#ef4444"; // Red
      if (!color) return null;

      const percent = (idx / (frames.length - 1)) * 100;
      return { step: idx, percent, color, event: f.event, message: f.message };
    })
    .filter(Boolean);
}, [frames]);
```

---

### 3. `requestAnimationFrame` Delta-Time Playback Engine

#### Why `requestAnimationFrame` over `setInterval`

`setInterval` suffers from:

1. Jitter when main thread renders React Flow updates.
2. Background tab queueing (when a user switches tabs, intervals queue up and fire all at once upon return, causing frame chaos).
3. Inaccurate timer resolution on Windows browsers (often rounded to 15.6ms ticks).

Using `requestAnimationFrame` with a delta-time accumulator provides smooth 60fps pacing:

```ts
useEffect(() => {
  if (!isPlaying || frames.length <= 1) return;

  const baseStepDuration = 500; // ms (at 1x)
  const stepInterval = baseStepDuration / playbackSpeed; // 0.5x -> 1000ms, 2x -> 250ms, 4x -> 125ms
  let lastTimestamp = performance.now();
  let accumulatedTime = 0;
  let rafId: number;

  const loop = (now: number) => {
    const delta = now - lastTimestamp;
    lastTimestamp = now;
    accumulatedTime += delta;

    if (accumulatedTime >= stepInterval) {
      accumulatedTime = 0;
      const nextStep = useExecutionStore.getState().currentStep + 1;
      if (nextStep >= frames.length) {
        useExecutionStore.getState().setIsPlaying(false);
        return;
      }
      useExecutionStore.getState().setCurrentStep(nextStep);
    }

    rafId = requestAnimationFrame(loop);
  };

  rafId = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(rafId);
}, [isPlaying, playbackSpeed, frames.length]);
```

---

### 4. Smart Viewport Tracking & Camera Centering

#### Bounds Calculation using `useReactFlow`

Instead of constantly panning on every step (which induces motion sickness when pointers move between adjacent nodes), Smart Viewport Tracking pans only when the active node approaches or exits the visible canvas bounds:

```ts
function checkAndPanToNode(
  nodeId: string,
  reactFlowInstance: ReactFlowInstance,
) {
  const node = reactFlowInstance.getNode(nodeId);
  if (!node) return;

  const { x, y, zoom } = reactFlowInstance.getViewport();
  const container = reactFlowInstance.screenToFlowPosition({ x: 0, y: 0 });
  const viewportWidth = window.innerWidth * 0.5; // pane width approx
  const viewportHeight = 400;

  const nodeX = node.position.x;
  const nodeY = node.position.y;

  // Viewport bounds in flow coordinates
  const minX = -x / zoom;
  const maxX = minX + viewportWidth / zoom;
  const minY = -y / zoom;
  const maxY = minY + viewportHeight / zoom;

  const PADDING = 80;
  if (
    nodeX < minX + PADDING ||
    nodeX > maxX - PADDING ||
    nodeY < minY + PADDING ||
    nodeY > maxY - PADDING
  ) {
    reactFlowInstance.setCenter(nodeX + 30, nodeY + 25, {
      duration: 350,
      zoom: Math.min(zoom, 1.1),
    });
  }
}
```

---

### 5. Dual-Mode Execution Routing (Run vs Debug)

| Action    | Trigger                                           | Execution Mode            | UI Behavior                                                                                                     |
| :-------- | :------------------------------------------------ | :------------------------ | :-------------------------------------------------------------------------------------------------------------- |
| **Run**   | Navbar Run Button / <kbd>Ctrl+Enter</kbd>         | Batch Testcase Validation | Switches to `Result` tab; shows execution metrics, stdout, testcase pills, error drawer; player remains hidden. |
| **Debug** | Navbar Debug Button / <kbd>Ctrl+Shift+Enter</kbd> | Visual Debugger Tracing   | Runs active testcase; switches to `visualizer` tab; slides up `TimeTravelPlayer` dock; sets `currentStep = 0`.  |

---

## Code Examples & Implementation Patterns

### Floating Dock Component Anatomy (`TimeTravelPlayer.tsx`)

```tsx
export function TimeTravelPlayer() {
  const {
    frames,
    currentStep,
    setCurrentStep,
    isPlaying,
    setIsPlaying,
    playbackSpeed,
    setPlaybackSpeed,
    isPlayerOpen,
    setIsPlayerOpen,
    autoFollow,
    toggleAutoFollow,
  } = useExecutionStore();

  if (!isPlayerOpen || frames.length === 0) return null;

  const currentFrame = frames[currentStep];

  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-2xl rounded-2xl border border-border/80 bg-panel/90 backdrop-blur-md px-4 py-3 shadow-2xl transition-all animate-in slide-in-from-bottom-4">
      {/* Top Row: Action Subtitle & Close Button */}
      <div className="flex items-center justify-between pb-2 text-xs">
        <span className="font-mono text-muted-fg truncate">
          {currentFrame?.message ||
            `Step ${currentStep} of ${frames.length - 1}`}
        </span>
        <button
          onClick={() => setIsPlayerOpen(false)}
          className="text-muted hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Middle Row: Scrubber Slider with Event Ticks */}
      <div className="relative py-1">
        <input
          type="range"
          min={0}
          max={Math.max(0, frames.length - 1)}
          value={currentStep}
          onChange={(e) => setCurrentStep(Number(e.target.value))}
          className="w-full accent-easy cursor-pointer"
        />
        {/* Event Ticks */}
      </div>

      {/* Bottom Row: Transport Buttons */}
      <div className="flex items-center justify-between pt-1 text-xs">
        {/* Jump Start / Step Back / Play-Pause / Step Forward / Jump End */}
        {/* Speed Selector */}
        {/* Auto-follow toggle */}
      </div>
    </div>
  );
}
```

---

## Threat Modeling (ASVS Level 1)

| Threat ID   | Threat Description                                                         | Severity | Mitigation Strategy                                                                                                       |
| :---------- | :------------------------------------------------------------------------- | :------- | :------------------------------------------------------------------------------------------------------------------------ |
| **T-04-01** | Rapid slider scrubbing causing memory leaks or React rendering thrashing   | Medium   | O(1) precomputed snapshots prevent state reconstruction; React 19 micro-task batching handles rapid slider state updates. |
| **T-04-02** | Background tab runaway RAF timing loop consuming battery/CPU               | Low      | Cancels RAF when `document.hidden` or pauses `isPlaying` on tab blur.                                                     |
| **T-04-03** | Keystroke capture stealing focus during code editing                       | High     | Hotkey listener checks `document.activeElement`; ignores keystrokes when focus is inside Monaco editor or text inputs.    |
| **T-04-04** | Out-of-bounds `currentStep` index causing uncaught array access exceptions | Low      | `setCurrentStep` clamps index to `[0, frames.length - 1]`.                                                                |

---

## Validation Architecture & Nyquist Strategy

### Test Suites to Establish

1. **Zustand Player State Store (`player-store.test.ts`):**
   - Step forward / backward within bounds `[0, frames.length - 1]`.
   - Jump to start (0) and jump to end (`frames.length - 1`).
   - Play / pause toggling and auto-pause when reaching final frame.
   - Speed selection (`0.5x`, `1x`, `2x`, `4x`).
   - Auto-follow toggle.
2. **Frame Graph Derivation (`frame-layout.test.ts`):**
   - Correct mapping from `Frame.nodes` to React Flow nodes with pointer badges.
   - Active node glow tagging based on latest event.
   - Edge construction including cyclic back-edges.
3. **Keyboard Shortcuts & Hotkey Isolation (`keyboard-shortcuts.test.ts`):**
   - Space toggles play/pause when focus is outside text inputs.
   - Arrow keys step forward/backward.
   - Keystrokes ignored when typing inside Monaco editor or input fields.
   - <kbd>Ctrl+Shift+Enter</kbd> dispatches Debug execution.
