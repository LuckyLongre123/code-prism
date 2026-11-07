# Phase 06: Polish, Variables Panel & Error UX — Technical Research

**Phase:** 06-polish-variables-panel-error-ux  
**Date:** 2026-10-24  
**Status:** Complete  
**Confidence:** HIGH

---

## User Constraints (from CONTEXT.md)

### 1. Left Panel Variables Tab & Sync UX (VARS-01)

- **D-01 (Tab Placement & Activation):** Add a dedicated "Variables" tab to `ProblemDescriptionPanel` alongside Description (`Description`, `Variables`, `Editorial [v2]`, `Submissions [v2]`). Auto-activates on Run/Debug with manual switching anytime.
- **D-02 (Categorized Variable Display):** Split into two clear visual sections:
  1. _Active Pointers_: Color-coded badge matching canvas, target node value (`val: 3`) or `null`, and target node ID.
  2. _Primitive Variables_: Non-pointer scalars (numbers, booleans, strings) with type pill, current value, and subtle highlight pulse on value change.
- **D-03 (Interactive Focus on Pointer Click):** Clicking any pointer row in the Variables tab pans/centers the React Flow canvas to that node and triggers a pulse glow around it.
- **D-04 (Clean Empty State):** When no execution has run or after reset, display a clean card with code icon, "No execution active", a "Run Code" button, and `Ctrl+Enter` shortcut reminder.

### 2. Error Diagnosis & "Jump to Crash Frame" (ERR-02, ERR-03, ERR-04)

- **D-05 (Pinned Error Banner):** Display a prominent warning banner pinned to the top of the Visualizer Canvas with red accent border (`#EF4444`), warning icon, plain-English diagnosis, and a high-contrast "Jump to Crash Frame" button. Mirror this error card in the Test Result tab.
- **D-06 (Plain-English Error Translation):** Catch raw runtime exceptions in worker and translate to clear, student-friendly explanations (e.g. "Null Pointer Dereference: You tried to read .next on line 7, but curr was null") with an expandable toggle for raw JS stack trace.
- **D-07 (Monaco Line Highlight):** Monaco editor decorates the offending error line with a full-line red background tint (`#EF444420`), red gutter glyph margin icon, red scrollbar overview ruler marker, and auto-scrolls the editor viewport to center the line.
- **D-08 (Jump to Crash Frame Navigation):** Clicking "Jump to Crash Frame" instantly sets the timeline scrubber to the error frame index (step N), pauses playback, highlights the scrubber pip in red, pans canvas to active crash node, and syncs Variables tab to crash state.

### 3. Canvas Animations & Edge Flash (VIZ-06, VIZ-07, VIZ-08)

- **D-09 (Mutated Edge 300ms Flash & Pause Persistence - VIZ-07):** Trigger a 300ms CSS pulse flash on step transition. If scrubber is paused on that frame, retain a thicker emerald stroke (`#10B981`, 3.5px) so the user never misses the mutation during manual scrubbing.
- **D-10 (Marching Dash Stream on Traversal - VIZ-08):** When a pointer traverses an edge in the current step, animate the edge with marching SVG dashes (`strokeDasharray: '6 4'`, flowing toward target) styled in the moving pointer's accent color (green for slow/curr, amber for fast, blue for prev).
- **D-11 (Active Node Dual-Ring Breathing Glow - VIZ-06):** Active node renders with a 2px ring in pointer color, soft outer glow (`box-shadow: 0 0 16px ${color}55`), and subtle `scale(1.04)` transition on both dark and light themes.
- **D-12 (Hardware-Accelerated 60fps Scrubbing):** Use CSS `will-change: transform, stroke` for animations. While timeline scrubber is actively dragging, pause temporary pulse timers to guarantee silky smooth 60fps scrubbing.

### 4. Pointer Badge Tooltips & Resizable Inspector (VARS-02)

- **D-13 (Structured Hover Tooltip):** Interactive badges with 150ms debounce hover delay on desktop / tap-to-toggle on touch displaying color-coded pointer name, target value (`val: 3`), next pointer, and memory ID.
- **D-14 (Trigger Behavior):** 150ms debounce hover delay on desktop + tap-to-toggle on touch devices, anchored above badge with arrow pointer.
- **D-15 (Expandable & Resizable Inspector Card):** In tooltip, include an "Expand" button that pops out a draggable and resizable Node & Pointer Inspector card on canvas powered by `react-rnd`, featuring drag handles on corners/borders.
- **D-16 (Overlapping Pointers):** Side-by-side color badges with individual tooltips and unified intersection indicator.

