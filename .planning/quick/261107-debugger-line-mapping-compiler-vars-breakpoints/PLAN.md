# Quick Task 109: Debugger Line Mapping, Compiler Variables Filtering & Zero-Breakpoint Guard

## Goal
Resolve Babel AST line mapping on leading comments, block compiler/internal variables (like `_temp3`) from leaking into scope tracking and inline evaluation, and enforce the zero-breakpoint guard on non-visualizable problems.

## Changes Required

### 1. Babel Transformer (`src/lib/instrumentation/babel-transformer.ts`)
- **Fix Line 1 Comment Injection**:
  - In `Function(path)` visitor, locate the first actual statement node inside the function body (`path.node.body.body`).
  - Extract `firstStmtLine = firstStmt.loc.start.line`.
  - If the function body has no valid statements, skip injecting `entryLineStmt` and `paramStmts`.
  - If a valid statement line is found, use `firstStmtLine` for `entryLineStmt` and `paramStmts` instead of the function declaration's `loc.start.line` (which maps to leading comments/JSDoc on line 1).
- **Filter Out Compiler Variables in AST Transformer**:
  - In `resolveMemberChain`: if `node.name.startsWith("_")`, return `null`.
  - In `VariableDeclarator`: if `varName.startsWith("_")`, return early (do not wrap in `__trace.setVar`).
  - In `AssignmentExpression`: if `varName.startsWith("_")`, return early (do not wrap in `__trace.setVar`).
  - In `UpdateExpression`: if `varName.startsWith("_")`, return early.
  - In `Function(path)` parameter tracing: skip parameters where `pName.startsWith("_")`.

### 2. Runtime Execution Tracker (`src/lib/tracker/execution-tracker.ts`)
- **Filter Out Compiler Variables**:
  - In `setVar`: if `typeof value === "function" || (typeof name === "string" && name.startsWith("_"))`, return `value` immediately without recording steps, inline evaluation, or variables.
  - In `resolveInlineEvaluation`:
    - Skip `pending.assignedVar` if `name.startsWith("_")`.
    - Skip getters whose `targetName.startsWith("_")`.
    - Skip `currentPointers` and `currentVariables` if name starts with `_`.
  - In `snapshotVariables`: skip keys where `k.startsWith("_")`.
- **Enforce Breakpoint-Specific Frame Yielding**:
  - In `maybePushFrame`: when `this.breakpoints.length > 0`, if `!this.breakpoints.includes(lineNum)` and `event !== "error"`, return `false` (do not emit frames for non-breakpoint lines).

### 3. Enforce Breakpoints UI Guard
- **Execution Store (`src/lib/store/execution-store.ts`)**:
  - In `triggerDebug` and `runDebug`:
    - Check if problem is non-visualizable (`isVisualizable === false` or `visualizerConfig.type === "code-only"`).
    - If non-visualizable and `breakpoints.length === 0`:
      - Dispatch `"algotrace:breakpoint-warning"` event with message `"Please apply at least one breakpoint to debug this code."`.
      - Return immediately without dispatching to Web Worker.
- **UI Components**:
  - In `WorkspaceNavbar.tsx`:
    - In `handleDebugClick`: check non-visualizable and `breakpoints.length === 0`. If true, set `breakpointToastMessage("Please apply at least one breakpoint to debug this code.")` and abort.
    - Listen to `"algotrace:breakpoint-warning"` event.
    - Render `<Toast>` for `breakpointToastMessage`.
  - In `StandardExecutionPanel.tsx`:
    - Listen to `"algotrace:breakpoint-warning"` and render `<Toast>` for inline warning.
    - If non-visualizable and `breakpoints.length === 0`, do not open `TimeTravelPlayer`.

### 4. Verification & Tests
- Add unit tests for:
  - Function with leading JSDoc comments does not emit line 1 trace.
  - Variables starting with `_` (e.g., `_temp`, `_temp3`) are filtered from scope and inline evaluation.
  - Zero-breakpoint guard halts debug execution on non-visualizable problem and dispatches toast.
  - Breakpoint execution only yields frames for the specified breakpoint lines.
- Run `bun test` across the entire test suite.

