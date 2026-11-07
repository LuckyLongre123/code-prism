# Phase 05: Full Problem Library & Implicit Lists - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-10-21  
**Phase:** 05-full-problem-library-implicit-lists  
**Areas discussed:** Implicit Lists & getNext Execution Contract, Cycle Layout Geometry, Problem Starter Code & Return Value Contracts, 8th Problem Extensibility Verification, Dynamic Camera & Viewport, Visual Styling of Implicit Edges, Custom Testcase Input & Validation, Scrubber Subtitle Narrative & Breakpoints

---

## 1. Implicit Lists & getNext Execution Contract

| Option                    | Description                                                                                                                                                                                                                 | Selected |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Dual support              | Worker runner passes (input, getNext) so users can call getNext(x), while runtime tracker also transparently tracks numerical pointer variables (slow/fast) and array lookups nums[i] if users write standard LeetCode code |    ✓     |
| Strict getNext parameter  | Starter template explicitly defines solve(input, getNext) and users MUST call getNext(x) to advance pointers                                                                                                                |          |
| Transparent tracking only | Keep standard LeetCode single-parameter signature (n or nums), and use Proxy / AST tracking on array reads nums[i] and number variables to record transitions automatically                                                 |          |

| Option                       | Description                                                                                                                                                              | Selected |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------: |
| Index-to-Value pointer nodes | Nodes represent indices 0..n displaying their value nums[i], with directed edges connecting index i to target index nums[i] (matching linked-list cycle Floyd detection) |    ✓     |
| Value-only sequence nodes    | Nodes represent the sequence of values encountered during traversal (similar to Happy Number sequence hops)                                                              |          |

| Option                          | Description                                                                                                                                                                                               | Selected |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Pre-populate full initial graph | For Happy Number, pre-trace sequence from initial n to cycle/1; for Find Duplicate, pre-render all array indices 0..n with directed edges i -> nums[i] so the user sees the initial structure immediately |    ✓     |
| On-demand dynamic discovery     | Start canvas with only initial node(s), and discover/reveal subsequent nodes only as execution steps visit them                                                                                           |          |

| Option                        | Description                                                                                                                                                                                                                 | Selected |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Problem-aware pointer binding | In Happy Number, bind pointer badges by sequence value; in Find Duplicate, bind by array index (node_${val}); supports common pointer identifiers (slow, fast, tortoise, hare, curr, p1, p2, n) with canonical theme colors |    ✓     |
| Strict variable whitelist     | Only track variables strictly named 'slow' and 'fast' as pointers, displaying any other variables in the Variables panel                                                                                                    |          |

| Option                      | Description                                                                                                                                                                                                                 | Selected |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Cycle-closure cutoff        | Graph visualizer stops adding new nodes once a cycle closes (or at MAX_VISUALIZED_NODES = 20), while worker execution allows up to MAX_FRAMES = 1000 steps with friendly StepLimitExceeded error if loop does not terminate |    ✓     |
| Strict implicit frame limit | Cap implicit problem traces at a lower ceiling (e.g. 100 frames) since numerical cycle detection converges within 20-30 transitions                                                                                         |          |

| Option                   | Description                                                                                                                                        | Selected |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Standard LeetCode format | Input parameter labeled 'nums' with array chips (e.g. [1,3,4,2,2]) and expected number (e.g. 2), maintaining consistency with LeetCode testcase UI |    ✓     |
| Annotated array preview  | Display array chips with an index indicator (e.g. index 0 -> val 1) to make the implicit graph relationship immediately obvious to learners        |          |

