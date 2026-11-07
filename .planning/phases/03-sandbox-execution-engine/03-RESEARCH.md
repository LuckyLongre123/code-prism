# Phase 03: Sandbox Execution Engine - Research

**Date:** 2026-10-16  
**Status:** Complete  
**Phase:** 03-sandbox-execution-engine

---

## Executive Summary

Phase 3 implements the core engine of AlgoTrace: isolated, deterministic, frame-by-frame algorithmic execution. By combining Web Worker sandboxing, dynamic `@babel/standalone` AST instrumentation, and JavaScript Proxy interception, AlgoTrace safely executes arbitrary user TypeScript/JavaScript code without freezing the UI or risking infinite execution.

Crucially, as established in project requirements and Phase 3 discussions:

1. **Never evaluate on the main thread:** All compilation, instrumentation, and execution occur off the main thread inside a Web Worker.
2. **Strict Full Snapshots (v1):** Every generated `Frame` records a full, immutable clone of the node graph (`Record<string, NodeData>`), avoiding delta reconstruction bugs.
3. **Dual Defense Limits:** A hard in-worker step limit (`MAX_FRAMES = 1000`) catches algorithmic runaway loops, while a main-thread timeout watchdog (`MAX_EXECUTION_TIME = 2000ms`) terminates unresponsive CPU-blocking threads.
4. **Decoupled Architecture:** Proxy interception and tracking abstractions are cleanly separated into generic interfaces (`NodeTracker`, `ProxyHandlerFactory`), ensuring v2 data structures (Trees, Graphs) integrate without refactoring linked-list logic.

---

## Technical Architecture & Deep Dives

### 1. Web Worker Sandbox & Watchdog Architecture

#### Next.js 16 + Turbopack Module Worker

Next.js Turbopack natively supports ES Module Web Workers using the browser standard:

```ts
const worker = new Worker(
  new URL("@/lib/worker/executor.worker.ts", import.meta.url),
  { type: "module" },
);
```

- **Lifecycle & Pooling:** A singleton worker instance is maintained in the client application and reused across consecutive user runs to avoid worker initialization overhead (~10-25ms).
- **Authoritative Watchdog Timer:**
  - Before calling `worker.postMessage({ type: 'EXECUTE', ... })`, the main thread initiates a `watchdogTimer = setTimeout(..., 2000)`.
  - If the worker returns `{ type: 'EXECUTION_RESULT', ... }` before 2000ms, the timer is cleared.
  - If the timer fires, the main thread immediately invokes `worker.terminate()`, updates the Zustand `useExecutionStore` with a `TimeLimitExceeded` error, and instantiates a clean replacement worker.

```
Main Thread (useExecutionStore)
    │
    ├─ 1. Start Watchdog (2000ms)
    ├─ 2. postMessage({ code, problemId, testCase, input })
    ▼
[Web Worker: executor.worker.ts]
    ├─ 3. Babel Transpile (TS -> JS)
    ├─ 4. Babel AST Transform (inject __trace)
    ├─ 5. Proxy ListNode instances
    ├─ 6. Execute inside new Function()
    ├─ 7. Record Frame[] snapshots (MAX_FRAMES = 1000)
    ▼
    └─ postMessage({ type: 'EXECUTION_RESULT', frames, output, error, executionTimeMs })
```

---

### 2. `@babel/standalone` Bundling & Transpilation in Next.js Turbopack

#### Bundle Strategy

- **Constraint:** `@babel/standalone` is ~2.5MB and must never be bundled into the main thread chunks (per `GEMINI.md`).
- **Worker Dynamic Import:** Inside the Web Worker (`executor.worker.ts`), `@babel/standalone` is imported dynamically or loaded via static script:
  ```ts
  import * as Babel from "@babel/standalone";
  ```
  Turbopack splits this import into the dedicated worker bundle chunk. The main thread client bundles (`page.js`, `layout.js`) remain lean and unaffected.
- **Transpilation Pipeline:**
  1. **Syntax & Types:** Strips TypeScript type annotations using Babel preset `@babel/preset-typescript`.
  2. **AlgoTrace Instrumentation Plugin:** Custom visitor traverses the AST:
     - `Statement`: Injects `__trace.line(loc.start.line)`.
     - `VariableDeclaration` & `AssignmentExpression`: Wraps values with `__trace.setVar('name', value, line)`.
     - `WhileStatement` / `ForStatement` / `IfStatement`: Evaluates loop test conditions with `__trace.test(test, line)`.
     - `ReturnStatement`: Injects `return __trace.returnVal(arg, line)`.

