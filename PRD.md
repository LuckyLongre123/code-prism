# 📄 PROJECT CONTEXT & INSTRUCTIONS FOR AI ASSISTANT

**To the AI Assistant:**
You are acting as a Senior Full-Stack Engineer and System Architect. Your task is to build a web-based, highly interactive Data Structures & Algorithms (DSA) visualization and debugging platform specifically focused on Linked Lists. Follow this PRD, SRS, and Implementation Guide strictly to generate the code step-by-step.

## 1. PROJECT OVERVIEW

**Project Name:** AlgoTracer
**Core Concept:** A web-based interactive Linked List visualizer and time-travel debugger.
**Objective:** The user selects a Linked List problem, writes _only_ the solution function in a code editor, and the platform safely executes the code. It records every pointer movement and node mutation, generating a frame-by-frame visualization that the user can play, pause, and step through using a time-travel slider.

## 2. PROBLEM SCOPE

The platform must support the following specific problems (categorized by their visualization needs):

- **Pointer Tracking Problems:** LinkedList Cycle, Start of LinkedList Cycle (Cycle II), Middle of the LinkedList, Palindrome LinkedList.
- **Mutation/Reordering Problems:** Reorder List.
- **Implicit Linked Lists (Arrays):** Happy Number, Find the Duplicate Number, Circular Array Loop.

## 3. TECH STACK

- **Frontend Framework:** Next.js (App Router), React, TypeScript.
- **Styling:** Tailwind CSS.
- **Code Editor:** `@monaco-editor/react` (for the coding interface).
- **Visualization Engine:** `reactflow` (React Flow) for rendering nodes, edges, and curved arrows (for cycles).
- **State Management:** `zustand` (for managing the time-travel slider and frame states efficiently).
- **Execution Environment:** Web Workers (to run user code safely without blocking the UI thread).
- **AST/Code Parsing (Optional/Recommended):** `babel/standalone` to instrument user code for variable tracking.

---

## 4. SYSTEM ARCHITECTURE & DATA FLOW

### A. The "Environment Builder" (Config Manager)

Each problem will have a configuration file (`ProblemDef`).

- It defines the initial test case (e.g., Array `[3, 2, 0, -4]` with a cycle at index 1).
- It provides the "Hidden Boilerplate" which constructs the Linked List `Node` objects.
- It provides the default code template for the Monaco editor (e.g., `function solve(head) { ... }`).

### B. The "Sandbox Execution Engine" (Web Worker + Proxy)

This is the core logic. User code is a string. We cannot run it directly in the main thread.

1. **Code Instrumentation:** Before sending code to the worker, wrap the `Node` class in a JavaScript `Proxy`.
2. **Tracking Mutations:** The Proxy intercepts `set` operations (e.g., `curr.next = prev`). When this happens, it records a "Frame".
3. **Tracking Pointers:** Use Babel AST to inject tracking hooks on variable assignments, OR provide a global tracking function. Whenever `fast = fast.next` happens, record a "Frame".
4. **Worker Output:** The Web Worker executes the instrumented code and returns an array of State Frames.

**Frame Data Structure (Example):**

```typescript
interface Frame {
  step: number;
  lineNumber?: number;
  nodes: { id: string; value: number; nextId: string | null }[]; // Snapshot of list structure
  pointers: Record<string, string>; // e.g., { "slow": "node_2", "fast": "node_4" }
}
```

### C. The "Time-Travel Player" (React Flow + Zustand)

1. Zustand stores the `Frame[]` array and `currentStep` index (0 to length-1).
2. React Flow reads the frame at `currentStep`.
3. It maps `nodes` to React Flow Nodes, `nextId` to React Flow Edges (handling self-loops and back-edges for cycles).
4. It overlays `pointers` as visual badges/labels floating above the respective React Flow nodes.

---

## 5. USER FLOW

