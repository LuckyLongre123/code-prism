# CodePrism

## What This Is

CodePrism is a web-based, interactive Data Structures & Algorithms visualization and time-travel debugging platform focused exclusively on Linked List problems. Users write only the solution function body in a Monaco editor; the platform safely executes the code in a Web Worker, intercepts every pointer movement and node mutation via JS Proxies and Babel AST instrumentation, and produces a frame-by-frame visual history rendered with React Flow which users step through with a time-travel slider.

## Core Value

**A student can write any linked-list algorithm and immediately see exactly what their pointers are doing, step by step, without adding a single console.log.**

## Requirements

### Validated

- [x] **Problem Selection**: Grid/list of supported problems with difficulty tag, category tag, and keyword filter (Validated in Phase 1: Problem Library & Project Foundation)
- [x] **Categories**: Pointer Tracking, Mutation/Reordering, Implicit Linked Lists (Validated in Phase 1: Problem Library & Project Foundation)
- [x] **Problem Configuration System**: ProblemDef interface (id, title, difficulty, description, examples, constraints, template, visualizer type, buildInput, validate, testCases) with registry (Validated in Phase 1: Problem Library & Project Foundation)
- [x] **Modular Extensibility**: Each problem is a standalone config file; adding a new problem requires no engine changes (Validated in Phase 1: Problem Library & Project Foundation)
- [x] **Workspace Shell**: 3-panel split-pane layout with react-resizable-panels, customizable drag handles, tabs (Description, Editorial, Submissions), and LeetCode dark/light theme (Validated in Phase 2: Workspace Shell & Static Visualizer)
- [x] **Monaco Code Editor**: Problem-specific template loading, JS/TS language switcher, ListNode ambient type declarations, Reset confirmation, and native Document Formatting (Validated in Phase 2: Workspace Shell & Static Visualizer)
- [x] **Static Visualizer Canvas**: React Flow graph with 120px node spacing, custom ListNode component, floating color-coded pointer badges, cycle back-edge detection, test case pills, and natural implicit graph traversal with 100-node safety cutoff (Validated in Phase 2: Workspace Shell & Static Visualizer)

### Active

#### Problem Selection

- [ ] At least 7 problems at launch: Cycle, Cycle II, Middle, Palindrome, Reorder, Happy Number, Find Duplicate
- [ ] Solved status tracking integrated with execution runner and test results (unverified/active)

#### Workspace UI & Controls

- [ ] Keyboard shortcuts: Space to play/pause, Left/Right arrows to step frames while focused on canvas
- [ ] Test Result tab active execution reporting (Phase 3 & 4)

#### Code Editor

- [ ] Run button / Ctrl+Enter execution dispatch to Web Worker (Phase 3)

#### Sandbox Execution Engine

- [ ] User code executed inside a Web Worker (never on main thread)
- [ ] TypeScript transpilation: @babel/standalone with typescript preset strips TS annotations before passing code to Worker's Function constructor
- [ ] Dynamic wrapper invocation: worker explicitly calls the user function via `const solve = ...; return solve(...inputs);`
- [ ] Main Thread timeout: Main thread manages setTimeout (2000ms), terminates worker on expiry, clears loading state, and dispatches 'Timeout Error' to UI
- [ ] ListNode class wrapped in JS Proxy to intercept .next mutations
- [ ] Babel AST instrumentation injects __trace.setVar on variable assignments and __trace.line(n) per statement
- [ ] Discriminated union ProblemInput (type: 'explicit' | 'implicit') unifies explicit lists and getNext implicit graphs
- [ ] Hard step limit: MAX_FRAMES = 1000
- [ ] Hard time limit: MAX_EXECUTION_TIME = 2000ms (main thread terminates worker)
- [ ] Worker returns { frames, output, error } via postMessage

#### Frame Schema

- [ ] Standardized Frame schema with nodes as Record<string, NodeData> for O(1) lookups
- [ ] Full snapshots per frame for v1 (no delta reconstruction) ensuring 100% reliable scrubber state
- [ ] Frame captures: step, line, event type, full nodes snapshot, pointers map, variables map, optional message and error
- [ ] Event types: init, line, mutation, pointer, return, error

#### Time-Travel Player (Zustand)

- [ ] Zustand store holds frames[], currentStep, isPlaying, speed, error
- [ ] Slider bound to currentStep with drag-to-scrub
- [ ] Play, Pause, Step Forward, Step Backward, Jump to Start, Jump to End controls
- [ ] Speed control: 0.5x, 1x, 2x, 4x
- [ ] Auto-scroll React Flow canvas to the active node

#### Visualization Engine (React Flow)

- [ ] Custom ListNode node: rounded rectangle, value centered, pointer badges above
- [ ] Cycle-aware layout: linear nodes in a row; cycle nodes in a circle below the linear segment
- [ ] Curved back-edge for cyclic links; self-loop edge for self-referential nodes
- [ ] Pointer badges color-coded per name (slow, fast, prev, curr, etc.)
- [ ] Active node: glow or border highlight
- [ ] Changed edge: flash color for 300ms on mutation
- [ ] Animated edge when pointer moves across it
- [ ] Pan/zoom on the canvas