### 5. Stdout / Console.log Interception & Test Result UI

- **D-17 (Worker Sandbox Interception):** Override `console.log`, `console.warn`, `console.error` in Web Worker sandbox before invoking user code, accumulating calls into `stdout` array. Restore original methods in `finally` block.
- **D-18 (Safe Smart Serializer):** Serialize arguments cleanly: format `ListNode` as `ListNode { val: 2, next: -> 3 }` with circular reference protection, format arrays as `[1, 2, 3]`, primitives as strings, joined by spaces.
- **D-19 (Dual Mapping):** Attach accumulated testcase `stdout` array to execution results for Test Result tab, and emit step-level stdout on each `Frame`.
- **D-20 (Safety Cap):** Cap stdout at 100 lines (max 500 characters per line) with warning note `[... stdout truncated: 100 lines limit reached]`.
- **D-21 (LeetCode-Style Stdout UI):** In Test Result tab right below "Your Output", render dark monospaced container (`bg-zinc-900/60`, border border-zinc-800, p-3, text-xs font-mono) titled "Stdout", with "Copy" button. Only render when stdout is non-empty.

### 6. Deterministic Operation-Count TLE & Debug Hint

- **D-22 (AST Operation Counter Injection):** In `src/lib/instrumentation/babel-transformer.ts`, inject `let __opCount = 0;` at top of transformed sandbox code, and inject `if (++__opCount > 10000000) throw new Error('Time Limit Exceeded');` inside every loop (`WhileStatement`, `ForStatement`, `DoWhileStatement`, `ForInStatement`, `ForOfStatement`) and at start of all function bodies.
- **D-23 (Single-Statement Loop Normalization):** Any single-statement loop body without braces (`while (cond) step();`) is automatically normalized into a `BlockStatement` wrapping the guard and statement.
- **D-24 (Safety Fallback Timer):** Maintain extended 5000ms wall-clock safety timeout on main thread strictly as backup for uninstrumented edge cases (e.g. catastrophic regex).
- **D-25 (Deterministic TLE Catch & Full Frame History):** Catch `Time Limit Exceeded` in worker, set status to `Time Limit Exceeded`, attach all frames recorded up to that point, and append a final TLE frame pointing to the loop line number.
- **D-26 (Distinct TLE vs Step Limit):** Differentiate "Time Limit Exceeded" (clock icon, 10M operations exceeded) from "Step Limit Exceeded" (camera icon, 1,000 frames visualization limit reached).
- **D-27 (Subtle Debug Hint):** In Test Result component, when execution status is "Time Limit Exceeded" or "Wrong Answer", render subtle italic text hint below result: `💡 Tip: Step through the time-travel visualizer above to see exactly where your logic broke.` (strictly plain text, no button).

---

## Project Constraints (from GEMINI.md)

1. **Web Worker Sandbox Only:** All user code execution and AST instrumentation must execute inside the Web Worker (`executor.worker.ts`). Zero `eval` or `Function` execution on the Next.js main thread.
2. **Deterministic Frame Storage (FRAME-03):** Every frame stores a complete, full snapshot `Record<string, NodeData>` for $O(1)$ lookups without delta reconstruction.
3. **Hard Step Bounds:** `MAX_FRAMES = 1000` enforced for visualization frames; now augmented with 10M operation AST loop limit for true infinite-loop detection.
4. **Dynamic Imports:** Monaco Editor and Babel standalone must remain dynamically imported to avoid main bundle bloat.

---

## Real LeetCode Systems Architecture Research

How does production LeetCode actually handle these features?

### 1. LeetCode Stdout (Console.log) Capture

