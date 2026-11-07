# Phase 06: Polish, Variables Panel & Error UX - Context

**Gathered:** 2026-10-24  
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 6 brings AlgoTrace to complete, production-ready MVP visual quality and error resilience.
It delivers:

1. A live **Variables tab** in the left panel (`ProblemDescriptionPanel`) synchronizing with every step of the time-travel debugger (VARS-01).
2. Color-coded **Pointer Badge Tooltips** on canvas nodes showing target node values and inspectable memory state (VARS-02), with an expandable and resizable floating Inspector Card powered by `react-rnd`.
3. High-fidelity **Edge & Node Animations**: 300ms emerald flash on pointer mutations (VIZ-07), animated marching dashes flowing in pointer accent colors on pointer traversal (VIZ-08), and active node dual-ring breathing glow (VIZ-06).
4. **Friendly Runtime Error UX**: Plain-English error translation ("Null Pointer Dereference: You tried to read .next on line 7 where curr was null"), pinned canvas warning banner with "Jump to Crash Frame" button, and Monaco full-line red tint with gutter glyph (ERR-02, ERR-03, ERR-04).
5. **Stdout / Console.log Interception**: Sandbox overrides for `console.log`, `console.warn`, and `console.error` capturing arguments with safe ListNode serialization into a clean LeetCode-styled dark Stdout block in the Test Result tab, plus step-level stdout emitted on each Frame.
6. **Deterministic Operation-Count TLE**: AST loop and function instrumentation injecting `if (++__opCount > 10000000) throw new Error('Time Limit Exceeded');` in all while/for/do-while loops and function bodies, replacing hardware-dependent wall-clock timeout with reliable LeetCode-style TLE, accompanied by a subtle debug hint ("💡 Tip: Step through the time-travel visualizer above to see exactly where your logic broke") for TLE and Wrong Answer.
7. Verification of full frame snapshot storage (Record<string, NodeData>) for O(1) lookups and zero delta drift (FRAME-03).

</domain>

<decisions>
## Implementation Decisions

### 1. Left Panel Variables Tab & Sync UX (VARS-01)

- **D-01 (Tab Placement & Activation):** Add a dedicated "Variables" tab to `ProblemDescriptionPanel` alongside Description (Description, Variables, Editorial [v2], Submissions [v2]). The tab automatically activates when code execution starts (Run or Debug), while allowing seamless manual switching anytime.
- **D-02 (Categorized Variable Display):** Split variables into two clear visual sections:
  1. _Active Pointers_: Color-coded badge matching the canvas pointer badge (green for slow/curr/head, amber for fast, blue for prev), target node value (e.g. `val: 3`) or `null`, and target node ID.
  2. _Primitive Variables_: Non-pointer scalars (numbers, booleans, strings) with type pill, current value, and subtle highlight pulse on value change.
- **D-03 (Interactive Focus on Pointer Click):** Clicking any pointer row in the Variables tab pans/centers the React Flow canvas to that node and triggers a pulse glow around it.
- **D-04 (Clean Empty State):** When no execution has run or after execution reset, display a clean card with code icon, "No execution active", a "Run Code" button, and `Ctrl+Enter` shortcut hint.

### 2. Error Diagnosis & "Jump to Crash Frame" (ERR-02, ERR-03, ERR-04)

- **D-05 (Pinned Error Banner):** Display a prominent warning banner pinned to the top of the Visualizer Canvas with red accent border (`#ef4444`), warning icon, plain-English diagnosis, and a high-contrast "Jump to Crash Frame" button. Mirror this error card in the Test Result tab.
- **D-06 (Plain-English Error Translation):** Catch raw runtime exceptions in worker and translate to clear, student-friendly explanations (e.g. "Null Pointer Dereference: You tried to read .next on line 7, but curr was null") with an expandable toggle for the raw JS stack trace.
- **D-07 (Monaco Line Highlight):** Monaco editor decorates the offending error line with a full-line red background tint (`#ef444420`), red gutter glyph margin icon, red scrollbar overview ruler marker, and auto-scrolls the editor viewport to center the line.
- **D-08 (Jump to Crash Frame Navigation):** Clicking "Jump to Crash Frame" instantly sets the timeline scrubber to the error frame index (step N), pauses playback, highlights the scrubber pip in red, pans canvas to the active crash node, and syncs the Variables tab to the crash state.