#### Variables Panel

- [ ] Side panel shows all tracked local variables and pointers per frame
- [ ] Tooltip on pointer badge showing current value

#### Error Handling

- [ ] Worker catches runtime errors and maps to frame + line number
- [ ] Monaco highlights the error line
- [ ] Friendly error banner (e.g. "You tried to read .next of null at line 7.")
- [ ] "Jump to crash frame" button

#### Problem Configuration System

- [ ] ProblemDef interface: id, title, difficulty, description, examples, constraints, template, visualizer type, buildInput, validate, testCases
- [ ] visualizer types: linked-list, implicit-array, mutation
- [ ] Each problem is a standalone config file; adding a new problem requires no changes to the engine

### Out of Scope

- Multi-language support (Python, Java, C++) — JavaScript/TypeScript only for v1
- User accounts / persistence — no auth, no DB for v1
- Shareable URLs / GIF/MP4 export — post-MVP, deferred to v2
- AI debugging assistant — post-MVP
- Server-side sandboxing (QuickJS/WASM, isolated-vm) — Web Worker used with documented limitations, full sandboxing is v2
- Other data structures (Trees, Graphs, Stacks, Queues) — Linked Lists only for v1
- Classroom / broadcast mode — post-MVP
- Community-submitted problems — post-MVP

## Context

- Existing scaffold: Next.js (App Router) + TypeScript + Tailwind CSS is initialized at d:/DEV/mode-trace. No application code exists yet.
- Target users: CS students, interview candidates, instructors, and self-teaching developers struggling with pointer mechanics.
- Instrumentation: Hybrid Babel + Proxy is mandatory. Proxy intercepts .next mutations; Babel AST injects variable tracking. Together they give complete coverage.
- Implicit lists: getNext abstraction unifies Happy Number, Find Duplicate, Circular Array Loop with the same rendering pipeline as explicit lists.
- Cycle rendering: Cycle nodes placed in a circle below the linear segment; back-edge drawn as a curved SVG path; layout pre-computed per frame.
- Full snapshots: Store full snapshot per frame for v1 (no delta reconstruction) to ensure reliable scrubbing and avoid state desync.
- Security note: Web Workers are not a true security boundary. For public deployment, use sandbox iframe or server-side QuickJS. Documented in-app; v2 concern.
- Performance target: 60 FPS playback for up to 500 frames; worker completes in under 2 seconds.

## Constraints

- Tech Stack: Next.js App Router, TypeScript, Tailwind CSS, @monaco-editor/react, reactflow, zustand, Web Workers, @babel/standalone — strictly these, no substitutions
- Step Limit: MAX_FRAMES = 1000, enforced inside the worker
- Time Limit: MAX_EXECUTION_TIME = 2000ms, main thread terminates worker via setTimeout
- Bundle Size: @babel/standalone and Monaco must be dynamically imported to keep initial bundle small
- No eval on main thread: All user code execution must happen inside the Web Worker

## Key Decisions

| Decision                               | Rationale                                                                                         | Outcome   |
| -------------------------------------- | ------------------------------------------------------------------------------------------------- | --------- |
| React Flow as visualization engine     | Provides nodes, edges, custom components, pan/zoom, handles cycles — better fit than D3 or Canvas | Validated |
| Zustand for time-travel state          | Minimal boilerplate, excellent for high-frequency frame updates, avoids Context re-render issues  | Pending   |
| Web Worker for execution               | Prevents UI freeze during user code execution                                                     | Pending   |
| Hybrid Babel + Proxy instrumentation   | Proxy catches .next mutations; Babel catches local variable reassignments — complete tracking     | Pending   |
| getNext abstraction for implicit lists | Unifies all problem types under one rendering pipeline; users write natural code                  | Pending   |
| Full snapshots per frame for v1        | Storing full snapshots eliminates synchronization bugs in time-travel scrubbers                   | Validated |
| @babel/standalone + dynamic import     | Avoids adding Babel to server bundle; loaded lazily only when user clicks Run                     | Pending   |
| Vertical MVP phasing                   | Deliver working end-to-end slices before polishing                                                | Validated |

## Evolution

This document evolves at phase transitions and milestone boundaries.

After each phase transition (via /gsd-transition):

1. Requirements invalidated? Move to Out of Scope with reason
2. Requirements validated? Move to Validated with phase reference
3. New requirements emerged? Add to Active
4. Decisions to log? Add to Key Decisions
5. "What This Is" still accurate? Update if drifted

After each milestone (via /gsd-complete-milestone):

1. Full review of all sections
2. Core Value check
3. Audit Out of Scope
4. Update Context with current state

---

_Last updated: 2026-10-13 after Phase 2 completion_
