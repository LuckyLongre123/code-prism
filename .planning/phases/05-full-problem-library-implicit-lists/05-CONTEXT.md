# Phase 05: Full Problem Library & Implicit Lists - Context

**Gathered:** 2026-10-21  
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 5 expands AlgoTrace to the full planned problem library of 7 LeetCode problems (plus Reverse Linked List as an official 8th extensibility proof), delivers first-class support for implicit linked list algorithms (Happy Number #202 and Find the Duplicate Number #287) via virtual node transitions and `getNext` abstractions, and implements true 2D circular cycle layout with upward self-loop edges and dynamic camera framing.

All problems include complete TypeScript, JavaScript, and C++ starter templates, 4 curated test cases, strictly typed `validateInput` custom testcase constraint guards with inline error banners, and an IDE-level debugger variable display.

</domain>

<decisions>
## Implementation Decisions

### 1. Implicit Lists & `getNext` Execution Contract

- **D-01 (Dual Signature Support & Array Proxy for Implicit Hops):** The worker runner passes `(input, getNext)` so user solutions can either invoke `getNext(x)` directly, or use standard single-argument LeetCode code (`n` or `nums`). The worker runner wraps array parameters (like `nums`) in a custom runtime Proxy that automatically intercepts index reads (`nums[i]`) and emits virtual edge transitions, ensuring standard LeetCode array solutions are tracked without forcing explicit `getNext` calls.
- **D-02 (Find Duplicate Index-to-Value Graph Model):** In Find the Duplicate Number (#287), graph nodes represent array indices `0..n` with value `nums[i]`, and directed edges connect index `i` to target index `nums[i]`, making Floyd's cycle detection visually and structurally identical to linked list cycle detection.
- **D-03 (Full Initial Graph Pre-population):** Before execution, the canvas renders the initial structure: Happy Number pre-traces the sequence from initial `n` to 1 or cycle closure; Find Duplicate pre-renders all array indices `0..n` with directed edges `i -> nums[i]`.
- **D-04 (Problem-Aware Pointer Binding):** In Happy Number, pointer badges bind by sequence value; in Find Duplicate, pointer badges bind by array index (`node_${val}`). Supported pointer names include `slow`, `fast`, `tortoise`, `hare`, `curr`, `p1`, `p2`, `n` with canonical theme colors.
- **D-05 (Cycle-Closure Cutoff & Canvas Node Safety Truncation):** The visual graph stops adding new nodes once a cycle closes. Enforce a strict upper bound of `MAX_VISUALIZED_NODES = 20` on the canvas renderer with an explicit visual truncation warning banner if an implicit problem array exceeds this size, protecting browser memory and layout integrity. Worker execution permits up to `MAX_FRAMES = 1000` steps before returning a user-friendly `StepLimitExceeded` error frame.
- **D-06 (Standard LeetCode Test Case Presentation):** Test cases for Find Duplicate display the parameter labeled `nums` with array chips (e.g. `[1,3,4,2,2]`) and expected number (e.g. `2`).
- **D-07 (Value Check + Array Immutability Validator):** `validate` confirms that returned number equals expected duplicate AND verifies that the original `nums` array was not mutated in-place, enforcing LeetCode's read-only array constraint.
- **D-08 (Unified visualizerType 'implicit-array'):** Both Happy Number and Find Duplicate (and future Circular Array Loop) use `visualizerType: 'implicit-array'`, adhering to the CFG-02 requirement union.

### 2. Cycle Layout Geometry

- **D-09 (True Circle Arrangement with Collision Offset - VIZ-03):** Linear lead-in nodes remain horizontal along `y = 80`. Once the cycle entry node is reached, cyclic nodes are geometrically arranged in a circle below the linear chain with radius `R`, connecting back to the entry node with a curved cycle edge. The 2D circular cycle layout algorithm calculates dynamic horizontal offsets based on the length of the linear lead-in chain so that the leftmost edge of the circular ring never collides or overlaps with the rightmost linear nodes.
- **D-10 (Upward Loop Edge for Self-Loops - VIZ-04):** A node pointing to itself (`node.next === node`) remains on the linear axis, and `CycleEdge` renders a circular loop arching above the node from `source-top` into `target-top` using `#FFA116` accent stroke.
- **D-11 (Vertical 2-Node Stack for 2-Node Cycles):** For 2-node cycles (A -> B -> A), the cycle entry node stays at `(x, 80)` and the second node is positioned directly below at `(x, 200)`; forward edge curves down on the right, return edge curves up on the left.
- **D-12 (Dynamic Radius Scaling for K >= 3):** Cycle radius dynamically scales with cycle node count `K` via `R = Math.max(90, (K * 110) / (2 * Math.PI))`, ensuring at least ~110px spacing along the circumference so pointer badges never collide.

### 3. Problem Starter Code & Return Value Contracts

- **D-13 (Strict Node ID / Reference Match for Cycle II):** For Start of LinkedList Cycle (#142 - `detectCycle`), validation checks that the returned node's underlying ID strictly matches the cycle entry node's ID (or `null` if no cycle), failing if a new cloned node was instantiated.
- **D-14 (LeetCode Node Summary in Test Result):** The Test Result tab formats returned nodes as `'tail connects to node index {pos}'` / `'Node with value {val}'` (or `'no cycle'`), matching official LeetCode 142 result display.
- **D-15 (All 3 Languages: TypeScript, JavaScript, C++):** All new problem configs provide complete, officially typed starter code templates across TS, JS, and C++ (utilizing the QT-38 multi-language architecture).
- **D-16 (Strict Boolean Validation with Full Mutation Tracking for Palindrome #234):** In Palindrome Linked List (#234), `validate` checks returned boolean against expected, while the execution tracker captures any in-place second-half reversals for visual time-travel playback.

### 4. 8th Problem Extensibility Verification

- **D-17 (Ship Reverse Linked List #206 + Automated Test):** Deliver Reverse Linked List (`reverse-linked-list` #206) from `PROBLEM_BACKLOG.md` as the fully playable 8th problem via single config file + registry entry, accompanied by an automated unit test verifying 0 visualizer/engine modifications were needed (satisfying Success Criteria 6).
- **D-18 (Pedagogical Progression Sequence):** Problems are ordered from foundational to advanced across the library:
  1. Reverse a LinkedList (#206 - Easy)
  2. Middle of the LinkedList (#876 - Easy)
  3. Palindrome LinkedList (#234 - Easy)
  4. LinkedList Cycle (#141 - Easy)
  5. Start of LinkedList Cycle (Cycle II #142 - Medium)
  6. Reorder List (#143 - Medium)
  7. Happy Number (#202 - Easy)
  8. Find the Duplicate Number (#287 - Medium)
- **D-19 (Category Tab Mapping):** Dashboard tabs map cleanly across 3 categories: All (8), Pointer Tracking (4), Mutation/Reordering (2), Implicit Linked Lists (2).
- **D-20 (4 Comprehensive Test Cases per Problem):** Every problem defines 4 high-yield test cases: standard case, alternate case, edge case (e.g. self-loop / single element), and boundary case (e.g. empty list / no cycle / 2 elements).

### 5. Dynamic Camera & Canvas Viewport for Circular Cycles

- **D-21 (Auto-fit with Comfortable Padding):** React Flow canvas triggers `fitView({ padding: 0.25, maxZoom: 1.0 })` whenever a cyclic graph is rendered so both linear segment and cycle ring are centered and immediately visible.
- **D-22 (Static Viewport if Cycle Fits, 2D Pan if Outside):** If all cycle nodes are within the visible viewport, the camera stays stationary during playback to prevent circular camera wobble; camera only pans when a node nears the viewport boundary.

### 6. Visual Styling of Implicit Virtual Edges

- **D-23 (Subtle Dashed Cyan/Indigo Virtual Edges):** Implicit edges use a dashed stroke (`strokeDasharray: '5 4'`) with modern cyan accent (`#38bdf8`) to visually distinguish calculated virtual transitions from physical memory pointers.
- **D-24 (Dashed Amber Cycle Arc):** Implicit cycle back-edges combine the canonical `#FFA116` amber color with dashed `strokeDasharray: '5 4'`.

### 7. Custom Testcase Input & Validation for Implicit Problems

- **D-25 (Problem-Driven Schema Renderer):** The custom testcase drawer dynamically renders parameter fields based on problem type (integer `n` for Happy Number, array `nums` for Find Duplicate, `list` + `pos` for explicit linked lists).
- **D-26 (Strictly Typed validateInput Contract & Inline Constraint Error Banners):** The `ProblemDef` interface includes `validateInput(input: any): { isValid: boolean, error?: string }`. Before adding a custom testcase or running code, the UI invokes this validator. If it returns false (e.g., n > 500, left > right, array length > 20, or invalid duplicate constraints), the UI blocks execution and instantly displays a prominent inline error banner to guide the user clearly based on the problem's specific constraints.

### 8. Scrubber Subtitle Narrative & Debugger Experience

- **D-27 (Contextual Mathematical / Index Narrative):** Subtitle narrative includes domain context (e.g. `'slow calculated sum of squares: 19 -> 82'` or `'fast hopped to nums[1] -> index 3 (val 2)'`).
- **D-28 (Clean Milestone Announcements):** Plain descriptive text without icons: `'Intersection detected: slow and fast met at index 2'`.
- **D-29 (Breakpoint Prioritization, Memoized Local Variables & Performance):** User-defined breakpoints take top priority as stepping milestones, followed by high-level pointer hops. In addition, include a dedicated 'Local Variables' block in the debugger UI to display all non-pointer scalar variables alongside their current live values at every breakpoint and major hop, replicating a professional IDE debugger experience. The new 'Local Variables' block in the debugger must be heavily memoized using `React.memo` and custom comparators to ensure zero frame-scrubbing lag during step transitions.
- **D-30 (Human-Friendly Error Diagnosis + Monaco Line Highlight):** Subtitle displays clear diagnosis (e.g. `'Step limit exceeded (1000 steps) - probable infinite loop in sequence'`) with red scrubber pip and Monaco line highlight.

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing:**

### Architecture & Requirements

- `GEMINI.md` — Technical constraints (MAX_FRAMES = 1000, Web Worker sandbox, Babel AST + Proxy)
- `.planning/REQUIREMENTS.md` §PROB, §EXEC, §VIZ, §CFG — PROB-04, EXEC-07, VIZ-03, VIZ-04, CFG-02, CFG-03
- `.planning/ROADMAP.md` §Phase 5 — Full Problem Library & Implicit Lists goals and success criteria
- `.planning/PROBLEM_BACKLOG.md` — Complete reference table and specifications for all 20 curated problems

### Data Contracts & Types

- `src/types/index.ts` — `ProblemDef`, `ProblemInput`, `VisualizerType`, `Frame`, `NodeData`, `ListNode`
- `src/problems/_template.ts` — Canonical problem definition blueprint and multi-language structure
- `src/problems/registry.ts` — Central problem registry and lookup maps

### Execution & Graph Layout

- `src/lib/worker/executor.worker.ts` — Web worker sandbox runner, `ProblemInput` dispatcher, batch validation
- `src/lib/tracker/execution-tracker.ts` — `ExecutionTracker`, `initImplicit`, `registerOrGetImplicitNode`
- `src/lib/graph/layout.ts` — `computeInitialGraph`, `MAX_VISUALIZED_NODES`, initial node/edge generation
- `src/lib/graph/frame-layout.ts` — `computeFrameGraph`, active node resolution, dynamic layout
- `src/components/visualizer/CycleEdge.tsx` — Custom curved arc and self-loop edge component

</canonical_refs>

<code_context>

## Existing Code Insights

### Reusable Assets

- `src/problems/_template.ts`: Pre-built problem template with TypeScript, JavaScript, and C++ starter code structures and validation patterns.
- `src/lib/tracker/execution-tracker.ts`: Already contains `initImplicit` and `registerOrGetImplicitNode` primitives ready to be expanded for Find Duplicate.
- `src/components/visualizer/CycleEdge.tsx`: Already handles `isSelfLoop` and downward arc paths; ready to integrate with circular node positions.
- `src/lib/data-structures/linked-list.ts`: `createLinkedList`, `linkedListToArray`, cycle creation utilities.

### Established Patterns

- Multi-language code persistence per problem and language in `localStorage` (Quick Task 29 & 38).
- Strict boolean validation guards in worker (`extractStrictBooleanPassed` in `executor.worker.ts`).
- Monaco breakpoints integration with timeline navigation (Quick Task 42).

### Integration Points

- `src/problems/`: Add `linked-list-cycle-ii.ts`, `palindrome-linked-list.ts`, `find-the-duplicate-number.ts`, and `reverse-linked-list.ts`.
- `src/problems/registry.ts`: Register all 8 problems in curated pedagogical order.
- `src/lib/graph/layout.ts` & `src/lib/graph/frame-layout.ts`: Implement 2D circular cycle layout algorithm (VIZ-03).
- `src/types/index.ts`: Add `validateInput` to `ProblemDef` interface contract (D-26).

</code_context>

<specifics>
## Specific Ideas

- **Array Proxy for Implicit Hops (D-01):** The worker runner wraps array parameters in a Proxy intercepting `get` operations for numeric indices to register virtual node hops seamlessly.
- **Circular Layout Collision Offset (D-09):** Dynamic horizontal offsets based on linear lead-in length ensure the leftmost edge of the circular ring never overlaps linear nodes.
- **Canvas Node Safety Truncation (D-05):** Strict `MAX_VISUALIZED_NODES = 20` cap with a visual truncation banner on the canvas to protect browser memory.
- **Memoized Local Variables & Performance (D-29):** Dedicated Local Variables panel with `React.memo` and custom shallow comparison to guarantee 60fps scrubbing.
- **Inline Constraint Error Banners (D-26):** Prominent inline error banner directly inside the custom testcase drawer when `validateInput(input)` fails.

</specifics>

<deferred>
## Deferred Ideas

- **Variables Panel Tab Synchronization (Phase 6):** Expanding the left panel Variables tab with live watch expressions and variable history.
- **Dynamic 300ms Mutated Edge Flash & Traversal Dash Animation (Phase 6):** Edge animation effects on mutation and pointer traversal.
- **Interactive Error Banners with "Jump to Crash Frame" Button (Phase 6):** Polished crash frame navigation.

</deferred>

---

_Phase: 05-full-problem-library-implicit-lists_  
_Context gathered: 2026-10-21_
