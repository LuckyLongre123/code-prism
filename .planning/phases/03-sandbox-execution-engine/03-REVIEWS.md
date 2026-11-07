---
phase: 3
reviewers: [gemini]
reviewed_at: 2026-10-19T13:12:30+05:30
plans_reviewed: [03-01-PLAN.md, 03-02-PLAN.md, 03-03-PLAN.md]
---

# Cross-AI Plan Review — Phase 3: Sandbox Execution Engine

## Gemini Review

### 1. Summary

The plans for Phase 3 are well-architected, highly focused, and strictly aligned with the architectural constraints established in `ROADMAP.md` and `PROJECT.md`. The design appropriately separates concerns: AST instrumentation and proxy tracking are decoupled in Plan 03-01, worker lifecycle and supervisor watchdog management are isolated in Plan 03-02, and UI integration and feedback are handled in Plan 03-03. Offloading `@babel/standalone` to the Web Worker keeps the main UI thread performant, and maintaining full O(1) snapshots per frame avoids delta-drift during time-travel debugging. However, there are critical edge cases regarding proxy serialization over `postMessage`, AST expression evaluation, and cross-browser error translation that need to be addressed before execution.

---

### 2. Strengths

- **AST Compilation Offloaded to Worker (D-09):** Dynamically importing `@babel/standalone` inside the Web Worker prevents main-thread jank during code parsing and transpilation.
- **Full Snapshots with Hard Frame Caps (D-03, EXEC-04):** Capturing full `Record<string, NodeData>` snapshots rather than deltas guarantees O(1) random-access scrubbing for the visualizer while the 1,000-frame cutoff prevents memory explosion.
- **Two-Tier Timeout & Loop Protection (EXEC-04, EXEC-05, D-08):** In-worker step counting (`MAX_FRAMES = 1000`) catches standard infinite pointer loops, while the authoritative main-thread `setTimeout(2000ms)` watchdog with `worker.terminate()` guarantees termination of CPU-bound infinite loops (e.g., `while(true) {}` with no statement yield).
- **Extensible Tracker Abstractions (D-04):** Factoring out `NodeTracker` and `ProxyHandlerFactory` prepares the codebase cleanly for future tree and graph visualizer extensions without rewriting execution orchestration.
- **Non-Destructive Batch Validation (D-06):** Running batch testcases alongside the tracked active testcase gives users standard LeetCode feedback without generating massive frame arrays for non-active testcases.

---

### 3. Concerns & Potential Pitfalls

#### **HIGH SEVERITY**

- **`postMessage` / `DataCloneError` on Proxy Objects:**
  - _Issue:_ The HTML5 Structured Clone Algorithm (used by `postMessage` and `structuredClone`) throws a `DataCloneError` when attempting to clone a `Proxy` object.
  - _Risk:_ If `variables` or `pointers` in a `Frame` store references to the raw `ListNode` Proxy instance rather than extracted primitive representations (e.g., node IDs or unwrapped primitive values), `self.postMessage({ frames, ... })` will throw a fatal unhandled exception at the end of execution.
  - _Mitigation:_ The `ExecutionTracker` must sanitize and unwrap all variables and pointer references into plain serializable values (e.g., mapping `ListNode` Proxies to their target `node.id` or primitive values) before writing them to a `Frame`.

- **Babel Condition Instrumentation Falsy Pitfall (`&&` vs. Sequence Operator):**
  - _Issue:_ Task 2 in Plan 03-01 mentions wrapping loop/if conditions with `(__trace.line(line) && condition)`.
  - _Risk:_ In JavaScript, if `__trace.line(line)` returns `undefined` (or any falsy value), `__trace.line(line) && condition` evaluates to `undefined`. This causes `while (condition)` or `if (condition)` to terminate immediately without evaluating `condition`. Even if it returns `true`, truthiness coercions can cause subtle bugs with non-boolean test expressions.
  - _Mitigation:_ Use a JavaScript **Sequence Expression** (comma operator) in AST transforms: `(__trace.line(line), condition)`. A sequence expression guarantees that `__trace.line` is evaluated for side effects, its return value is discarded, and the exact result/type of `condition` is preserved.

#### **MEDIUM SEVERITY**

- **Cross-Browser Error Message Divergence in `error-translator.ts`:**
  - _Issue:_ Plan 03-02 relies on translating `TypeError: Cannot read properties of null (reading 'next')`.
  - _Risk:_ This exact string is V8-specific (Chrome/Edge/Node). Firefox throws `"head is null"` or `"head is undefined"`, and Safari (JavaScriptCore) throws `"'null' is not an object (evaluating 'head.next')"`. If regex patterns are overly specific to V8, users on Firefox or Safari will receive raw, unparsed errors.
  - _Mitigation:_ Ensure regex matchers in `error-translator.ts` normalize across V8, SpiderMonkey, and JavaScriptCore null-property errors.

