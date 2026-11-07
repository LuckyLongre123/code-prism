# Phase 03: Sandbox Execution Engine - Context

**Gathered:** 2026-10-16  
**Status:** Ready for planning / research

<domain>
## Phase Boundary

Phase 3 delivers a secure, isolated sandbox execution engine running inside a Web Worker. When the user clicks **Run** (or presses <kbd>Ctrl+Enter</kbd>), the platform safely transpiles the user's TypeScript/JavaScript solution using `@babel/standalone` inside the worker, instruments statements and pointer assignments, proxies `ListNode` mutations, executes against problem testcases, and returns a deterministic array of `Frame` objects. The raw frames are stored in Zustand, logged to the browser console, and summarized in the Test Result tab. (The full UI time-travel scrubber player is delivered in Phase 4).

</domain>

<decisions>
## Implementation Decisions

### 1. Pointer Tracking & AST Instrumentation

- **D-01 (Hybrid Pointer Detection):** Dynamic runtime check tags any variable holding a `ListNode` instance (via internal Proxy symbol/tag) as a canvas pointer. Canonical pointer names (`head`, `curr`, `prev`, `slow`, `fast`, `tail`, `dummy`, `p1`, `p2`) receive curated theme color assignments.
- **D-02 (Comprehensive Line Tracking):** Babel AST transformer instruments loop conditions (`while`, `for`, `if` test expressions) and every statement with `__trace.line(lineNum)` so that visual highlights step through condition evaluations as well as loop bodies.
- **D-03 (Strict Full Snapshots):** Every generated `Frame` stores a complete snapshot map (`nodes: Record<string, NodeData>`), pointers map, and variables map. No delta reconstruction is used, guaranteeing O(1) lookups and zero state-drift during time-travel scrubbing.
- **D-04 (Modular Extensibility for v2):** Proxy wrappers and AST visitor patterns are decoupled into generic tracker interfaces (`NodeTracker`, `ProxyHandlerFactory`), ensuring v2 data structures (Trees, Graphs) can plug in without rewriting core execution orchestration.

### 2. Execution Feedback & Testcase Scope

- **D-05 (Interactive Result Tab + Console Output):**
  - Clicking **Run** changes the Navbar button to a spinning state (`Running...`).
  - Auto-switches the workspace bottom-right tab from `Testcase` to `Result`.
  - The `Result` tab displays an execution card: Status badge (Completed / Error / Limit Exceeded), Frame Count, Execution Time (ms), and Return Value.
  - Full `Frame[]` array is logged to browser DevTools console for inspection.
- **D-06 (Batch Testcase Validation):** The runner executes all configured testcases for the problem to validate overall correctness, while recording the detailed visual frame trajectory specifically for the active/selected testcase tab.

### 3. Error Handling & Limit Cutoffs

- **D-07 (Friendly Error Translation + Collapsible Stack):** Common pointer errors (e.g. `TypeError: Cannot read properties of null (reading 'next')`) are intercepted and translated into human-friendly explanations (`NullPointerError: You tried to read .next of null at line X`), paired with a collapsible drawer showing the raw runtime stack trace.
- **D-08 (Targeted Limit Warnings):** Distinctly differentiates between:
  - `StepLimitExceeded` (hard cutoff at 1000 frames) with advice: _"Step limit reached (1000 steps). Check whether your pointers are advancing correctly."_
  - `TimeLimitExceeded` (main-thread watchdog kills worker after 2000ms) with advice: _"Execution timed out (2000ms). Infinite CPU loop detected."_

### 4. Web Worker Architecture & Babel Bundling

- **D-09 (Worker-Side Babel Transpilation):** Raw user code string is sent directly to the Web Worker. The worker dynamically imports `@babel/standalone` (`@babel/standalone` with `typescript` preset) off the main thread, keeping the main Next.js thread completely free of AST compilation lag.
- **D-10 (Reusable Module Worker with Main-Thread Watchdog):**
  - Worker is instantiated as a native ES Module worker: `new Worker(new URL('@/lib/worker/executor.worker.ts', import.meta.url), { type: 'module' })`.
  - The worker instance is reused across consecutive normal executions.
  - The main thread manages an authoritative `setTimeout(2000ms)`. If the worker does not post a completion message within 2000ms, the main thread terminates the worker (`worker.terminate()`), updates store state with a timeout error, and instantiates a clean replacement worker.

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing:**

### Architecture & Requirements

- `GEMINI.md` — Key technical constraints (MAX_FRAMES = 1000, MAX_EXECUTION_TIME = 2000ms, @babel/standalone dynamically imported, Full snapshots per frame)
- `.planning/REQUIREMENTS.md` §EXEC — EXEC-01 to EXEC-06, FRAME-01, FRAME-02, ERR-01
- `.planning/PROJECT.md` §Sandbox Execution Engine — Core sandbox execution boundaries

### Data Contracts

- `src/types/index.ts` — `Frame`, `NodeData`, `FrameEventType`, `ListNode`, `ProblemInput` interfaces
- `src/problems/types.ts` & `src/problems/registry.ts` — `ProblemDef`, `TestCase`, `buildInput` contracts

</canonical_refs>

<code_context>

## Existing Code Insights

### Reusable Assets

- `src/lib/store/execution-store.ts`: Zustand store managing `runTrigger`, `setRunMessage`, and fullscreen toggles; ready to be expanded for `frames[]`, `isRunning`, `executionResult`, and `error`.
- `src/lib/linked-list/builder.ts`: Utility for creating `ListNode` instances from array inputs with cycle pointer linkage.
- `src/components/navbar/WorkspaceNavbar.tsx`: Contains the `Run` and `Debug` buttons with `triggerRun()`.

### Established Patterns

- Client components use Zustand stores for cross-panel state synchronization.
- Monaco Editor code ref is maintained via `codeRef.current` and keyboard shortcuts (<kbd>Ctrl+Enter</kbd>).

### Integration Points

- `src/lib/worker/executor.worker.ts`: Worker implementation receiving `{ code, problemId, testCase, input }`.
- `src/lib/instrumentation/babel-transformer.ts`: Babel plugin injecting `__trace` runtime calls.
- `src/lib/tracker/proxy-node.ts`: Proxy wrapping `ListNode` to catch `.next` assignments.
- `src/components/visualizer/LinkedListVisualizer.tsx`: Result tab display for execution feedback.

</code_context>

<specifics>
## Specific Ideas

- Ensure Proxy interceptor generates distinct event types: `mutation` for `node.next = ...`, `pointer` for `let curr = node`, `line` for statement milestones, `init` for starter state, and `return` on function termination.
- Ensure the AST transform safely wraps user code inside a dynamic execution wrapper: `const solve = ...; return solve(...inputs);`.

</specifics>

<deferred>
## Deferred Ideas

- **Time-Travel Scrubber Player:** Play/pause, step forward/back, scrubbing slider (Phase 4).
- **Implicit List Graph Transitions:** `getNext` virtual transitions for Happy Number and Find Duplicate (Phase 5).
- **Interactive Visual Node Highlights:** 300ms edge flash, node glow, animated dashed edge (Phase 6).

</deferred>

---

_Phase: 03-Sandbox-Execution-Engine_  
_Context gathered: 2026-10-16_
