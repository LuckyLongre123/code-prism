# Roadmap: CodePrism

**Milestone:** v1.0 — Interactive Linked List Visualizer & Debugger
**Mode:** Vertical MVP — each phase delivers an end-to-end user capability
**Granularity:** Standard (6 phases)
**Requirements:** 49 v1 requirements | 100% coverage

---

### [x] Phase 1: Problem Library & Project Foundation (Completed 2026-10-10)

**Goal:** User can browse and select from a list of pre-configured linked-list problems. The ProblemDef config system and problem registry are in place.
**Mode:** mvp
**Requirements:** PROB-01, PROB-02, PROB-03, CFG-01

**Success Criteria:**

1. [x] Problem selection page renders a grid of cards (title, difficulty badge, category tag)
2. [x] User can filter by category and see only matching problems
3. [x] Clicking a problem navigates to the workspace route with the problem ID in the URL
4. [x] Three ProblemDef configs exist (Cycle, Middle, Reorder) as working stubs with template strings
5. [x] New problem can be added by creating one config file with no engine changes required

---

### [x] Phase 2: Workspace Shell & Static Visualizer (Completed 2026-10-13)

**Goal:** User sees the full split-pane workspace with Monaco editor loaded and can view a static (non-interactive) linked list visualization for the selected problem's initial state.
**Mode:** mvp
**Plans:** 3 plans (02-01, 02-02, 02-03)
**Requirements:** WORK-01, WORK-02, WORK-03, WORK-04, EDIT-01, EDIT-02, EDIT-04, EDIT-05, VIZ-01, VIZ-02, VIZ-05, VIZ-09

**Success Criteria:**

1. [x] Workspace renders a resizable split pane — left = tabs (Description, Editorial, Submissions) + Monaco editor; right = React Flow canvas
2. [x] Monaco loads the problem-specific code template on page load
3. [x] ListNode type definitions are available as Monaco extras (autocomplete for .val, .next)
4. [x] Reset button restores the original template
5. [x] Format button auto-formats code in the editor
6. [x] React Flow canvas renders a static horizontal row of LinkedList nodes from the initial test case
7. [x] Pointer badges (e.g., "head") appear above the correct node
8. [x] Canvas supports free pan and zoom

---

### Phase 3: Sandbox Execution Engine

**Goal:** User clicks Run and the platform safely executes their code inside a Web Worker, returning an array of frames. The raw frame output is visible in the console (no UI player yet).
**Mode:** mvp
**Plans:** 3 plans (03-01 [x], 03-02 [x], 03-03 [x])
**Requirements:** EXEC-01, EXEC-02, EXEC-03, EXEC-04, EXEC-05, EXEC-06, FRAME-01, FRAME-02, ERR-01

**Success Criteria:**

1. [x] Clicking Run sends user code + problem boilerplate to a Web Worker via postMessage
2. [x] Worker wraps ListNode instances in a JS Proxy; any .next assignment generates a mutation frame
3. [x] Worker instruments user code via Babel AST: variable assignments emit pointer frames; each statement emits a line frame
4. [x] Executing a correct solution for LinkedList Cycle returns a frames array with at least one frame per step
5. [x] If user code loops infinitely, execution stops at frame 1000 and returns a StepLimitExceeded error frame
6. [x] If user code runs longer than 2000ms, the worker is terminated and an error is returned
7. [x] Runtime errors (e.g., reading .next on null) are caught by the worker and returned as an error frame with message and line number
8. [x] Frame schema matches the TypeScript Frame interface: step, line, event, nodes, pointers, variables, message?, error?

---

### Phase 4: Time-Travel Player

**Goal:** User can play, pause, step, and scrub through the execution frame history using a slider and control buttons. React Flow updates live as the user scrubs.
**Mode:** mvp
**Plans:** 3 plans

- Plan 04-01: Zustand player store slice & Frame-to-ReactFlow graph derivation engine (Wave 1)
- Plan 04-02: Floating TimeTravelPlayer dock, TimelineScrubber, & 60fps RAF playback engine (Wave 2)
- Plan 04-03: Debug button dual-mode trigger, context-aware hotkeys, & smart canvas camera tracking (Wave 3)
  **Requirements:** PLAY-01, PLAY-02, PLAY-03, PLAY-04, PLAY-05, PLAY-06, PLAY-07, EDIT-03, EDIT-06

**Success Criteria:**

1. [x] After running code, a slider appears at the bottom of the visualizer spanning all frames
2. [x] Dragging the slider updates the React Flow canvas in real time (no lag on 500 frames)
3. [x] Play button auto-advances frames at 1x speed with a visible animation
4. [x] Pause button stops auto-advance
5. [x] Step Forward / Step Backward buttons move exactly one frame
6. [x] Jump to Start / Jump to End buttons jump to frame 0 and last frame respectively
7. [x] Speed selector (0.5x, 1x, 2x, 4x) changes playback rate
8. [x] Canvas auto-scrolls to keep the highlighted node in view when stepping or playing
9. [x] Ctrl+Enter triggers Run; Space toggles play/pause; Left/Right arrow keys step frames