1. **Landing:** User selects a problem (e.g., "Middle of the LinkedList").
2. **Workspace Load:** Split-screen UI loads. Left: Problem description & Monaco Editor. Right: Empty visualizer / Initial state visualizer.
3. **Coding:** User writes the algorithm inside the provided function wrapper.
4. **Execution:** User clicks "Run". The UI shows a loading state.
5. **Background Processing:** Main thread sends code to Web Worker -> Worker builds linked list -> Runs user code via `eval` or `new Function` with Proxies -> Generates `Frame[]` -> Sends back to Main Thread.
6. **Debugging/Visualizing:** The right-hand panel populates. The user sees a slider at the bottom. Dragging the slider dynamically updates the React Flow canvas to show exact pointer positions and link changes at that specific step.

---

## . Personas & Use Cases

**Personas:**

- **Learner:** Studying DSA, struggles with pointer movement.
- **Interview Candidate:** Practices linked-list problems and wants to debug edge cases.
- **Instructor:** Demonstrates algorithms live in class.
- **Developer:** Wants to understand a tricky mutation sequence.

**Use Cases:**

- Step through `slow = slow.next` and `fast = fast.next.next`.
- Watch `curr.next = prev` mutate the list in real time.
- See how Happy Number creates an implicit cycle.
- Compare multiple test cases (e.g., cycle at index 1 vs. no cycle).
- Share a visualization link with a friend or instructor.

---

## . Core Concepts & Differentiators

1. **Time-Travel Debugging:** Slider, step forward/back, play/pause.
2. **Pointer Tracking:** Visual badges for `slow`, `fast`, `prev`, `curr`, etc.
3. **Mutation Tracking:** Edges update instantly when `.next` changes.
4. **Implicit Linked Lists:** Arrays and number sequences rendered as linked lists via a virtual `getNext`.
5. **Cycle-Aware Rendering:** Curved back-edges and self-loops.
6. **Error-Aware Visualization:** Crashes are mapped to a frame, line, and friendly message.
7. **Extensible Problem Config:** Add new problems without touching the core engine.

---

## . Functional Requirements

### Problem Selection

- Grid/list of problems with difficulty, tags, and description.
- Categories: Pointer Tracking, Mutation/Reordering, Implicit Linked Lists.
- Search and filter.

### Workspace

- Split-pane layout: left = description + Monaco editor; right = visualizer.
- Resizable panes.
- Tabs for Description, Solution, Test Cases, Variables.

### Code Editor

- Monaco with TypeScript/JavaScript.
- Problem-specific template.
- Type definitions for `ListNode` and helper functions.
- Run, Reset, Format buttons.
- Keyboard shortcuts: `Ctrl+Enter` to run, `Space` to play/pause, arrows to step.

### Execution

- Run against one or all test cases.
- Show loading state.
- Return frames, output, errors, and optional complexity hints.
- Step limit: `MAX_FRAMES = 1000`.
- Time limit: `MAX_EXECUTION_TIME = 2000ms`.

### Visualization

- React Flow canvas with pan/zoom.
- Custom node: value inside, pointer badges above.
- Edges: solid for normal links, curved/animated for cycles/back-edges.
- Highlight active node, changed edges, and current line.
- Variables panel showing local variables and pointers.

### Time Travel

- Slider bound to `currentStep`.
- Play, pause, step forward, step backward, jump to start/end.
- Speed control: 0.5x, 1x, 2x, 4x.
- Auto-scroll to active node.

### Error Handling

- Catch runtime errors in worker.
- Map error to line number and frame.
- Highlight line in Monaco.
- Show friendly message: “You tried to read `.next` of `null` at line 7.”
- Allow user to jump to the crash frame.

### Sharing & Export (Future)

- Generate shareable URL with code + test case + current step.
- Export frames as GIF/MP4.
- Save visualization to account.

---

## . Non-Functional Requirements

