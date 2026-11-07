# Revised Plan: Dynamic Call Stack Tracking in Execution Engine

## 1. Executive Summary

This revised plan addresses the 4 critical architectural loopholes in call stack simulation:

1. **Error Unwinding Preservation**: Ensures call stack is captured at the exact point of failure before `finally` pops unwind the stack.
2. **Rich Stack Frame Metadata**: Captures caller line numbers and function names (`CallStackFrame = { name: string; callerLine: number }`).
3. **AST Anonymous Function Name Inference**: Resolves identifiers from variable declarators, object properties, and callbacks with safe `<anonymous>` fallback.
4. **OOM & Recursion Protection**: Enforces a strict `MAX_STACK_DEPTH = 1000` limit in `pushFrame` throwing a clean `RangeError: Maximum call stack size exceeded`.

---

## 2. Detailed Technical Architecture

### 2.1 Error Unwinding Preservation (Requirement 1)

- **Problem**: In JavaScript, when an error throws inside a nested function, unwinding triggers all `finally { __trace.popFrame(); }` blocks before the top-level sandbox `catch (err)` executes, wiping out the call stack for the error UI.
- **Solution**:
  1. In `babel-transformer.ts`, the function wrapper uses a `try...catch...finally` structure:
     ```js
     __trace.pushFrame("funcName", line);
     try {
       // function body statements
     } catch (__err) {
       __trace.recordErrorStack?.(__err);
       throw __err;
     } finally {
       __trace.popFrame();
     }
     ```
  2. Inside `ExecutionTracker`:
     - Maintain `private lastErrorCallStack: CallStackFrame[] | null = null`.
     - When `recordErrorStack(err)` is called, it immediately snapshots:
       `this.lastErrorCallStack = this.snapshotCallStack();`
     - When `recordError(msg, line)` creates the final crash frame, it checks `this.lastErrorCallStack` to ensure the crash frame preserves the deep call stack at the moment of failure.
     - Upon `tracker.init()`, reset `this.lastErrorCallStack = null`.

---

### 2.2 Rich Stack Data with Caller Line (Requirement 2)

- **Problem**: An array of strings (`string[]`) does not indicate where caller frames are suspended.
- **Solution**:
  1. Update `CallStackFrame` interface in `src/types/index.ts`:
     ```ts
     export interface CallStackFrame {
       name: string;
       callerLine: number;
     }
     ```
  2. In `ExecutionTracker.pushFrame(name: string, fnDeclaredLine?: number)`:
     - `this.currentLine` in `ExecutionTracker` tracks the statement currently executing when the call happened.
     - For the new frame, `callerLine = this.currentLine`.
     - Push `{ name, callerLine }` onto `this.callStack`.
  3. In `Frame.callStack`:
     - Emitted snapshot: `callStack: this.snapshotCallStack()`.

---

### 2.3 AST Anonymous Function Name Inference (Requirement 3)

- **Problem**: `path.node.id` is null/undefined for arrow functions, anonymous function expressions, and callbacks.
- **Solution**:
  In `babel-transformer.ts`, resolve function names hierarchically:
  ```ts
  function resolveFunctionName(path: any, t: any): string {
    // 1. Explicit declaration name: function foo() {}
    if (path.node.id && t.isIdentifier(path.node.id)) {
      return path.node.id.name;
    }
    // 2. Variable declarator: const foo = () => {}
    if (
      path.parent &&
      t.isVariableDeclarator(path.parent) &&
      t.isIdentifier(path.parent.id)
    ) {
      return path.parent.id.name;
    }
    // 3. Object property: { foo: () => {} }
    if (path.parent && t.isObjectProperty(path.parent)) {
      if (t.isIdentifier(path.parent.key)) return path.parent.key.name;
      if (t.isStringLiteral(path.parent.key)) return path.parent.key.value;
    }
    // 4. Class or object method: foo() {}
    if (
      path.parent &&
      t.isMethod(path.parent) &&
      t.isIdentifier(path.parent.key)
    ) {
      return path.parent.key.name;
    }
    // 5. Assignment expression: obj.foo = () => {}
    if (path.parent && t.isAssignmentExpression(path.parent)) {
      if (t.isIdentifier(path.parent.left)) return path.parent.left.name;
      if (
        t.isMemberExpression(path.parent.left) &&
        t.isIdentifier(path.parent.left.property)
      ) {
        return path.parent.left.property.name;
      }
    }
    // 6. Safe fallback for anonymous callbacks
    return "<anonymous>";
  }
  ```

---

### 2.4 Prevention of OOM / Infinite Recursion Crashes (Requirement 4)

- **Problem**: Infinite recursion without base cases causes runaway allocations and uncatchable worker memory crashes.
- **Solution**:
  1. In `ExecutionTracker`:
     ```ts
     export const MAX_STACK_DEPTH = 1000;

     public pushFrame(name: string, line?: number): void {
       if (this.callStack.length >= MAX_STACK_DEPTH) {
         const errorMsg = `Maximum call stack size of ${MAX_STACK_DEPTH} exceeded in ${name}()`;
         this.recordError(errorMsg, this.currentLine);
         throw new RangeError(errorMsg);
       }
       this.callStack.push({
         name,
         callerLine: this.currentLine,
       });
     }
     ```
  2. In `limits.ts` / `error-translator.ts`:
     Add translation for `RangeError` / `Maximum call stack size exceeded` into a descriptive `StackOverflowError` with line number.

---

### 2.5 UI Integration (`CallStackPanel.tsx`)

- Read `callStack: CallStackFrame[] = currentFrame?.callStack ?? []`.
- Render frames top-to-bottom:
  - Top frame (active): `name`, `Line ${currentFrame?.line ?? 1}`, `Active` (or `Error`) badge.
  - Parent frames: `frame.name`, `Line ${frame.callerLine}`, `Suspended` badge.
  - Bottom anchor: `<global>`, `Line 1`, `Global` badge.
- Fallback: If `callStack` is empty, render problem function signature or `<global>` cleanly.

---

## 3. Verification Plan

1. Unit tests in `ast-transformer.test.ts`:
   - Verifies `__trace.pushFrame` and `__trace.popFrame` injection.
   - Verifies name inference for declarations, const arrows, object methods, and `<anonymous>`.
2. Unit tests in `call-stack-panel.test.ts`:
   - Verifies caller line numbers and multiple active recursive frames rendering.
   - Verifies crash snapshot preserves stack at point of failure.
   - Verifies `MAX_STACK_DEPTH` throws `RangeError` on infinite recursion.
3. Full test run:
   - `tsc --noEmit` (0 errors)
   - `bun test` (all 295+ tests passing)
