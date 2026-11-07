# Quick Task 110: Fix AST Tracker Handling of Anonymous Callbacks in Array Methods

## Goal
Resolve execution frame freezing on Line 1 caused by anonymous callbacks inside higher-order array methods (such as `reduce`, `map`, `filter`, `forEach`, `some`, `every`, `find`, `findIndex`, `findLast`, `findLastIndex`, `flatMap`, `sort`). Treat simple callbacks as atomic operations without generating noisy execution frames (Choice A), and ensure any instrumented arrow function or callback correctly captures accurate line numbers and meaningful names (`callback(reduce)`) instead of `<anonymous>` or line 1 (Choice B).

## Analysis of Root Cause
1. **Concise Arrow Body ReturnStatement Missing `.loc`**:
   - When concise arrow functions like `(acc, num) => acc + num` are converted to `{ return acc + num; }`, `t.returnStatement(...)` is created without a `.loc`.
   - `getLine(returnStmt)` falls back to line `1`.
   - `ReturnStatement` visitor instruments `return __trace.returnVal(..., 1)`.
   - During `nums.reduce(...)`, every element iteration triggers `__trace.returnVal(..., 1)` which calls `__trace.line(1)` and pushes a frame pointing to line 1!
2. **Noisy Execution Frames**:
   - In algorithms like `pivotIndex`, computing `nums.reduce(...)` emits multiple frames pointing to line 1 (one per element), freezing the UI line highlighter on the function declaration / line 1 before the algorithm's actual loop runs.
3. **Anonymous Function Call Stack**:
   - The call stack records `<anonymous>`, obscuring what callback was being invoked.

## Solution Architecture

### 1. Identify Higher-Order Array Callbacks (Choice A & Clean UX)
- Define `STANDARD_CALLBACK_METHODS = new Set(["reduce", "reduceRight", "map", "filter", "forEach", "some", "every", "find", "findIndex", "findLast", "findLastIndex", "flatMap", "sort"])`.
- Helper `isHigherOrderCallback(path)`:
  - Checks if `path.parent` is a `CallExpression` and `path.node` is one of its arguments.
  - Checks if `callee` is a `MemberExpression` whose property name is in `STANDARD_CALLBACK_METHODS` (or `Array.from`).
- Helper `isSimpleCallback(path)`:
  - Checks if the function is a concise arrow function (`!t.isBlockStatement(path.node.body)`) or a block function containing only a single `ReturnStatement` or `ExpressionStatement`.
- When `isHigherOrderCallback(path)` and `isSimpleCallback(path)`:
  - Skip trace instrumentation entirely on this callback function (`path.node.__algoTraceVisited = true; path.node.__algoTraceFnVisited = true; path.skip()`).
  - The array method (`nums.reduce(...)`, `nums.map(...)`, etc.) executes natively in JavaScript as an atomic step.
  - The surrounding assignment / variable declaration (e.g. `const totalSum = ...`) records the line and final result atomically.

### 2. Location & Name Preservation for Instrumented Callbacks (Choice B)
- When converting concise arrow functions:
  ```typescript
  const returnStmt = t.returnStatement(path.node.body);
  returnStmt.loc = path.node.body.loc || path.node.loc;
  path.node.body = t.blockStatement([returnStmt]);
  ```
- In `getFunctionName(fnPath)`:
  - If `fnName === "<anonymous>"`, inspect `fnPath.parent` / `fnPath.parentPath`:
  - If `fnPath.parent` is a `CallExpression` with `t.isMemberExpression(callee)`:
    - Return `callback(${callee.property.name})` (e.g., `callback(reduce)`, `callback(map)`).
  - If `callee` is an identifier:
    - Return `callback(${callee.name})`.
- In `ReturnStatement(path)` visitor:
  - If `path.node.loc` is undefined or 1, check `path.node.argument?.loc` or parent function `loc`.
- In `BlockStatement(path)` visitor:
  - Ensure synthetic statements without authentic source line numbers are not given line 1.

## Verification Plan
1. Add test case for `pivotIndex` / `Array.reduce`:
   - Verify transformed code does not contain `__trace.pushScope("<anonymous>")` or `__trace.returnVal(..., 1)` inside `reduce((acc, num) => acc + num, 0)`.
   - Verify runtime execution generates clean frames without any line 1 freezing.
   - Verify execution proceeds directly past `reduce` into the `for` loop.
2. Add test case for `map`, `filter`, `forEach`, `sort`:
   - Verify simple callbacks are not instrumented and run atomically.
3. Add test case for multi-line / non-simple callbacks:
   - Verify they capture proper line numbers and `callback(...)` names in call stack instead of `<anonymous>` or line 1.
4. Run full test suite (`bun test`) and TypeScript check (`tsc --noEmit`).