| Category        | Requirement                                                       |
| --------------- | ----------------------------------------------------------------- |
| Performance     | 60 FPS playback for ≤500 frames; worker execution <2s             |
| Security        | No eval on main thread; worker isolated; document sandbox limits  |
| Reliability     | Deterministic frames; graceful error recovery                     |
| Accessibility   | Keyboard navigation, ARIA labels, color contrast                  |
| Maintainability | Typed interfaces, modular problem configs, unit tests             |
| Extensibility   | Add new problem with one config file + optional custom visualizer |
| Bundle Size     | Dynamic import Babel and Monaco; lazy-load worker                 |

---

## . Architecture & Data Flow

```
User Code (string)
   │
   ▼
[Main Thread]
   ├─ Monaco Editor
   ├─ ProblemDef Loader
   ├─ Babel Instrumentation (optional pre-worker)
   └─ Zustand Store
   │
   ▼ postMessage
[Web Worker]
   ├─ Build initial structure (explicit or implicit)
   ├─ Wrap nodes in Proxy
   ├─ Execute instrumented user code
   ├─ Record frames
   └─ Return { frames, output, error }
   │
   ▼
[Main Thread]
   ├─ Store frames in Zustand
   ├─ React Flow renders frame[currentStep]
   └─ Slider/controls update currentStep
```

**Key modules:**

- `ProblemDef` — problem metadata, input builder, validator, visualizer type.
- `Tracker` — Proxy wrapper, snapshot recorder, step limiter.
- `Worker` — sandbox execution, Babel instrumentation, frame generation.
- `useDebuggerStore` — frames, currentStep, isPlaying, speed, error.
- `Visualizer` — React Flow nodes/edges/pointers.
- `Controls` — slider, play/pause, step buttons.

---

## . Instrumentation & Execution Engine (Deep Dive)

### Why Hybrid Babel + Proxy?

| Technique            | Tracks                                          | Why                                                         |
| -------------------- | ----------------------------------------------- | ----------------------------------------------------------- |
| **Proxy**            | Node mutations (`curr.next = prev`)             | Intercepts `set` on node objects.                           |
| **Babel AST**        | Local variable assignments (`slow = slow.next`) | Proxies cannot intercept local variable reassignment.       |
| **Manual `getNext`** | Implicit linked lists                           | Lets users write natural code while we track virtual links. |

### Instrumentation Pipeline

1. **Transpile & Strip TS**: Run `@babel/standalone` with `typescript` preset to strip all TypeScript annotations and type syntax before passing the code string to the Web Worker's execution context.
2. **AST Transform**:
   - Inject `__trace.line(lineNumber)` at the start of each statement.
   - Transform `slow = slow.next` → `slow = __trace.setVar('slow', slow.next)`.
   - Transform `let fast = head` → `let fast = __trace.setVar('fast', head)`.
3. **Wrap** `ListNode` in a Proxy that calls `__trace.mutation(nodeId, 'next', newNextId)` on `set`.
4. **Wrap Function Invocation**: The dynamic execution wrapper inside the worker explicitly instantiates and calls the user's function:
   ```js
   const solve = (function () {
     /* instrumented user code */
   })();
   return solve(...inputs);
   ```
5. **Execute** in worker with `new Function('__trace', 'inputs', code)`.
6. **Record** a frame on:
   - Line change.
   - Mutation.
   - Pointer/variable change.
   - Function return.
   - Error.

### Step Limiting & Safety

- **Worker Frame Ceiling**: Worker checks `frames.length >= MAX_FRAMES` (1000) → throws `StepLimitExceeded`.
- **Main Thread Timeout Management**: The Main Thread manages `setTimeout(() => { worker.terminate(); dispatchTimeoutError(); }, MAX_EXECUTION_TIME)`. If the timeout fires, the Main Thread terminates the worker, clears the loading state, and dispatches the 'Timeout Error' to the UI directly (since a terminated worker cannot return an error).
- **Worker Error Catching**: For syntax/runtime errors within the time limit, the worker catches errors and returns `{ error: { message, line, stack } }`.
- **Security note:** Web Workers are not a security boundary. For public deployment, use a sandboxed iframe (`sandbox="allow-scripts"` without `allow-same-origin`) or a server-side sandbox (QuickJS/WASM, `isolated-vm`).

