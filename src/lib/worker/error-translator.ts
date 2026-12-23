export type ErrorType =
  | "NullPointerError"
  | "StepLimitExceeded"
  | "TimeLimitExceeded"
  | "SyntaxError"
  | "CompilationError"
  | "RuntimeError"
  | "ReferenceError"
  | "TypeError"
  | "RangeError"
  | "RateLimitError"
  | "ValidationError"
  | "InstrumentationError";

export interface TranslatedError {
  type: ErrorType;
  message: string;
  line?: number;
  stack?: string;
  hint?: string;
}

/**
 * Translates raw runtime exceptions into student-friendly, actionable diagnostic errors.
 *
 * @param error Caught exception or error object
 * @param lastExecutedLine The most recent line number recorded by the execution tracker
 * @returns Structured TranslatedError with type, user-friendly message, line number, and actionable hint
 */
export function translateRuntimeError(
  error: unknown,
  lastExecutedLine?: number,
): TranslatedError {
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : String(error);

  const rawStack = error instanceof Error ? error.stack : undefined;

  // Prioritize lastExecutedLine (from CodePrism tracker) over native test host error.line
  let line = lastExecutedLine ?? (error as any)?.line;
  if (line === undefined && rawStack) {
    const stackLineMatch = rawStack.match(/<anonymous>:(\d+):\d+/);
    if (stackLineMatch) {
      line = parseInt(stackLineMatch[1], 10);
    }
  }

  // 1. Null / Undefined pointer dereference (V8, Safari/WebKit/Bun, and Firefox patterns)
  if (
    /Cannot read propert(y|ies) of (null|undefined)/i.test(rawMessage) ||
    /(null|undefined) is not an object/i.test(rawMessage) ||
    /(null|undefined) has no properties/i.test(rawMessage) ||
    /can't access property.*(null|undefined)/i.test(rawMessage) ||
    /\bis (null|undefined)/i.test(rawMessage) ||
    rawMessage.includes("NullPointerError")
  ) {
    const isNext = rawMessage.includes("next");
    const isVal = rawMessage.includes("val");
    const propName = isNext ? ".next" : isVal ? ".val" : "a property";

    return {
      type: "NullPointerError",
      message: `NullPointerError: You tried to read ${propName} of null (or undefined)${
        line ? ` at line ${line}` : ""
      }.`,
      line,
      stack: rawStack,
      hint: "Ensure you verify pointer !== null (e.g., while (curr !== null)) before accessing pointer.next or pointer.val.",
    };
  }

  // 2. Step Limit Exceeded (Infinite loop with tracking)
  if (
    rawMessage.includes("StepLimitExceeded") ||
    rawMessage.includes("Step limit of")
  ) {
    return {
      type: "StepLimitExceeded",
      message: "Step limit reached (1000 steps). Infinite loop detected.",
      line,
      stack: rawStack,
      hint: "Check whether your pointers are advancing correctly (e.g., slow = slow.next, fast = fast.next.next) inside your loop.",
    };
  }

  // 2.5 Network Error / Worker Initialization Timeout
  if (
    rawMessage.includes("Engine initialization timed out") ||
    rawMessage.startsWith("Network Error")
  ) {
    return {
      type: "RuntimeError",
      message:
        "Network Error: Engine initialization timed out. Your internet might be too slow to download the execution dependencies.",
      line: undefined,
      stack: rawStack,
      hint: "The execution engine dependencies could not be loaded in time. Check your internet connection and try running again.",
    };
  }

  // 3. Time Limit Exceeded (Deterministic 10M op limit or 2000ms Watchdog termination)
  if (
    rawMessage.includes("TimeLimitExceeded") ||
    rawMessage.includes("Time Limit Exceeded") ||
    rawMessage.includes("timed out")
  ) {
    const isWatchdog =
      rawMessage.includes("2000ms") ||
      rawMessage.includes("timed out") ||
      rawMessage.includes("Code took too long to execute");
    return {
      type: "TimeLimitExceeded",
      message: rawMessage.includes("Code took too long to execute")
        ? "Time Limit Exceeded: Code took too long to execute"
        : isWatchdog
          ? "Execution timed out (2000ms). Infinite CPU loop detected."
          : "Time Limit Exceeded: Execution exceeded 10,000,000 operations without terminating.",
      line,
      stack: rawStack,
      hint: isWatchdog
        ? "Your algorithm blocked execution for over 2 seconds. Ensure loops have a reachable exit condition."
        : "Your algorithm ran for more than 10,000,000 operations without terminating. Ensure loops have a reachable exit condition.",
    };
  }

  // 4. Syntax Error / AST Compilation Failure
  if (
    rawMessage.includes("SyntaxError") ||
    (error as any)?.name === "TransformError"
  ) {
    return {
      type: "SyntaxError",
      message: `Syntax error: ${rawMessage.replace(/^TransformError:\s*/, "")}`,
      line,
      stack: rawStack,
      hint: "Check your code for unclosed braces, missing parentheses, or invalid syntax.",
    };
  }

  // 4.5 Maximum call stack size exceeded (Infinite recursion)
  if (
    rawMessage.includes("Maximum call stack size") ||
    rawMessage.includes("call stack size of")
  ) {
    return {
      type: "RangeError",
      message: `StackOverflowError: Maximum call stack size (1000) exceeded${line ? ` at line ${line}` : ""}. Infinite recursion detected.`,
      line,
      stack: rawStack,
      hint: "Ensure your recursive function has a reachable base case that returns without making another recursive call.",
    };
  }

  // 5. Reference Error (Undefined variables like 'hed is not defined')
  if (
    error instanceof ReferenceError ||
    (error as any)?.name === "ReferenceError" ||
    /is not defined/i.test(rawMessage) ||
    rawMessage.startsWith("ReferenceError")
  ) {
    return {
      type: "ReferenceError",
      message: rawMessage.replace(/^ReferenceError:\s*/, ""),
      line,
      stack: rawStack,
      hint: "A variable was referenced before it was declared or defined. Check variable spelling and scope.",
    };
  }

  // 6. Type Error (Invalid calls or operations)
  if (
    error instanceof TypeError ||
    (error as any)?.name === "TypeError" ||
    rawMessage.startsWith("TypeError")
  ) {
    return {
      type: "TypeError",
      message: rawMessage.replace(/^TypeError:\s*/, ""),
      line,
      stack: rawStack,
      hint: "An operation was attempted on a value with an incompatible type.",
    };
  }

  // 7. General Runtime Error
  return {
    type: "RuntimeError",
    message: rawMessage,
    line,
    stack: rawStack,
    hint: "A runtime error occurred during code execution. Review your algorithm logic.",
  };
}