---

### Phase 5: Full Problem Library & Implicit Lists

**Goal:** All 7 planned problems are fully configured with correct boilerplate, test cases, and their appropriate visualizer type. Implicit linked list problems (Happy Number, Find Duplicate) use the getNext abstraction and render correctly.
**Mode:** mvp
**Requirements:** PROB-04, EXEC-07, VIZ-03, VIZ-04, CFG-02, CFG-03

**Success Criteria:**

1. All 7 problems are registered and selectable: LinkedList Cycle, Cycle II, Middle, Palindrome, Reorder List, Happy Number, Find the Duplicate Number
2. Happy Number and Find Duplicate receive a getNext function (not a head node); each getNext call records a virtual node transition frame
3. Implicit list problems render nodes and virtual edges on the React Flow canvas just like explicit lists
4. Cycle and Cycle II problems correctly detect cycles per frame and render cycle nodes in a circle below the linear segment with a curved back-edge
5. A self-referential node (node.next === node) renders a loop edge above the node
6. Adding an 8th problem requires only creating one config file + adding it to the registry — verified by adding a stub

---

### Phase 6: Polish, Variables Panel & Error UX

**Goal:** The platform is production-ready for MVP: error experience is friendly, the Variables panel shows live variable state, edges animate on mutation/traversal, and active nodes are highlighted.
**Mode:** mvp
**Requirements:** VIZ-06, VIZ-07, VIZ-08, VARS-01, VARS-02, ERR-02, ERR-03, ERR-04, FRAME-03

**Success Criteria:**

1. The Variables tab in the left panel shows all tracked variable names and values for the current frame, updating live as user scrubs
2. Hovering a pointer badge on a node shows a tooltip with the variable name and current value
3. The active node (most recently referenced by a pointer) renders with a glow or highlighted border
4. An edge whose target changed in this frame flashes a distinct color for 300ms
5. An edge traversed by a pointer movement in this frame displays an animated dash
6. On execution error: Monaco highlights the offending line; a red banner shows the friendly message; a "Jump to crash frame" button is visible and works
7. Full frame snapshot storage is active: each frame stores a complete nodes map (Record<string, NodeData>) for O(1) lookups without delta reconstruction, ensuring reliable time-travel scrubbing
8. The completed app passes a manual walkthrough: write a correct Cycle solution → run → see frames → scrub to see slow/fast pointers → deliberately crash → see friendly error → jump to crash frame

---

## Requirement Coverage

| Phase     | Requirements                                                                                           | Count  |
| --------- | ------------------------------------------------------------------------------------------------------ | ------ |
| Phase 1   | PROB-01, PROB-02, PROB-03, CFG-01                                                                      | 4      |
| Phase 2   | WORK-01, WORK-02, WORK-03, WORK-04, EDIT-01, EDIT-02, EDIT-04, EDIT-05, VIZ-01, VIZ-02, VIZ-05, VIZ-09 | 12     |
| Phase 3   | EXEC-01, EXEC-02, EXEC-03, EXEC-04, EXEC-05, EXEC-06, FRAME-01, FRAME-02, ERR-01                       | 9      |
| Phase 4   | PLAY-01, PLAY-02, PLAY-03, PLAY-04, PLAY-05, PLAY-06, PLAY-07, EDIT-03, EDIT-06                        | 9      |
| Phase 5   | PROB-04, EXEC-07, VIZ-03, VIZ-04, CFG-02, CFG-03                                                       | 6      |
| Phase 6   | VIZ-06, VIZ-07, VIZ-08, VARS-01, VARS-02, ERR-02, ERR-03, ERR-04, FRAME-03                             | 9      |
| **Total** |                                                                                                        | **49** |

> Note: EDIT-03 and EDIT-06 are included in Phase 4 (Run is wired when player exists). Two requirements (EDIT-03, EDIT-06) moved from Phase 2 to Phase 4 to respect the MVP vertical slice dependency on the player existing first.

---

_Roadmap created: 2026-10-09_
_Next step: /gsd-discuss-phase 1_

---

## Backlog

### Phase 999.1: V2 Vision: Global IDE & Auto-Detect Visualizer (BACKLOG)

**Goal:** Implement a full VS Code-like multi-file workspace. The visualizer must automatically detect data structures and algorithm patterns dynamically to debug any generic DSA code safely, while strictly sandboxing against risky/spam code.
**Requirements:** TBD
**Plans:** 0 plans

Plans:

- [ ] TBD (promote with /gsd-review-backlog when ready)
