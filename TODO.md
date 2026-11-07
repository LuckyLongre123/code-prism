/gsd-quick "CRITICAL DEBUGGER ENHANCEMENTS: Capture MemberExpressions (like `nums[i]`), limit inline display to 3 variables, and implement Smart Auto-Stepping when zero breakpoints are set.

1. Capture Array/Member Expressions (Babel Transformer):
   - Currently, the AST visitor only extracts `Identifier` nodes for the inline evaluation payload.
   - Update the extraction logic: When scanning a line's AST, also capture `MemberExpression` nodes (e.g., `nums[i]`, `arr[left]`). Inject them into the tracking payload so their evaluated runtime values are passed to the UI.

2. Truncate Inline Evaluation Display (UI):
   - In the component that renders the inline variable pill (e.g., `[rightSum = 11, totalSum = 28, leftSum = 11]`), limit the display.
   - Convert the variables object to an array. If there are more than 3 variables, slice the first 3 to display, and append `, ...]` at the end (e.g., `[var1 = 1, var2 = 2, var3 = 3, ...]`).

3. Smart Auto-Stepping Fallback (Execution Engine & AST):
   - Remove the previous strict block/alert that prevented execution when `breakpoints.length === 0`.
   - Implement Dual Mode Tracking:
     - Mode A (Breakpoints Exist): If the user set breakpoints, the AST tracker MUST ONLY yield frames for those specific lines.
     - Mode B (Zero Breakpoints - Auto-Step): If `breakpoints.length === 0`, the tracker must automatically yield a frame for EVERY significant statement in the main function block (`VariableDeclaration`, `ExpressionStatement`, `IfStatement`, `ForStatement`, `WhileStatement`, `DoWhileStatement`, `ReturnStatement`).
   - Function Call Step-Over: In Auto-Step mode, DO NOT instrument or step inside secondary function calls or external callbacks. Treat function calls as single expressions—just execute them natively and capture their return values in the current scope frame."