### 3. Canvas Animations & Edge Flash (VIZ-06, VIZ-07, VIZ-08)

- **D-09 (Mutated Edge 300ms Flash & Pause Persistence - VIZ-07):** When an edge mutation occurs (`frame.mutatedEdge`), trigger a 300ms CSS pulse flash on step transition. If the scrubber is paused on that frame, retain a thicker emerald stroke (`#10B981`, 3.5px) so the user never misses the mutation during manual scrubbing.
- **D-10 (Marching Dash Stream on Traversal - VIZ-08):** When a pointer traverses an edge in the current step, animate the edge with marching SVG dashes (`strokeDasharray: '6 4'`, flowing toward target) styled in the moving pointer's accent color (green for slow/curr, amber for fast, blue for prev).
- **D-11 (Active Node Dual-Ring Breathing Glow - VIZ-06):** Active node renders with a 2px ring in the pointer's color, soft outer glow (`box-shadow: 0 0 16px ${color}55`), and subtle `scale(1.04)` transition, standing out on both dark and light themes.
- **D-12 (Hardware-Accelerated 60fps Scrubbing):** Use CSS `will-change: transform, stroke` for animations. While the timeline scrubber is actively dragging, pause temporary pulse timers to guarantee silky smooth 60fps scrubbing.

### 4. Pointer Badge Tooltips & Resizable Inspector (VARS-02)

- **D-13 (Structured Hover Tooltip):** Pointer badges on canvas nodes become interactive (remove `pointer-events-none`). Hovering displays a tooltip card with pointer name, node value (`val: 3`), next pointer (`next: Node(val: 4)` or `null`), and memory ID.
- **D-14 (Trigger Behavior):** 150ms debounce hover delay on desktop + tap-to-toggle on touch devices, anchored above the badge with an arrow pointer.
- **D-15 (Expandable & Resizable Inspector Card):** In the tooltip, include an "Expand" icon button that pops out a draggable and resizable Node & Pointer Inspector card on the canvas powered by `react-rnd`, featuring drag handles on corners/borders to resize directly on the canvas.
- **D-16 (Overlapping Pointers):** When multiple pointers share a node (e.g. slow and fast intersection), render badges side-by-side with individual tooltips and a unified intersection indicator.

### 5. Stdout / Console.log Interception & Test Result UI

- **D-17 (Worker Sandbox Interception):** Override `console.log`, `console.warn`, and `console.error` in the Web Worker sandbox before invoking user code, accumulating calls into a `stdout` array. Restore original methods in `finally` block.
- **D-18 (Safe Smart Serializer):** Serialize arguments cleanly: format `ListNode` as `ListNode { val: 2, next: -> 3 }` with circular reference protection, format arrays as `[1, 2, 3]`, primitives as strings, joined by spaces.
- **D-19 (Dual Mapping):** Attach the accumulated testcase `stdout` array to execution results for the Test Result tab, and emit step-level stdout on each `Frame` so the debugger can show what was logged at each step.
- **D-20 (Safety Cap):** Cap stdout at 100 lines (max 500 characters per line) with a warning note `[... stdout truncated: 100 lines limit reached]` to prevent worker-to-main thread serialization freezes.
- **D-21 (LeetCode-Style Stdout UI):** In the Test Result tab right below "Your Output", render a dark monospaced container (`bg-zinc-900/60`, border border-zinc-800, p-3, text-xs font-mono) titled "Stdout", with a "Copy" button. Only render when stdout is non-empty.