---

### 3. AST Instrumentation Architecture

#### Dynamic Wrapper Invocation

User code often defines a function signature such as:

```ts
function hasCycle(head: ListNode | null): boolean {
  let slow = head;
  let fast = head;
  while (fast !== null && fast.next !== null) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) return true;
  }
  return false;
}
```

The Babel transformer transforms and wraps this into an immediately invocable execution script:

```js
(function (head, __trace) {
  __trace.init();
  let slow = __trace.setVar("slow", head, 2);
  let fast = __trace.setVar("fast", head, 3);
  while (__trace.line(4) && fast !== null && fast.next !== null) {
    __trace.line(5);
    slow = __trace.setVar("slow", slow.next, 5);
    __trace.line(6);
    fast = __trace.setVar("fast", fast.next.next, 6);
    __trace.line(7);
    if (slow === fast) {
      return __trace.returnVal(true, 7);
    }
  }
  __trace.line(9);
  return __trace.returnVal(false, 9);
});
```

---

### 4. `ListNode` Proxy Interception & Object Graph Snapshotting

#### Proxy Handler Design

To intercept property modifications and track node references:

```ts
const PROXY_TAG = Symbol("isProxyNode");
const NODE_ID_KEY = Symbol("nodeId");

export function createNodeProxy(
  node: ListNode,
  tracker: ExecutionTracker,
): ListNode {
  const handler: ProxyHandler<ListNode> = {
    get(target, prop, receiver) {
      if (prop === PROXY_TAG) return true;
      if (prop === NODE_ID_KEY) return (target as any).__id;
      return Reflect.get(target, prop, receiver);
    },
    set(target, prop, value, receiver) {
      if (prop === "next") {
        const targetId = (target as any).__id;
        const nextId = value && value[PROXY_TAG] ? value[NODE_ID_KEY] : null;
        tracker.recordMutation(targetId, nextId);
      }
      return Reflect.set(target, prop, value, receiver);
    },
  };
  return new Proxy(node, handler);
}
```

- Each initial node created by `buildInput` is assigned a unique deterministic ID (`node_0`, `node_1`, `node_2`, etc.).
- When `node.next = ...` executes, the Proxy intercepts the assignment and calls `tracker.recordMutation(targetId, nextId)`.
- If cyclic assignment occurs (`tail.next = head`), the Proxy correctly points `nextId` to the target cycle node ID (`node_1`), reflecting accurately in the snapshot.

---

### 5. Full Snapshot Storage & State Immutability

#### Strict Full Snapshots Contract

In accordance with `GEMINI.md` and `03-CONTEXT.md`:

- Each frame contains:
  ```ts
  export interface Frame {
    step: number;
    line: number;
    event: "init" | "line" | "mutation" | "pointer" | "return" | "error";
    nodes: Record<string, NodeData>;
    pointers: Record<string, string | null>;
    variables: Record<string, unknown>;
    message?: string;
    error?: { message: string; line?: number; stack?: string };
  }
  ```
- **Snapshots Map:** `nodes` is an immutable clone:
  ```ts
  const snapshotNodes: Record<string, NodeData> = {};
  for (const [id, data] of Object.entries(this.currentNodes)) {
    snapshotNodes[id] = { ...data };
  }
  ```
- **O(1) Access:** The visualizer canvas in Phase 4 can look up `frame.nodes[nodeId]` in O(1) time with zero delta recomputation.
- **Safety Cutoff:** If `this.frames.length >= 1000`, the tracker stops immediately and records a `StepLimitExceeded` error frame.

---

### 6. Batch Testcase Execution & Result Tab Reporting

#### Batch Execution Protocol

When the user clicks "Run":

1. **Active Testcase Trajectory:** The runner compiles the user code once, then executes against the currently selected testcase tab to generate the full `Frame[]` history.
2. **Validation of All Cases:** The runner executes the remaining testcases against the compiled function to evaluate pass/fail output without recording intermediate visual frames (saving memory and CPU).
3. **Execution Summary Card:**
   - Active Case Status: `Accepted` or `Wrong Answer` (Actual vs Expected)
   - Frame Count: `42 steps recorded`
   - Execution Time: `14ms`
   - Total Test Cases: `3/3 passed`
   - DevTools Output: Full `Frame[]` array logged via `console.log('[AlgoTrace Execution Frames]:', frames)`.