- **State Contamination Across Batch Testcase Runs:**
  - _Issue:_ Problem testcases often pass linked lists into the solution function. Linked list algorithms commonly mutate the list in place (e.g., `reverseList`, `reorderList`).
  - _Risk:_ If testcase inputs are instantiated once and passed across multiple test runs, mutations from testcase 1 will corrupt the input for testcase 2.
  - _Mitigation:_ Ensure `buildInput()` produces freshly instantiated, deep-copied data structures for each testcase run.

- **Worker Recreation Cold-Start Overhead:**
  - _Issue:_ On normal runs, the worker is reused (keeping Babel warm). When a worker is terminated by the 2000ms watchdog, a new worker is instantiated.
  - _Risk:_ The first execution on the new worker must re-fetch and re-parse the `@babel/standalone` chunk (~2MB+), which may take several hundred milliseconds and cause an apparent delay on the subsequent run.
  - _Mitigation:_ Verify that worker scripts are served with appropriate caching headers and that the UI maintains a loading spinner until Babel is ready.

#### **LOW SEVERITY**

- **User Identifier Collision with `__trace`:**
  - _Risk:_ If a user declares a variable or parameter named `__trace`, it will shadow the execution harness tracker.
  - _Mitigation:_ Use an unforgeable or mangled symbol/variable name (e.g., `__algomete_trace__`) and validate that user code AST does not re-declare it.

---

### 4. Suggestions & Actionable Improvements

1. **Serialize Pointers as IDs Only:** In `src/lib/tracker/execution-tracker.ts`, ensure `Frame['pointers']` is typed strictly as `Record<string, string | null>` (pointer variable name to `node.id`), and `Frame['variables']` only contains JSON-safe primitives (`string | number | boolean | null`). Never let raw `Proxy` or `ListNode` objects enter the `Frame` object.
2. **Standardize AST Sequence Wrappers:** When implementing `src/lib/instrumentation/babel-transformer.ts`, construct loop/if test hooks using `t.sequenceExpression([t.callExpression(...), originalCondition])`.
3. **No-Op Mode for Batch Validation:** In `executor.worker.ts`, disable frame snapshotting when running non-active testcases in the batch run. Run them with a lightweight tracker or dummy proxy to avoid recording unneeded frames and wasting worker heap.
4. **Keyboard Shortcut Accessibility:** Ensure `Ctrl+Enter` / `Cmd+Enter` inside Monaco captures the command via `monaco.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, ...)` so it works regardless of whether the Monaco editor pane or the outer window has focus.

---

### 5. Risk Assessment

- **Overall Risk Level:** **LOW-TO-MEDIUM**
- **Justification:** The project has well-defined boundaries and strict constraints. The primary technical risks lie in the AST condition wrapper logic and structured clone serialization of Proxies across the Web Worker boundary. Both are easily prevented with the mitigations outlined above.

---

## Consensus Summary

### Agreed Strengths

- **Worker-Side Compilation:** Moving Babel transpilation completely inside the worker chunk keeps the main thread responsive.
- **Strict O(1) Snapshots:** Storing full immutable `Record<string, NodeData>` snapshots guarantees zero state drift and O(1) scrub performance for the upcoming visualizer time-travel player (Phase 4).
- **Two-Tier Watchdog & Step Limits:** Enforcing both an in-worker 1,000-frame cutoff and a main-thread 2,000ms `setTimeout` termination provides airtight defense against browser tab lockups.
- **Batch Evaluation with Single-Case Visual Tracking:** Batch execution delivers comprehensive pass/fail status across all test cases while recording full step frames only for the selected case, conserving worker memory.

### Key Concerns (High Priority)

1. **`DataCloneError` on Proxy Objects (`postMessage`):** Structured clone will fail if `ListNode` Proxy instances are placed inside `Frame['variables']` or `Frame['pointers']`. Sanitizing values into IDs and serializable primitives is essential.
2. **AST Condition Hook Operator:** Replacing logical `&&` with sequence expressions (`t.sequenceExpression([__trace.line(n), condition])`) prevents falsy condition evaluation bugs and preserves original condition types.
3. **Cross-Browser Null Pointer Matching:** Generalizing error message regexes in `error-translator.ts` to accommodate V8, SpiderMonkey (Firefox), and JavaScriptCore (WebKit/Safari).