### 6. Deterministic Operation-Count TLE & Debug Hint

- **D-22 (AST Operation Counter Injection):** In `src/lib/instrumentation/babel-transformer.ts`, inject `let __opCount = 0;` at the top of the transformed sandbox code, and inject `if (++__opCount > 10000000) throw new Error('Time Limit Exceeded');` inside every loop (`WhileStatement`, `ForStatement`, `DoWhileStatement`, `ForInStatement`, `ForOfStatement`) and at the start of all function bodies (`FunctionDeclaration`, `FunctionExpression`, `ArrowFunctionExpression`).
- **D-23 (Single-Statement Loop Normalization):** Any single-statement loop body without braces (`while (cond) step();`) is automatically normalized into a `BlockStatement` wrapping the guard and statement.
- **D-24 (Safety Fallback Timer):** Maintain an extended 5000ms wall-clock safety timeout on the main thread strictly as a backup for uninstrumented edge cases (e.g., regex catastrophic backtracking).
- **D-25 (Deterministic TLE Catch & Full Frame History):** Catch `Time Limit Exceeded` in the worker, set status to `Time Limit Exceeded`, attach all frames recorded up to that point, and append a final TLE frame pointing to the loop line number.
- **D-26 (Distinct TLE vs Step Limit):** Differentiate "Time Limit Exceeded" (clock icon, 10M operations exceeded) from "Step Limit Exceeded" (camera icon, 1,000 frames visualization limit reached).
- **D-27 (Subtle Debug Hint):** In the Test Result component, when execution status is "Time Limit Exceeded" or "Wrong Answer", render a subtle italic text hint below the result: `💡 Tip: Step through the time-travel visualizer above to see exactly where your logic broke.` (strictly plain text, no button).

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing:**

### Architecture & Requirements

- `GEMINI.md` — Technical constraints (Web Worker execution, MAX_FRAMES = 1000, Babel + Proxy sandbox)
- `.planning/REQUIREMENTS.md` — VIZ-06, VIZ-07, VIZ-08, VARS-01, VARS-02, ERR-02, ERR-03, ERR-04, FRAME-03
- `.planning/ROADMAP.md` §Phase 6 — Polish, Variables Panel & Error UX goals and success criteria

### Workspace UI & Tabs

- `src/components/workspace/ProblemDescriptionPanel.tsx` — Left panel tabs (Description, Variables), props, and tab state
- `src/components/player/LocalVariablesPanel.tsx` — Existing variables renderer, pointer badges, and scalar formatting
- `src/components/workspace/WorkspaceLayout.tsx` — Split-pane panel orchestration and desktop/mobile panel states

### Visualizer & Canvas Graph

- `src/components/visualizer/LinkedListVisualizer.tsx` — React Flow canvas, node/edge registrations, and camera controls
- `src/components/visualizer/LinkedListNode.tsx` — Custom ListNode component, active highlight glow, pointer badges
- `src/components/visualizer/PointerBadge.tsx` — Pointer badge pill styling and color mapping
- `src/components/visualizer/CycleEdge.tsx` — Curved cycle arc and self-loop edge component
- `src/lib/graph/frame-layout.ts` — `computeFrameGraph`, `getActiveNodeId`, mutated edge and traversed edge styling

### Editor & Debugger State

- `src/components/editor/CodeEditor.tsx` — Monaco editor wrapper, deltaDecorations line highlighting, breakpoints
- `src/lib/store/useDebuggerStore.ts` — Zustand store for frames, currentStep, isPlaying, error state, and activeLine

### Execution & Sandbox Worker

- `src/lib/worker/executor.worker.ts` — Web worker sandbox, execution lifecycle, error catching, and postMessage return
- `src/lib/instrumentation/babel-transformer.ts` — Babel AST instrumentation for AST tracking, loop guards, and TypeScript stripping
- `src/components/visualizer/ExecutionResultCard.tsx` — Test Result tab, testcase pills, expected vs actual values, error display