---

## . Frame Schema & Time-Travel

```ts
interface NodeData {
  id: string;
  value: number;
  nextId: string | null;
}

interface Frame {
  step: number;
  line: number;
  event: "init" | "line" | "mutation" | "pointer" | "return" | "error";
  nodes: Record<string, NodeData>; // O(1) lookups during graph render & pointer alignment
  pointers: Record<string, string | null>; // { slow: 'node_2', fast: 'node_4' }
  variables: Record<string, unknown>;
  message?: string;
  error?: { message: string; line?: number; stack?: string };
}
```

**Architecture Specifications:**

- **Full Snapshots for v1:** For v1 reliability, AlgoTrace stores FULL snapshots per frame (no delta reconstruction) to ensure 100% deterministic time-travel rendering and eliminate scrubbing desynchronization bugs.
- **Event type:** Enables filtering (e.g., only show mutations).
- **Variables:** Show all local variables in a side panel.
- **Message:** Explain what happened (e.g., “fast moved to node_4”).

---

## Visualization Engine

### Layout Algorithm

1. Traverse from `head`, assign `x = index * 120`, `y = 0`.
2. If a cycle is detected:
   - Place linear part in a row.
   - Place cycle nodes in a circle centered below the cycle start.
   - Draw a curved back-edge from last cycle node to cycle start.
3. Self-loop: use a custom edge with a loop above the node.

### Custom Nodes & Edges

- **Node:** Rounded rectangle, value centered, pointer badges above (`slow`, `fast`).
- **Edge:** Arrow marker, animated when pointer moves.
- **Active node:** Glow or border highlight.
- **Changed edge:** Flash color for 300ms.

### Pointer Badges

- Rendered inside the custom node using `data.pointers`.
- Color-coded per pointer name.
- Tooltip shows current pointer value.

---

## Problem Configuration System

```ts
type ProblemInput =
  | { type: "explicit"; head: ListNode | null }
  | { type: "implicit"; getNext: (value: any) => any; initialValue: any };

interface ProblemDef {
  id: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  description: string;
  examples: { input: string; output: string; explanation?: string }[];
  constraints: string[];
  template: string;
  visualizer: "linked-list" | "implicit-array" | "mutation";
  buildInput: (input: any) => ProblemInput;
  validate: (result: any, expected: any) => boolean;
  testCases: { input: any; expected: any }[];
}
```

### Explicit Linked List Example: `LinkedListCycle.ts`

- `buildInput`: constructs nodes and optionally creates a cycle.
- `visualizer`: `linked-list`.
- `validate`: returns boolean.

### Mutation Example: `ReorderList.ts`

- `buildInput`: constructs list.
- `visualizer`: `mutation`.
- Tracks every `curr.next = prev`.

### Implicit Linked List Example: `HappyNumber.ts`

- `buildInput`: returns `{ getNext: (n) => sumOfSquares(n) }`.
- User code uses `getNext`.
- Tracker records each `getNext` call as a virtual node transition.
- `visualizer`: `implicit-array`.

**This `getNext` abstraction is a major enhancement**—it makes implicit problems visually identical to explicit linked lists.

---

## UI/UX

- **Left Panel:** Problem description, examples, constraints, Monaco editor.
- **Right Panel:** React Flow canvas, variables panel, pointer legend.
- **Bottom Bar:** Time-travel slider, play/pause, step, speed, test case selector.
- **Error Overlay:** Red banner with line number and “Jump to frame”.
- **Keyboard Shortcuts:** `Ctrl+Enter` run, `Space` play/pause, `←/→` step.
- **Dark Mode:** Default for coding.