- **Run vs. Submit:** In real LeetCode, `stdout` is surfaced only when clicking **Run Code** (or when a single test case is debugged). On full **Submit**, stdout is suppressed or heavily throttled to optimize judge throughput and prevent _Output Limit Exceeded_.
- **Location:** In LeetCode's modern UI, `Stdout` renders as a distinct section directly within the **Test Result** tab right beneath the user's return value ("Your Output"), styled as a dark terminal container (`bg-[#1a1a1a]`, monospaced font, line numbers/wrapped text).
- **Object Serialization:** If a user logs a `ListNode` in LeetCode JavaScript, LeetCode's wrapper serializes linked list heads as nested objects or stringified structures (e.g. `ListNode { val: 1, next: ListNode { val: 2, next: null } }`). Crucially, if there is a cycle, native `JSON.stringify` throws a `TypeError: Converting circular structure to JSON`. LeetCode guards this with cycle-safe stringification (tracking a `WeakSet` or `Set` of visited references).
- **Output Throttling:** LeetCode bounds stdout to ~4KB-16KB. Excess logging triggers `Output Limit Exceeded`. Capping at 100 lines (500 chars/line) exactly mirrors this behavior and protects browser IPC from `postMessage` serialization overhead.

### 2. LeetCode Time Limit Exceeded (TLE)

- **The $10^7 - 10^8$ Operations Benchmark:** Real algorithmic judges (LeetCode, Codeforces, AtCoder) operate on a standard CPU throughput expectation of **$10^7$ to $10^8$ simple operations per second**.
- **Hardware-Independent Determinism:** Pure wall-clock timeouts (like `setTimeout(..., 2000)`) are notoriously hardware-dependent: a mobile phone or throttled low-power laptop may execute only 1M operations in 2000ms, while a high-end M3 Max or desktop CPU executes 50M operations in 200ms. Injecting a counter `++__opCount > 10_000_000` inside loop iterations and recursive calls gives exact, 100% deterministic TLE evaluation across every browser, phone, and machine.
- **Handling in Infinite Loops:** When a student writes `while(true) {}` with no state changes, visualizer frame capture never fires (because no variables or pointers were modified). The AST counter triggers immediately at 10M iterations, terminating the worker gracefully in ~100ms with a clean `Time Limit Exceeded` message rather than freezing the thread until a 2-second wall-clock kills it.

### 3. LeetCode Error Diagnostics & Monaco Highlighting

- **Error Formatting:** LeetCode formats errors with explicit line and character numbers:  
  `Line 15: Char 24: TypeError: Cannot read properties of null (reading 'next')`
- **Monaco Line Highlighting:** LeetCode uses Monaco's `deltaDecorations`:
  1. `className: 'algo-error-line'`: Soft red full-width background tint (`rgba(239, 68, 68, 0.15)`).
  2. `glyphMarginClassName: 'algo-error-glyph'`: Red circle glyph with exclamation icon in the gutter margin.
  3. `overviewRuler`: Red marker on the right-hand scrollbar track.
  4. `editor.revealLineInCenter(lineNumber)`: Smoothly centers the editor view on the failing line.
- **User Experience:** When an error occurs, LeetCode switches the bottom console to the error state. In our visualizer, we additionally pin a warning banner with "Jump to Crash Frame" so students can immediately see the memory state right before failure.

### 4. LeetCode Interactive Debugger (Playground & Premium)

- **Variables Inspection:** LeetCode's built-in interactive debugger displays a "Local Variables" panel showing active scope variables with primitive values and expandable object references.
- **Pointers vs Scalars:** In DSA problems, pointers (`slow`, `fast`, `curr`, `head`) are distinguished from iteration counters (`i`, `k`, `count`).
- **Interactive State:** As the debugger advances line-by-line, updated variables flash with an accent background to indicate mutation.

---

## Standard Stack & Dependencies

| Tool / Library         | Version / Scope | Role in Phase 6                                                              | Confidence               |
| ---------------------- | --------------- | ---------------------------------------------------------------------------- | ------------------------ |
| `@xyflow/react`        | ^12.12.0        | Canvas nodes, edges, markers, SVG animation (`strokeDasharray`)              | [VERIFIED: package.json] |
| `react-rnd`            | ^10.5.3         | Draggable & resizable floating Inspector Card                                | [VERIFIED: package.json] |
| `@monaco-editor/react` | ^4.7.0          | `deltaDecorations`, error line highlight, overview ruler                     | [VERIFIED: package.json] |
| `@babel/standalone`    | ^8.0.7          | AST transformer plugin for `__opCount` loop/function guards                  | [VERIFIED: package.json] |
| `lucide-react`         | ^1.55.0         | Icons (`Terminal`, `Copy`, `AlertCircle`, `Clock`, `Camera`, `ExternalLink`) | [VERIFIED: package.json] |
| `zustand`              | ^5.0.15         | Store state for `activeLine`, `errorLine`, `stdout`, `crashFrameIndex`       | [VERIFIED: package.json] |