</canonical_refs>

<code_context>

## Existing Code Insights

### Reusable Assets

- `src/components/player/LocalVariablesPanel.tsx`: High-performance memoized variables inspector already handling scalar vs pointer partitioning. Can be adapted/shared with the left panel Variables tab.
- `src/components/visualizer/FloatingCodePanel.tsx`: Already utilizes `react-rnd` for draggable and resizable floating window containers; can be directly leveraged for the Resizable Node & Pointer Inspector card.
- `src/lib/graph/frame-layout.ts`: Already contains `getActiveNodeId` and checks `frame.mutatedEdge`; ready to be enhanced with traversal dash animation and 300ms flash logic.
- `src/components/editor/CodeEditor.tsx`: Already has `updateLineHighlight` and `decorationsCollectionRef` for executing line highlights; ready to add error line red glyph and background styling.

### Established Patterns

- Full frame snapshots stored per frame in `Record<string, NodeData>` with zero delta drift (FRAME-03).
- Strict boolean validation guards in worker (`extractStrictBooleanPassed` in `executor.worker.ts`).
- Monaco breakpoints integration with timeline navigation (Quick Task 42).
- LeetCode dark/light theme color palette tokens (`bg-panel`, `border-border`, `text-easy`, `text-medium`, `#FFA116`, `#22c55e`, `#ef4444`).

### Integration Points

- `src/components/workspace/ProblemDescriptionPanel.tsx`: Add `'variables'` tab and render `VariablesPanel` view with auto-switch on run.
- `src/components/visualizer/LinkedListNode.tsx` & `PointerBadge.tsx`: Remove `pointer-events-none`, attach tooltip trigger, add Expand button to open resizable `react-rnd` card.
- `src/lib/graph/frame-layout.ts`: Compute traversed edges and mutated edge styling with SVG dash flow.
- `src/lib/worker/executor.worker.ts`: Override `console.log/warn/error` to accumulate `stdout`, handle `Time Limit Exceeded` deterministic error, and include `stdout` in return message.
- `src/lib/instrumentation/babel-transformer.ts`: Inject `__opCount` loop and function body guard.
- `src/components/visualizer/ExecutionResultCard.tsx`: Render Stdout section with Copy button, error banner with "Jump to Crash Frame", and subtle debug hint for TLE / Wrong Answer.

</code_context>

<specifics>
## Specific Ideas

- **Expandable & Resizable Inspector Card (D-15):** The user specifically requested both a tooltip on hover and the ability to expand into a full draggable and resizable card (via `react-rnd`) with drag handles on corners for deep inspection.
- **LeetCode-Style Stdout (D-21):** Monospaced `bg-zinc-900/60` dark block placed directly beneath "Your Output" with a clean "Copy" button, rendering only when user code logs output.
- **Deterministic 10M Op TLE (D-22):** Replaces hardware-dependent wall-clock timeout with AST-level deterministic counter `if (++__opCount > 10000000) throw new Error('Time Limit Exceeded');` in all loops and functions.
- **Subtle Debug Hint (D-27):** Discreet italic text (`text-sm text-zinc-500 italic`) gently reminding students: `💡 Tip: Step through the time-travel visualizer above to see exactly where your logic broke.` — strictly plain text without a button.

</specifics>

<deferred>
## Deferred Ideas

- **Editorial Walkthroughs (v2):** Problem editorial solution walk-throughs in the left panel Editorial tab.
- **Submission History & Global Leaderboards (v2):** User account submissions and memory/runtime distribution graphs.
- **AI Debugging Assistant (v2):** "Why is fast null here?" contextual chat.

</deferred>

---

_Phase: 06-polish-variables-panel-error-ux_  
_Context gathered: 2026-10-24_
