# Requirements: CodePrism

**Defined:** 2026-10-09
**Core Value:** A student can write any linked-list algorithm and immediately see exactly what their pointers are doing, step by step, without adding a single console.log.

## v1 Requirements

### Problem Selection (PROB)

- [x] **PROB-01**: User can view a grid/list of available problems with title, difficulty, and category
- [x] **PROB-02**: User can filter problems by category (Pointer Tracking, Mutation/Reordering, Implicit Linked Lists)
- [x] **PROB-03**: User can select a problem and be taken to the workspace
- [ ] **PROB-04**: At least 7 problems are available at launch: LinkedList Cycle, Start of Cycle (Cycle II), Middle of LinkedList, Palindrome LinkedList, Reorder List, Happy Number, Find the Duplicate Number

### Workspace Layout (WORK)

- [x] **WORK-01**: User sees a split-pane workspace: left = problem description + code editor; right = visualization canvas
- [x] **WORK-02**: User can resize the left and right panes by dragging the divider
- [x] **WORK-03**: Left panel has tabs: Description, Solution, Test Cases, Variables
- [x] **WORK-04**: Workspace defaults to dark mode

### Code Editor (EDIT)

- [x] **EDIT-01**: User sees a Monaco editor pre-loaded with a problem-specific function template
- [x] **EDIT-02**: Monaco provides JavaScript/TypeScript syntax highlighting, autocomplete, and inline type hints for ListNode
- [ ] **EDIT-03**: User can click "Run" or press Ctrl+Enter to execute their code
- [x] **EDIT-04**: User can click "Reset" to restore the default template
- [x] **EDIT-05**: User can click "Format" to auto-format their code
- [ ] **EDIT-06**: User can press Space to play/pause and Left/Right arrows to step through frames while focused on the visualizer

### Sandbox Execution Engine (EXEC)

- [ ] **EXEC-01**: User code is executed inside a Web Worker, never on the main thread
- [ ] **EXEC-02**: The ListNode class passed to user code is wrapped in a JS Proxy that intercepts .next property sets
- [ ] **EXEC-03**: User code is instrumented by Babel AST before execution: variable assignments become __trace.setVar calls; each statement begins with __trace.line(n)
- [ ] **EXEC-04**: Execution stops and returns an error frame if more than MAX_FRAMES = 1000 frames are recorded
- [ ] **EXEC-05**: Main thread terminates the worker via setTimeout after MAX_EXECUTION_TIME = 2000ms
- [ ] **EXEC-06**: Worker sends back { frames, output, error } via postMessage upon completion or failure
- [ ] **EXEC-07**: Implicit linked list problems receive a getNext function instead of a head node; getNext calls are recorded as virtual transitions

### Frame Schema (FRAME)

- [ ] **FRAME-01**: Each frame contains: step number, source line number, event type, nodes snapshot (id, value, nextId per node), pointers map (name to nodeId), variables map, optional message string, optional error object
- [ ] **FRAME-02**: Event types are: init, line, mutation, pointer, return, error
- [ ] **FRAME-03**: Store a full nodes snapshot per frame for v1 (no delta reconstruction) to ensure 100% deterministic time-travel scrub rendering and eliminate state synchronization bugs

### Time-Travel Player (PLAY)

- [ ] **PLAY-01**: User sees a scrubber slider at the bottom of the visualizer bound to the current frame index
- [ ] **PLAY-02**: User can drag the slider to jump to any frame instantly
- [ ] **PLAY-03**: User can click Play/Pause to auto-advance frames at the selected speed
- [ ] **PLAY-04**: User can click Step Forward and Step Backward to move one frame at a time
- [ ] **PLAY-05**: User can click Jump to Start and Jump to End buttons
- [ ] **PLAY-06**: User can select playback speed: 0.5x, 1x, 2x, 4x
- [ ] **PLAY-07**: The React Flow canvas auto-scrolls to keep the active (highlighted) node visible

### Visualization Engine (VIZ)

- [x] **VIZ-01**: Each linked list node is rendered as a custom React Flow node: rounded rectangle, numeric value centered, pointer badges floating above
- [x] **VIZ-02**: Linear (non-cyclic) nodes are laid out in a horizontal row, spaced 120px apart
- [ ] **VIZ-03**: Cyclic graphs are detected per frame; cycle nodes are arranged in a circle below the linear segment; a curved back-edge connects the last cycle node to the cycle entry
- [ ] **VIZ-04**: Self-loop nodes (node.next === node) use a custom looping edge rendered above the node
- [x] **VIZ-05**: Pointer badges (e.g., slow, fast, prev, curr) are color-coded by pointer name and displayed above the node they reference
- [ ] **VIZ-06**: The active/current node (last pointer moved) is highlighted with a glow or thicker border
- [ ] **VIZ-07**: An edge that was just mutated flashes a different color for 300ms
- [ ] **VIZ-08**: An edge traversed by a pointer during this step is animated
- [x] **VIZ-09**: User can pan and zoom the React Flow canvas freely

### Variables Panel (VARS)

- [ ] **VARS-01**: The Variables tab in the left panel shows all tracked local variables and their current values for the active frame
- [ ] **VARS-02**: Pointer badges on nodes show a tooltip with the variable name and its current node value on hover

### Error Handling (ERR)

