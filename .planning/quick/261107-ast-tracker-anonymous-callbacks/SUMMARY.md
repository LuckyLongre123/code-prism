# Quick Task 110 Summary: Fix AST Tracker Handling of Anonymous Callbacks in Higher-Order Array Methods

## Overview
Resolved execution frame freezing and line 1 stuck states when solutions utilize higher-order array methods with callbacks (e.g., `nums.reduce((acc, num) => acc + num, 0)` in `pivotIndex`). 

### Core Fixes:
1. **Choice A (Atomic Native Execution for Simple One-Liner Callbacks)**:
   - Higher-order methods detected: `reduce`, `reduceRight`, `map`, `filter`, `forEach`, `some`, `every`, `find`, `findIndex`, `findLast`, `findLastIndex`, `flatMap`, `sort`, and `Array.from`.
   - When an anonymous function (arrow function or anonymous function expression) is a simple callback (concise arrow body, or block body with <=1 statement), AST instrumentation of its inner body is skipped.
   - The array method executes natively in JavaScript in a single atomic step without generating redundant execution frames, while TypeScript parameter and return types are stripped cleanly.
   - Enclosing variable assignment (e.g. `const totalSum = ...`) records the line and final computed value cleanly.
2. **Choice B (Robust Line Mapping & Named Call Stack for Multi-Line Callbacks)**:
   - When concise arrow functions are normalized to block statements, authentic source location (`loc`) is preserved on the generated `ReturnStatement`.
   - `ReturnStatement` visitor falls back to `path.node.argument.loc.start.line` if the statement's line defaults to 1.
   - Call stack resolution inspects `CallExpression` parents and names callbacks descriptively: `callback(reduce)`, `callback(map)`, `callback(filter)` instead of `<anonymous>`.
3. **Loop Stepping UX**:
   - The execution engine proceeds smoothly past array callbacks directly into the subsequent algorithmic logic (e.g. `for` loops in `pivotIndex`), eliminating frozen states on line 1 or the function header.

## Changes Made
- `src/lib/instrumentation/babel-transformer.ts`:
  - Added `STANDARD_CALLBACK_METHODS` set.
  - Added `isHigherOrderCallback`, `isAnonymousFunction`, `isSimpleCallback`, and `isInsideSkippedFunction` helpers.
  - In `Function(path)` visitor:
    - Automatically skips instrumenting simple anonymous callbacks inside standard higher-order array methods (Choice A).
    - Preserves `loc` on synthetic return statements when normalizing concise arrow functions.
    - Resolves callback function names to `callback(${methodName})` when passed as arguments to calls.
  - In `WhileStatement`, `DoWhileStatement`, `ForStatement`, `ForInStatement`, `ForOfStatement`, `IfStatement`, `VariableDeclarator`, `AssignmentExpression`, `UpdateExpression`, `ReturnStatement`, and `BlockStatement`:
    - Checks `isInsideSkippedFunction(path)` to prevent internal statements of skipped callbacks from being instrumented.
    - Improved `ReturnStatement` line resolution to use `path.node.argument?.loc?.start?.line` if statement `loc` is missing.
- `src/lib/instrumentation/__tests__/anonymous-callback-handling.test.ts`:
  - Added 4 comprehensive unit tests verifying atomic reduce callbacks, line 1 freeze prevention, map/filter/sort/forEach skipping, multi-line callback naming with `callback(reduce)`, and TypeScript annotation stripping.

## Verification
- `bun test src/lib/instrumentation/__tests__/anonymous-callback-handling.test.ts`: 4/4 passed.
- Full test suite: **564 tests passed across 80 files** (0 failures).
- TypeScript typecheck: `tsc --noEmit` exited cleanly with 0 errors.

