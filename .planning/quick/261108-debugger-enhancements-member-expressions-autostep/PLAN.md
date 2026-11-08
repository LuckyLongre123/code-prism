# Quick Task 112: Capture MemberExpressions, Truncate Inline Display & Dual-Mode Auto-Stepping

## Goals
1. **Capture Array/Member Expressions (Babel Transformer)**:
   - Update `resolveMemberChain` in `babel-transformer.ts` to support computed member expressions (e.g. `nums[i]`, `arr[left]`, `nums[0]`).
   - Enhance `walk` inside `extractWatchTargets` to recurse into `CallExpression.arguments`, `MemberExpression` object/property, and nested expressions.
   - Update `chainToAst` in `babel-transformer.ts` to parse dot and bracket accessors into valid Babel AST expressions (`t.memberExpression` with `computed: true`) for getter thunks.
   - Support getters in `ReturnStatement` (`returnVal(arg, line, getters)`).

2. **Truncate Inline Evaluation Display (UI & Engine)**:
   - In `execution-tracker.ts`: truncate formatted pairs if more than 3 variables to display first 3 and append `, ...]`.
   - In `CodeEditor.tsx` and `FloatingCodePanel.tsx`: provide a formatting helper `formatInlineEvaluationDisplay(inlineEval)` that converts the variables map to an array; if length > 3, slice the first 3 and append `, ...]`.

3. **Smart Auto-Stepping Fallback (Execution Engine & AST)**:
   - Remove the strict zero-breakpoint block and warning toast from `execution-store.ts` (`triggerDebug` and `runDebug`) and `WorkspaceNavbar.tsx`.
   - Implement Dual Mode Tracking:
     - **Mode A (Breakpoints Exist)**: If `breakpoints.length > 0`, only yield frames for lines matching active breakpoints.
     - **Mode B (Zero Breakpoints - Auto-Step)**: If `breakpoints.length === 0`, automatically yield a frame for every significant statement in the main function block (`VariableDeclaration`, `ExpressionStatement`, `IfStatement`, `ForStatement`, `WhileStatement`, `DoWhileStatement`, `ReturnStatement`).
     - **Function Call Step-Over**: In Auto-Step mode, mark secondary functions and external callbacks with `__algoTraceSkipped = true` so they execute natively without generating inner frames, capturing their return values directly in the caller's scope.
   - Update `executor.worker.ts` to pass `request.breakpoints` to `transformUserCode`.
   - Update `ExecutionTracker` to emit line frames on statement execution when `breakpoints.length === 0` and prevent frame dropping in Auto-Step mode.

4. **Testing & Quality Assurance**:
   - Add unit tests for `MemberExpression` capture (e.g., `nums[i]`, `arr[left]`).
   - Add unit tests for inline variable display truncation (> 3 variables).
   - Add unit tests for Dual Mode tracking: Auto-Step when 0 breakpoints vs strictly breakpoint lines when breakpoints exist, including secondary function step-over.
   - Run `bun test` across entire test suite.
   - Run `tsc --noEmit`, `npx eslint src --fix`, and `npx prettier --write .`.