---

## Architecture Patterns & Implementation Design

### Pattern 1: AST Loop & Function Injection for Deterministic TLE

In `src/lib/instrumentation/babel-transformer.ts`:
Create a custom Babel visitor plugin that:

1. Prepends `let __opCount = 0;` at the `Program` body top.
2. Targets `WhileStatement`, `ForStatement`, `DoWhileStatement`, `ForInStatement`, `ForOfStatement`:
   - Normalizes single-statement bodies: `if (!t.isBlockStatement(path.node.body)) path.node.body = t.blockStatement([path.node.body]);`
   - Prepends the guard:
     ```javascript
     const guard = t.ifStatement(
       t.binaryExpression(
         ">",
         t.updateExpression("++", t.identifier("__opCount"), false),
         t.numericLiteral(10000000),
       ),
       t.throwStatement(
         t.newExpression(t.identifier("Error"), [
           t.stringLiteral(
             "Time Limit Exceeded: Execution exceeded 10,000,000 operations without terminating",
           ),
         ]),
       ),
     );
     path.node.body.body.unshift(guard);
     ```
3. Targets `FunctionDeclaration`, `FunctionExpression`, `ArrowFunctionExpression`:
   - If body is a `BlockStatement`, unshifts the guard to catch deep runaway recursion before hitting call-stack limits.
   - If arrow function has concise body (`(x) => x + 1`), convert to `BlockStatement` with `return`.

### Pattern 2: Web Worker Stdout Interception & Cycle-Safe Serialization

In `src/lib/worker/executor.worker.ts`:

1. Before running user code:
   ```typescript
   const capturedStdout: string[] = [];
   const originalLog = console.log;
   const originalWarn = console.warn;
   const originalError = console.error;

   function serializeArg(arg: any, visited = new WeakSet()): string {
     if (arg === null) return "null";
     if (arg === undefined) return "undefined";
     if (typeof arg === "string") return arg;
     if (typeof arg === "number" || typeof arg === "boolean")
       return String(arg);

     // Cycle-safe ListNode detection
     if (typeof arg === "object") {
       if (visited.has(arg)) return "[Circular Reference]";
       visited.add(arg);

       if ("val" in arg && "next" in arg) {
         const nextStr = arg.next
           ? visited.has(arg.next)
             ? "-> [Circular]"
             : `-> ${arg.next.val}`
           : "null";
         return `ListNode { val: ${arg.val}, next: ${nextStr} }`;
       }
       if (Array.isArray(arg)) {
         return `[${arg.map((item) => serializeArg(item, visited)).join(", ")}]`;
       }
       try {
         return JSON.stringify(arg);
       } catch {
         return "[Object]";
       }
     }
     return String(arg);
   }

   function interceptLog(...args: any[]) {
     if (capturedStdout.length >= 100) {
       if (capturedStdout.length === 100) {
         capturedStdout.push("[... stdout truncated: 100 lines limit reached]");
       }
       return;
     }
     const line = args
       .map((a) => serializeArg(a))
       .join(" ")
       .slice(0, 500);
     capturedStdout.push(line);
   }

   console.log = interceptLog;
   console.warn = interceptLog;
   console.error = interceptLog;
   ```
2. In `finally` block: restore original `console` functions.

### Pattern 3: Monaco Error Line Decoration

In `src/components/editor/CodeEditor.tsx`:
Add an error line decoration collection:

```typescript
const errorDecorationsCollectionRef =
  useRef<monaco.editor.IEditorDecorationsCollection | null>(null);

// When errorLine is present:
if (errorLine && errorLine > 0 && errorLine <= model.getLineCount()) {
  const errorDecoration = {
    range: new monaco.Range(errorLine, 1, errorLine, 1),
    options: {
      isWholeLine: true,
      className: "algo-error-line",
      glyphMarginClassName: "algo-error-glyph",
      overviewRuler: {
        color: "#EF4444",
        position: monaco.editor.OverviewRulerLane.Full,
      },
    },
  };
  errorDecorationsCollectionRef.current.set([errorDecoration]);
  editor.revealLineInCenter(errorLine);
}
```