---

## Validation Architecture

### 1. Test Harness & Framework

- **Test Runner:** `bun test`
- **Unit & Integration Test Suites:**
  - `src/lib/worker/__tests__/ast-transformer.test.ts`: Validates TypeScript stripping, statement tracking, and pointer variable instrumentation.
  - `src/lib/worker/__tests__/proxy-tracker.test.ts`: Validates `ListNode` Proxy mutation capture, cyclic references, and full snapshot cloning.
  - `src/lib/worker/__tests__/execution-engine.test.ts`: End-to-end execution of `linked-list-cycle`, `middle-of-the-linked-list`, and `reorder-list` solutions.
  - `src/lib/worker/__tests__/limits-and-errors.test.ts`: Validates 1000-frame cutoff on `while(true)`, null-pointer exception translation, and watchdog termination.

### 2. Success Criteria Verification Matrix

| Criteria                                  | Requirement        | Verification Method                                           |
| ----------------------------------------- | ------------------ | ------------------------------------------------------------- |
| User code executes in Web Worker          | EXEC-01            | Main thread postMessage dispatch; zero main thread blocking   |
| ListNode Proxy intercepts .next           | EXEC-02            | `mutation` event frame generated with updated `nextId`        |
| AST instrumented with __trace             | EXEC-03            | Ast transformer unit tests checking line and setVar calls     |
| 1000-frame limit enforced                 | EXEC-04            | Infinite loop test stops at frame 1000 with StepLimitExceeded |
| 2000ms watchdog terminates worker         | EXEC-05            | Worker termination unit test with simulated CPU lock          |
| Worker returns { frames, output, error }  | EXEC-06            | postMessage payload verification                              |
| Standard Frame schema with Full Snapshots | FRAME-01, FRAME-02 | Schema validation checking Record<string, NodeData>           |
| Friendly runtime error translation        | ERR-01             | Null pointer test checking message translation & line mapping |

---

## Pitfalls & Mitigations

| Pitfall                                                           | Impact                                                   | Mitigation                                                                                                                   |
| ----------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Main thread UI freezing during Babel compile                      | Editor stutters on "Run" click                           | Move Babel transformation entirely inside the Web Worker                                                                     |
| Memory bloat from storing 1000 full snapshots                     | Browser tab crashes on large runs                        | Store minimal `NodeData` shapes (`{ id, value, nextId }`) rather than full DOM elements; 1000 frames of 10 nodes takes < 2MB |
| Infinite loops blocking Web Worker thread                         | Worker cannot process postMessage or stop at 1000 frames | Main-thread authoritative `setTimeout(2000)` watchdog terminates the worker thread unconditionally                           |
| Next.js Turbopack bundling collisions                             | Worker cannot import Babel or resolve types              | Use native ES module worker with standard `new URL(..., import.meta.url)` syntax                                             |
| Destructuring or multiple declarations (`let a = head, b = curr`) | AST transformer misses pointer assignment                | Handle `VariableDeclaration` with multiple declarators and `AssignmentExpression` sequences                                  |

---

## Plan Structure Recommendation

Phase 3 should be broken into 3 clean, executable plans:

1. **Plan 01 — AST Instrumentation & Proxy Tracker (`src/lib/instrumentation/` & `src/lib/tracker/`)**:
   - Babel plugin for line & variable tracking.
   - `ListNode` Proxy wrapper & `ExecutionTracker` recording full snapshots (`Frame[]`).
   - Unit tests for AST transform and Proxy mutations.
2. **Plan 02 — Web Worker Sandbox & Watchdog (`src/lib/worker/`)**:
   - Worker implementation (`executor.worker.ts`) with dynamic Babel loading.
   - Main thread execution client (`executor-client.ts`) with 2000ms watchdog and worker pooling/lifecycle.
   - Error mapping & friendly message translation.
3. **Plan 03 — Workspace Integration & Result Tab UX (`src/lib/store/` & UI)**:
   - Integrate with `useExecutionStore` and Navbar "Run" button (<kbd>Ctrl+Enter</kbd>).
   - Rebuild Result tab in `LinkedListVisualizer.tsx` to display test status, frame metrics, and batch testcase validation.
   - Log `Frame[]` to console.