---

## . Implementation Roadmap (Revised)

| Phase | Deliverable                                                  | Approval Gate             |
| ----- | ------------------------------------------------------------ | ------------------------- |
| **0** | Research & prototype: Babel instrumentation + Proxy tracking | Demo of frames            |
| **1** | Next.js + Tailwind + Monaco + React Flow dummy               | UI skeleton               |
| **2** | `ListNode`, `Tracker`, Proxy, snapshot → React Flow          | Visualize static list     |
| **3** | Web Worker execution, Babel instrumentation, step limit      | Run user code, get frames |
| **4** | Zustand store, slider, play/pause, React Flow updates        | Time travel works         |
| **5** | Problem configs: Cycle, Reorder, Happy Number                | 3 problems working        |
| **6** | Polish: custom nodes, errors, variables, multiple test cases | Production-ready MVP      |
| **7** | Sharing, export, AI hints, complexity analysis               | Post-MVP                  |

---

## . Testing & Quality

- **Unit:** Tracker, Babel transforms, problem validators.
- **Integration:** Worker execution with known code and expected frames.
- **E2E:** Playwright for run → visualize → step → error.
- **Performance:** Benchmark 1000 frames, ensure <2s execution.
- **Accessibility:** Axe-core audit.

---

## . Risks & Mitigations

| Risk                        | Mitigation                                             |
| --------------------------- | ------------------------------------------------------ |
| Infinite loops              | Step limit + worker termination timeout                |
| Large frames                | Delta encoding, max nodes, virtualized rendering       |
| Security                    | Document worker limits; plan iframe/QuickJS for public |
| Babel bundle size           | Dynamic import, lazy load                              |
| User code breaks visualizer | Catch errors, fallback to last valid frame             |
| Cycle layout complexity     | Precompute layout per frame; cache positions           |

---

## . Future Enhancements

- **AI Debugging Assistant:** “Why is `fast` null here?” “What should `slow` do next?”
- **Complexity Analysis:** Estimate time/space from execution.
- **Compare with Optimal:** Show reference solution side-by-side.
- **Multi-Language:** Python, Java, C++ via transpilation.
- **Other Data Structures:** Trees, graphs, stacks, queues.
- **Classroom Mode:** Instructor broadcasts visualization to students.
- **Community Problems:** User-submitted configs.

---

## Thought Process & Rationale (Explicit)

**Why React Flow?**  
It provides nodes, edges, custom components, pan/zoom, and handles cycles well. D3 is lower-level; Canvas is faster but harder to make interactive.

**Why Zustand?**  
Minimal boilerplate, excellent for time-travel state, avoids Context re-render issues with frequent frame updates.

**Why Web Worker?**  
Prevents UI freeze during user code execution. For public apps, pair with iframe sandbox or server-side execution.

**Why Babel + Proxy?**  
Proxy catches mutations on nodes. Babel catches local variable reassignments. Together they give complete pointer and mutation tracking.

**Why `getNext` for implicit lists?**  
It unifies the mental model: every problem becomes a linked list. Users write natural code; the environment tracks virtual links.

**Why frames array?**  
Simple, deterministic, easy to scrub. Delta encoding keeps memory manageable.

**Why multiple test cases?**  
Real debugging requires edge cases. It also lets users see how the same code behaves on different inputs.

---

## Conclusion

AlgoTrace is no longer just a visualizer—it is a **time-travel debugger for pointer-based algorithms**. By combining Babel instrumentation, Proxy-based mutation tracking, implicit linked-list abstraction, and a cycle-aware React Flow visualizer, it becomes a powerful learning tool that is also extensible, secure, and pleasant to use.

The revised roadmap lets you build incrementally, validate each phase, and ship a polished MVP before expanding to other data structures and AI-assisted debugging.