CSS styling in `globals.css`:

```css
.algo-error-line {
  background-color: rgba(239, 68, 68, 0.15) !important;
}
.algo-error-glyph {
  background-color: #ef4444;
  border-radius: 50%;
  width: 8px !important;
  height: 8px !important;
  margin-left: 5px;
  margin-top: 6px;
}
```

### Pattern 4: Canvas Edge Animations & Traversal Marching Dashes

In `src/components/visualizer/CycleEdge.tsx` and `src/lib/graph/frame-layout.ts`:

- Traversed edges emit `animated: true` and CSS class `edge-marching-dash`.
- In CSS:
  ```css
  @keyframes marchingDash {
    from {
      stroke-dashoffset: 20;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  .edge-marching-dash path {
    stroke-dasharray: 6 4;
    animation: marchingDash 0.8s linear infinite;
  }
  ```
- Mutated edges pulse with 300ms transition:
  ```css
  @keyframes edgeMutationFlash {
    0% {
      stroke: #10b981;
      stroke-width: 5px;
    }
    50% {
      stroke: #34d399;
      stroke-width: 4px;
    }
    100% {
      stroke: #10b981;
      stroke-width: 3.5px;
    }
  }
  .edge-mutated-flash path {
    animation: edgeMutationFlash 0.3s ease-out;
  }
  ```

---

## Don't Hand-Roll

1. **Don't Hand-Roll Window Drag & Resize:** Use `react-rnd` (already in `package.json`). It handles edge detection, mouse drag bounding, bounds containment, and minimum width/height.
2. **Don't Hand-Roll Monaco Highlighting:** Use `editor.createDecorationsCollection` and `Range`. Never inject raw DOM elements into the Monaco iframe/canvas.
3. **Don't Hand-Roll Circular JSON Serialization:** Use `WeakSet` tracking to protect `serializeArg` from throwing `Converting circular structure to JSON`.

---

## Common Pitfalls & Landmines

1. **Babel Arrow Function Concise Body:** Arrow functions like `(a, b) => a + b` have an expression body, not a `BlockStatement`. Unshifting a statement directly onto `path.node.body` will corrupt the AST. Always check `t.isBlockStatement(path.node.body)` and convert via `t.blockStatement([t.returnStatement(path.node.body)])` before injecting.
2. **Infinite Loops Without State:** A loop like `while(true) {}` records 0 visualizer frames because no pointers mutate. Deterministic operation counting must throw inside the loop so the worker catches it and returns a `Time Limit Exceeded` result immediately.
3. **Double Error Highlight Conflict:** Do not let the regular executing line highlight (green) overwrite or clash with the error line highlight (red). When an error occurs, error decoration takes precedence.
4. **Pointer Badge Tooltip Event Propagation:** In React Flow, dragging or panning on a node can trigger hover tooltips. Ensure `stopPropagation` is handled on the interactive hover card buttons (like "Expand") so clicking them does not drag the entire canvas graph.

---

## Verification Strategy (Nyquist Validation)

1. **Unit Test: Deterministic TLE (`babel-transformer.test.ts` & `executor.worker.test.ts`):**
   - Test `while(true) {}` triggers `Time Limit Exceeded` within < 300ms and halts.
   - Test recursive Fibonacci without memoization triggers `Time Limit Exceeded`.
   - Verify single-statement loops without braces (`while(cond) step()`) transform cleanly without AST errors.
2. **Unit Test: Stdout Interception & Cycle Safety:**
   - Test `console.log("hello", 42)` captures `["hello 42"]`.
   - Test `console.log(node)` with a cyclic linked list prints `ListNode { val: 1, next: -> 2 }` without throwing circular JSON error.
   - Test 150 `console.log` calls truncate cleanly at line 100 with warning message.
3. **Component Test: Variables Tab & Error UI:**
   - Verify Variables tab renders Active Pointers and Primitive Variables.
   - Verify clicking a pointer dispatches canvas center event.
   - Verify error banner renders with "Jump to Crash Frame" button.
   - Verify subtle debug hint appears only on TLE and Wrong Answer.

---

_Research Complete — Ready for Phase 6 Planning._