- [ ] **ERR-01**: Runtime errors thrown inside the worker are caught and returned as an error frame with message and line number
- [ ] **ERR-02**: Monaco editor highlights the line that caused the error
- [ ] **ERR-03**: A red error banner is displayed with a human-friendly message (e.g., "You tried to read .next of null at line 7.")
- [ ] **ERR-04**: User can click "Jump to crash frame" to navigate directly to the frame where the error occurred

### Problem Configuration System (CFG)

- [x] **CFG-01**: Each problem is defined by a standalone ProblemDef config file: id, title, difficulty, description, examples, constraints, template string, visualizer type, buildInput function, validate function, testCases array
- [ ] **CFG-02**: visualizer types supported: linked-list (explicit head pointer), implicit-array (getNext abstraction), mutation (tracks .next reassignments)
- [ ] **CFG-03**: Adding a new problem requires only creating a new config file and registering it in the problem registry — no changes to the engine or visualizer

## v2 Requirements

### Sharing & Export

- **SHARE-01**: User can generate a shareable URL encoding current code, test case, and step index
- **SHARE-02**: User can export the visualization as a GIF or MP4

### Security

- **SEC-01**: Execution sandboxed in an iframe with sandbox="allow-scripts" (without allow-same-origin) or a server-side QuickJS/WASM environment

### AI Assistance

- **AI-01**: User can ask "Why is fast null here?" and receive a contextual explanation from an AI assistant

### Multi-Language

- **LANG-01**: User can write solutions in Python (transpiled to JS for execution)

### Extended Problem Library

- **EXT-01**: Support for Tree, Graph, Stack, and Queue problems via new visualizer types

## Out of Scope

| Feature                          | Reason                                                       |
| -------------------------------- | ------------------------------------------------------------ |
| User accounts and saved progress | No auth/DB for v1; share via URL covers the most common need |
| Multi-language support           | Transpilation complexity too high; JS-only for v1            |
| AI debugging assistant           | Post-MVP; requires LLM integration                           |
| Server-side sandboxing           | Web Worker sufficient with documented limits; v2 concern     |
| Other data structures            | Linked Lists only for v1 scope                               |
| Classroom/broadcast mode         | Post-MVP feature                                             |
| Community-submitted problems     | Requires moderation system; post-MVP                         |
| GIF/MP4 export                   | Post-MVP                                                     |

## Traceability

| Requirement | Phase   | Status   |
| ----------- | ------- | -------- |
| PROB-01     | Phase 1 | Complete |
| PROB-02     | Phase 1 | Complete |
| PROB-03     | Phase 1 | Complete |
| PROB-04     | Phase 5 | Pending  |
| WORK-01     | Phase 2 | Complete |
| WORK-02     | Phase 2 | Complete |
| WORK-03     | Phase 2 | Complete |
| WORK-04     | Phase 2 | Complete |
| EDIT-01     | Phase 2 | Complete |
| EDIT-02     | Phase 2 | Complete |
| EDIT-03     | Phase 2 | Pending  |
| EDIT-04     | Phase 2 | Complete |
| EDIT-05     | Phase 2 | Complete |
| EDIT-06     | Phase 4 | Pending  |
| EXEC-01     | Phase 3 | Pending  |
| EXEC-02     | Phase 3 | Pending  |
| EXEC-03     | Phase 3 | Pending  |
| EXEC-04     | Phase 3 | Pending  |
| EXEC-05     | Phase 3 | Pending  |
| EXEC-06     | Phase 3 | Pending  |
| EXEC-07     | Phase 5 | Pending  |
| FRAME-01    | Phase 3 | Pending  |
| FRAME-02    | Phase 3 | Pending  |
| FRAME-03    | Phase 6 | Pending  |
| PLAY-01     | Phase 4 | Pending  |
| PLAY-02     | Phase 4 | Pending  |
| PLAY-03     | Phase 4 | Pending  |
| PLAY-04     | Phase 4 | Pending  |
| PLAY-05     | Phase 4 | Pending  |
| PLAY-06     | Phase 4 | Pending  |
| PLAY-07     | Phase 4 | Pending  |
| VIZ-01      | Phase 2 | Complete |
| VIZ-02      | Phase 2 | Complete |
| VIZ-03      | Phase 5 | Pending  |
| VIZ-04      | Phase 5 | Pending  |
| VIZ-05      | Phase 2 | Complete |
| VIZ-06      | Phase 6 | Pending  |
| VIZ-07      | Phase 6 | Pending  |
| VIZ-08      | Phase 6 | Pending  |
| VIZ-09      | Phase 2 | Complete |
| VARS-01     | Phase 6 | Pending  |
| VARS-02     | Phase 6 | Pending  |
| ERR-01      | Phase 3 | Pending  |
| ERR-02      | Phase 6 | Pending  |
| ERR-03      | Phase 6 | Pending  |
| ERR-04      | Phase 6 | Pending  |
| CFG-01      | Phase 1 | Complete |
| CFG-02      | Phase 5 | Pending  |
| CFG-03      | Phase 5 | Pending  |

**Coverage:**

- v1 requirements: 49 total
- Mapped to phases: 49
- Unmapped: 0

---

_Requirements defined: 2026-10-09_
_Last updated: 2026-10-09 after initial definition_