| Option                                 | Description                                                                                                                                                           | Selected |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Value check + array immutability check | Validate return value strictly equals expected duplicate number AND verify that original nums array was not mutated (enforcing LeetCode's read-only array constraint) |    ✓     |
| Value check only                       | Validate returned number matches expected, without checking array mutation                                                                                            |          |

| Option                                              | Description                                                                                                                                          | Selected |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Unified 'implicit-array'                            | Use visualizerType: 'implicit-array' for both Happy Number and Find Duplicate (and future Circular Array Loop), adhering to CFG-02 requirement union |    ✓     |
| Split into 'implicit-sequence' and 'implicit-array' | Distinct types for pure numeric sequence vs array-backed index hops                                                                                  |          |

---

## 2. Cycle Layout Geometry

| Option                                                | Description                                                                                                                                 | Selected |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| True circle arrangement below linear segment (VIZ-03) | Linear lead-in nodes stay horizontal (y=80); cycle nodes form a circular ring below the entry node with a curved back-edge closing the loop |    ✓     |
| Horizontal chain with downward back-edge arc          | Keep all nodes in a horizontal row (y=80) and render a smooth downward arc connecting the last node back to the cycle entry node            |          |

| Option                    | Description                                                                                                                                                  | Selected |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------: |
| Upward loop edge (VIZ-04) | Node remains on the linear axis, and CycleEdge renders a smooth circular loop arching above the node from source-top to target-top with #FFA116 accent color |    ✓     |
| Right-side loopback       | Loop edge arches out from the right handle and curves back underneath to the bottom handle                                                                   |          |

| Option                 | Description                                                                                                                                          | Selected |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Vertical 2-node column | Cycle entry node stays at (x, 80), second node sits directly below at (x, 200); forward edge arcs down on the right, return edge arcs up on the left |    ✓     |
| Horizontal pair        | Both nodes stay horizontal at y=80; forward edge runs straight, return edge arcs underneath                                                          |          |

| Option                 | Description                                                                                                                                                           | Selected |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Dynamic radius scaling | Radius scales based on cycle node count K (R = Math.max(90, (K * 110) / (2 * Math.PI))) ensuring at least 110px circumference spacing so pointer badges never collide |    ✓     |
| Fixed radius           | Use a constant 120px radius for all cycles with K >= 3                                                                                                                |          |

---

## 3. Problem Starter Code & Return Value Contracts

| Option                           | Description                                                                                                                                                                                                                 | Selected |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Strict Node ID / reference match | Validate that the returned node has the exact underlying ID of the cycle entry node (or null if no cycle), failing with a helpful message if a new cloned node was instantiated instead of returning the original reference |    ✓     |
| Value match only                 | Validate only that the returned node's val matches the expected cycle node value                                                                                                                                            |          |

| Option                | Description                                                                                                                                     | Selected |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| LeetCode node summary | Display 'tail connects to node index {pos}' / 'Node with value {val}' (or 'no cycle' if null), matching official LeetCode 142 result formatting |    ✓     |
| Array serialization   | Display values array starting from the returned node up to cycle loopback                                                                       |          |

| Option                                        | Description                                                                                                                   | Selected |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | :------: |
| All 3 languages (TypeScript, JavaScript, C++) | Provide complete, officially typed starter code templates across all 7 problems (using the QT-38 multi-language architecture) |    ✓     |
| TypeScript & JavaScript only                  | Maintain TS and JS templates, using fallback generator for C++                                                                |          |

| Option                                                | Description                                                                                                                                         | Selected |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Strict boolean validation with full mutation tracking | Validate that the returned boolean equals expected, while the execution tracker faithfully captures any pointer reversals for visual scrub playback |    ✓     |
| Require list restoration                              | Require that the user's code restores the reversed second half back to original order before returning                                              |          |

---

## 4. 8th Problem Extensibility Verification

| Option                                                          | Description                                                                                                                                                          | Selected |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Ship Reverse Linked List (#206) as 8th problem + automated test | Implement full official LeetCode 206 config in src/problems/reverse-linked-list.ts, and add a unit test confirming 0 code changes to visualizer/engine were required |    ✓     |
| Ship Reverse Linked List (#206) only                            | Add official LC 206 config file to registry as the playable 8th problem                                                                                              |          |
| Unit test stub only                                             | Create an ephemeral test-stub in tests without adding a 4th problem to the production library                                                                        |          |

| Option                          | Description                                                                                                                                                | Selected |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Curated pedagogical progression | Order problems from foundational to advanced (Reverse List -> Middle -> Palindrome -> Cycle -> Cycle II -> Reorder List -> Happy Number -> Find Duplicate) |    ✓     |
| Category grouping               | Group strictly by tab category                                                                                                                             |          |
| LeetCode numerical order        | Order strictly by official LeetCode problem ID                                                                                                             |          |

| Option                      | Description                                                                                                                                      | Selected |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | :------: |
| Keep existing 3 categories  | All (8), Pointer Tracking (4), Mutation/Reordering (2), Implicit Linked Lists (2) — each problem maps cleanly to one category without UI clutter |    ✓     |
| Add difficulty pill filters | Add secondary Easy / Medium / Hard filter pills on the dashboard                                                                                 |          |

| Option                                 | Description                                                                                                                             | Selected |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| 4 comprehensive test cases per problem | Standard case, alternate case, edge case (e.g. self-loop / single element), and boundary case (e.g. empty list / no cycle / 2 elements) |    ✓     |
| Minimal 2 test cases                   | Only the 2 primary LeetCode examples per problem                                                                                        |          |

---

## 5. Dynamic Camera & Viewport

| Option                            | Description                                                                                                                                                   | Selected |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Auto-fit with comfortable padding | Automatically invoke fitView({ padding: 0.25, maxZoom: 1.0 }) so both the linear segment and the full cycle ring are centered and immediately visible on load |    ✓     |
| Fixed camera with manual pan      | Keep default camera at top-left origin (x=0, y=0) at 1.0 zoom, letting user pan down into cycle                                                               |          |

| Option                                           | Description                                                                                                                                                              | Selected |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------: |
| Static viewport if cycle fits, 2D pan if outside | If all cycle nodes are already within the visible viewport, keep camera completely still to prevent circular camera wobble; only smoothly pan if a node moves off-screen |    ✓     |
| Continuous center follow                         | Keep camera centered on active pointer node at every single step                                                                                                         |          |

---

## 6. Visual Styling of Implicit Virtual Edges

| Option                                       | Description                                                                                                                                                                  | Selected |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Subtle dashed stroke with cyan/indigo accent | Use a dashed edge (strokeDasharray: '5 4') with a modern cyan accent (#38bdf8) so students visually distinguish calculated virtual transitions from physical memory pointers |    ✓     |
| Identical solid gray edges                   | Use the exact same solid style (#8A8A8A) as standard linked list .next pointers                                                                                              |          |

| Option                 | Description                                                                                                                                                     | Selected |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Dashed amber cycle arc | Use the canonical #FFA116 amber cycle color with dashed strokeDasharray: '5 4', preserving universal platform cycle recognition while indicating virtual nature |    ✓     |
| Solid amber cycle arc  | Use standard solid #FFA116 cycle back-edge identical to explicit lists                                                                                          |          |

---

## 7. Custom Testcase Input & Validation

| Option                         | Description                                                                                                                                                                                            | Selected |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------: |
| Problem-driven schema renderer | The Testcase drawer dynamically renders the exact parameter fields (e.g. integer field 'n' for Happy Number, array chip input 'nums' for Find Duplicate, and 'list' + 'pos' for explicit linked lists) |    ✓     |
| JSON editor                    | Use a single raw JSON input textarea for custom test cases across all implicit problems                                                                                                                |          |

**Custom Testcase Constraint Guard:**  
The `ProblemDef` interface must include `validateInput(input: any): { isValid: boolean, error?: string }`. Before adding a custom test case or triggering execution, the UI MUST call this function. If it returns false (e.g., n > 500 or left > right), block execution and show an instant, clear validation error message to the user based on the problem's specific constraints.

---

## 8. Scrubber Subtitle Narrative & Breakpoints

| Option                                    | Description                                                                                                                                                 | Selected |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Contextual mathematical / index narrative | Include domain context (e.g. 'slow calculated sum of squares: 19 -> 82' or 'fast hopped to nums[1] -> index 3 (val 2)'), making stepping deeply educational |    ✓     |
| Generic pointer movement                  | Keep standard generic subtitle 'Pointer slow moved to node 82'                                                                                              |          |

| Option                               | Description                                           | Selected |
| ------------------------------------ | ----------------------------------------------------- | :------: |
| Plain descriptive text without icons | 'Intersection detected: slow and fast met at index 2' |    ✓     |
| Distinct milestone celebration text  | Prefix milestones with icons and emojis               |          |

**Breakpoint Prioritization & Local Variables Block:**  
Prioritize user-defined breakpoints as primary stopping milestones, followed by high-level pointer hops. In addition, include a dedicated 'Local Variables' block in the debugger UI to display all non-pointer scalar variables alongside their current live values at every breakpoint and major hop, replicating a professional IDE debugger experience.

| Option                                            | Description                                                                                                                                                      | Selected |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| Human-friendly error narrative + Monaco highlight | Subtitle displays clear diagnosis (e.g. 'Step limit exceeded (1000 steps) - probable infinite loop in sequence') with red scrubber pip and Monaco line highlight |    ✓     |
| Raw technical error string                        | Display raw exception message directly in subtitle                                                                                                               |          |
