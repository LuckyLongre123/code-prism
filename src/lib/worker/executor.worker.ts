import { createLinkedList } from "@/lib/data-structures/linked-list";
import { createBinaryTree } from "@/lib/data-structures/tree";
import { ProblemEngineConfig } from "@/lib/db/models/Problem";
import {
  createUniversalProblemDef,
  UniversalEngineDriver,
} from "@/lib/engine/driver-factory";
import {
  stripTypes,
  transformUserCode,
} from "@/lib/instrumentation/babel-transformer";
import {
  createInstrumentedGenericNodeClass,
  createInstrumentedListNodeClass,
  createInstrumentedTreeNodeClass,
  ExecutionTracker,
  NODE_ID_KEY,
  wrapArrayProxy,
  wrapLinkedList,
} from "@/lib/tracker";
import { getProblemById } from "@/problems/registry";
import {
  Frame,
  ListNode,
  Node,
  NodeData,
  ProblemDef,
  TestCase,
  TreeNode,
  ValidationResult,
} from "@/types";
import { TranslatedError, translateRuntimeError } from "./error-translator";

// PART 1: THE SECURE WEB WORKER SANDBOX (Security & Anti-Crash)
// Explicitly delete harmful browser APIs to prevent network attacks, data leaks, and persistent access
const isWebWorker =
  typeof window === "undefined" && typeof self !== "undefined";

if (isWebWorker) {
  // 1. Secure Sandbox: Disable harmful APIs properly using Object.defineProperty
  const blockedAPIs = [
    "fetch",
    "XMLHttpRequest",
    "indexedDB",
    "localStorage",
    "sessionStorage",
  ];

  blockedAPIs.forEach((api) => {
    try {
      const override = {
        get: () => {
          throw new Error(
            `Security Exception: ${api} is disabled in this sandbox.`,
          );
        },
        configurable: true,
        enumerable: false,
      };
      Object.defineProperty(self, api, override);
      Object.defineProperty(globalThis, api, override);
    } catch {
      // Ignore if property is already strictly locked by the browser
    }
  });

  // 2. Default global class definitions in Worker context before execution
  (self as any).ListNode = ListNode;
  (self as any).TreeNode = TreeNode;
  (self as any).Node = Node;

  (globalThis as any).ListNode = ListNode;
  (globalThis as any).TreeNode = TreeNode;
  (globalThis as any).Node = Node;
}

function clearTrackerGlobalHooks(target: any): void {
  if (!target) return;
  target.ListNode = ListNode;
  target.TreeNode = TreeNode;
  target.Node = Node;
  for (const hook of ["__pushFrame", "__popFrame", "__recordErrorStack"]) {
    try {
      delete target[hook];
    } catch {
      target[hook] = undefined;
    }
  }
}

function restoreDefaultWorkerGlobals(): void {
  if (typeof self !== "undefined") {
    clearTrackerGlobalHooks(self);
  }
  if (typeof globalThis !== "undefined") {
    clearTrackerGlobalHooks(globalThis);
  }
}

export interface ExecuteRequest {
  type: "EXECUTE" | "RUN";
  requestId?: string;
  bypassRateLimit?: boolean;
  code: string;
  problemId?: string;
  problemDef?: ProblemDef;
  engineConfig?: ProblemEngineConfig;
  problemJson?: any;
  activeTestCase: TestCase;
  allTestCases?: TestCase[];
  breakpoints?: number[];
  language?: "typescript" | "javascript" | "cpp";
  mode?: "run" | "debug";
}

export interface BatchTestCaseResult {
  testCaseId: string;
  passed: boolean;
  actual?: unknown;
  message?: string;
  stdout?: string[];
}

export interface ExecuteResponse {
  type: "EXECUTION_RESULT";
  requestId?: string;
  cancelled?: boolean;
  frames: Frame[];
  framesMap?: Record<string, Frame[]>;
  output: unknown;
  validation?: ValidationResult;
  batchValidation?: {
    passedCount: number;
    totalCount: number;
    results: BatchTestCaseResult[];
  };
  executionTimeMs: number;
  error: TranslatedError | null;
  stdout?: string[];
}

/**
 * Safely serializes arguments logged via console.log in the worker sandbox.
 * Prevents circular reference crashes on ListNode, formats arrays, and handles objects.
 */
export function serializeArg(
  arg: unknown,
  visited = new WeakSet<object>(),
): string {
  if (arg === null) return "null";
  if (arg === undefined) return "undefined";
  if (typeof arg === "string") return arg;
  if (typeof arg === "number" || typeof arg === "boolean") return String(arg);
  if (typeof arg === "bigint") return `${arg.toString()}n`;
  if (typeof arg === "symbol") return arg.toString();
  if (typeof arg === "function")
    return `[Function${arg.name ? `: ${arg.name}` : ""}]`;

  if (typeof arg === "object") {
    if (visited.has(arg)) {
      return "[Circular]";
    }

    // Check if it is a ListNode or Proxy with val / next
    if ("val" in (arg as any) && "next" in (arg as any)) {
      visited.add(arg);
      const next = (arg as any).next;
      let nextStr = "null";
      if (next !== null && next !== undefined) {
        if (typeof next === "object" && visited.has(next)) {
          nextStr = "-> [Circular]";
        } else if (typeof next === "object" && "val" in next) {
          nextStr = `-> ${next.val}`;
        } else {
          nextStr = `-> ${String(next)}`;
        }
      }
      return `ListNode { val: ${(arg as any).val}, next: ${nextStr} }`;
    }

    if (Array.isArray(arg)) {
      visited.add(arg);
      return `[${arg.map((item) => serializeArg(item, visited)).join(", ")}]`;
    }

    visited.add(arg);
    try {
      const entries = Object.entries(arg).map(
        ([k, v]) => `${k}: ${serializeArg(v, visited)}`,
      );
      return `{ ${entries.join(", ")} }`;
    } catch {
      return "[Object]";
    }
  }

  return String(arg);
}

/**
 * Builds the initial NodeData snapshot map from a raw linked list head.
 */
function buildInitialNodesMap(head: ListNode | null): Record<string, NodeData> {
  const initialNodes: Record<string, NodeData> = {};
  if (!head) return initialNodes;

  const seen = new Set<ListNode>();
  let curr: ListNode | null = head;
  let idx = 0;

  while (curr && !seen.has(curr)) {
    seen.add(curr);
    const nodeId = (curr as any).__id ?? `node_${idx}`;
    (curr as any).__id = nodeId;
    initialNodes[nodeId] = {
      id: nodeId,
      value: curr.val,
      nextId: null,
    };
    curr = curr.next;
    idx++;
  }

  // Link next IDs
  curr = head;
  const linked = new Set<ListNode>();
  while (curr && !linked.has(curr)) {
    linked.add(curr);
    const nodeId = (curr as any).__id;
    if (curr.next) {
      initialNodes[nodeId].nextId = (curr.next as any).__id ?? null;
    }
    curr = curr.next;
  }

  return initialNodes;
}

function sanitizeOutputForClone(val: unknown): unknown {
  if (val === null || val === undefined) return val;
  if (typeof val !== "object" && typeof val !== "function") return val;
  if (typeof val === "function") return "[Function]";

  // Check if it is a ListNode or Proxy with val / next
  if ("val" in (val as any)) {
    const values: number[] = [];
    const seen = new Set<unknown>();
    let curr: any = val;
    let hasCycle = false;
    while (curr && typeof curr === "object" && "val" in curr) {
      if (seen.has(curr)) {
        hasCycle = true;
        break;
      }
      seen.add(curr);
      values.push(curr.val);
      curr = curr.next;
    }
    return {
      __type: "ListNode",
      values,
      hasCycle,
    };
  }

  if (Array.isArray(val)) {
    return val.map(sanitizeOutputForClone);
  }

  const sanitized: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(val)) {
    if (typeof v !== "function") {
      sanitized[k] = sanitizeOutputForClone(v);
    }
  }
  return sanitized;
}

/**
 * Strict evaluation helper to prevent any loose truthy/falsy string coercion
 * (e.g. preventing the string "false" or number 0 or arbitrary objects from coercing to true).
 */
export function extractStrictBooleanPassed(val: unknown): boolean {
  if (val === true) return true;
  if (
    val === false ||
    val === "false" ||
    val === 0 ||
    val === "0" ||
    val === null ||
    val === undefined ||
    val === ""
  ) {
    return false;
  }
  if (typeof val === "object" && val !== null && "passed" in val) {
    const p = (val as any).passed;
    if (p === true) return true;
    if (
      p === false ||
      p === "false" ||
      p === 0 ||
      p === "0" ||
      p === null ||
      p === undefined ||
      p === ""
    ) {
      return false;
    }
    return p === true;
  }
  return false;
}

export function extractEntryFunctionName(
  starterCode?: string | Record<string, string>,
): string | undefined {
  if (!starterCode) return undefined;
  const starterCodeStr =
    typeof starterCode === "string"
      ? starterCode
      : starterCode.typescript || starterCode.javascript || "";
  const match = starterCodeStr.match(
    /(?:function\s+([a-zA-Z0-9_$]+)|(?:var|let|const)\s+([a-zA-Z0-9_$]+)\s*=\s*(?:function|\([^)]*\)\s*=>))/,
  );
  return match ? match[1] || match[2] : undefined;
}

/**
 * Deserializes test case inputs cleanly for standard 'Run' mode.
 * Bypasses all tracing Proxies and builds native structures (ListNode, TreeNode, Array, etc.)
 */
export function deserializeRunArgs(
  problemDef: ProblemDef,
  freshTcInput: any,
): { args: unknown[]; originalInput: unknown; mutatedTarget?: unknown } {
  // 1. If engineConfig is present, UniversalEngineDriver handles parameter deserialization
  if (problemDef.engineConfig) {
    const driver = new UniversalEngineDriver(
      problemDef.engineConfig,
      problemDef.constraints as any,
    );
    const { args, mutatedTargetRef } = driver.deserializeInput(freshTcInput);
    return {
      args,
      originalInput: mutatedTargetRef?.target ?? freshTcInput,
      mutatedTarget: mutatedTargetRef?.target,
    };
  }

  // 2. If problem has buildInput (e.g. curated 8 problems)
  if (typeof problemDef.buildInput === "function") {
    const built = problemDef.buildInput(freshTcInput);
    if (built && built.type === "explicit") {
      return {
        args: [built.head],
        originalInput: built.head,
        mutatedTarget: built.head,
      };
    }
  }

  // 3. Category-specific deserialization for linked list or tree
  if (problemDef.dataStructureCategory === "LinkedList") {
    if (freshTcInput !== null && typeof freshTcInput === "object") {
      const listArr =
        freshTcInput.list ?? freshTcInput.head ?? freshTcInput.values;
      if (Array.isArray(listArr)) {
        const head = createLinkedList(
          listArr,
          typeof freshTcInput.pos === "number" ? freshTcInput.pos : -1,
        );
        return { args: [head], originalInput: head, mutatedTarget: head };
      }
    } else if (Array.isArray(freshTcInput)) {
      const head = createLinkedList(freshTcInput);
      return { args: [head], originalInput: head, mutatedTarget: head };
    }
  }

  if (problemDef.dataStructureCategory === "Tree") {
    if (freshTcInput !== null && typeof freshTcInput === "object") {
      const rootArr = freshTcInput.root ?? freshTcInput.tree;
      if (Array.isArray(rootArr)) {
        const root = createBinaryTree(rootArr);
        return { args: [root], originalInput: root, mutatedTarget: root };
      }
    } else if (Array.isArray(freshTcInput)) {
      const root = createBinaryTree(freshTcInput);
      return { args: [root], originalInput: root, mutatedTarget: root };
    }
  }

  // 4. Object with named parameters (e.g. { nums: [1, 2, 3] }, { n: 19 }, { nums: [...], target: 9 })
  if (
    freshTcInput !== null &&
    typeof freshTcInput === "object" &&
    !Array.isArray(freshTcInput)
  ) {
    return {
      args: Object.values(freshTcInput),
      originalInput: freshTcInput,
    };
  }

  // 5. Primitive or raw array input
  return {
    args: [freshTcInput],
    originalInput: freshTcInput,
  };
}

/**
 * Universal fast Run execution:
 * Executes code against JSON testcases directly for the Result tab,
 * completely bypassing visualizer canvas logic, AST trace instrumentation, and frame recording.
 */
export async function executeRunMode(
  request: ExecuteRequest,
  problemDef: ProblemDef,
  startTime: number,
): Promise<ExecuteResponse> {
  // Guarantee clean default constructors and no leaked tracker closures from prior Debug runs
  restoreDefaultWorkerGlobals();

  const rawCode = request.code || "";
  const code = rawCode.includes("export ") ? rawCode : `${rawCode}\nexport {};`;
  const { activeTestCase, allTestCases = [activeTestCase] } = request;
  const targetLanguage = request.language || "typescript";

  const activeProblemJson =
    request.problemJson ||
    (request.problemDef as any)?.rawJson ||
    (request.engineConfig ? { engineConfig: request.engineConfig } : null) ||
    (problemDef?.engineConfig
      ? { engineConfig: problemDef.engineConfig }
      : null);

  const activeEntryFunction =
    activeProblemJson?.engineConfig?.entryFunction ||
    activeProblemJson?.engineConfig?.fnName ||
    request.engineConfig?.entryFunction ||
    request.engineConfig?.fnName ||
    problemDef?.executionConfig?.entryFunction ||
    problemDef?.engineConfig?.entryFunction ||
    problemDef?.engineConfig?.fnName ||
    problemDef?.fnName;

  const targetFnName =
    typeof activeEntryFunction === "string" &&
    activeEntryFunction.trim().length > 0
      ? activeEntryFunction.trim()
      : extractEntryFunctionName(problemDef?.starterCode) || "solve";

  // REQUIREMENT 4: Log active config right before execution
  console.log(
    "Worker Active Config:",
    activeProblemJson?.engineConfig?.entryFunction || targetFnName,
  );

  // Step 1: Strip TypeScript annotations (without AST trace plugin)
  let runnableCode = "";
  try {
    runnableCode = stripTypes(code, targetLanguage);
  } catch (err: any) {
    const translated = translateRuntimeError(err, err.line);
    return {
      type: "EXECUTION_RESULT",
      requestId: request.requestId,
      frames: [],
      framesMap: {},
      output: null,
      executionTimeMs: Math.round(performance.now() - startTime),
      error: translated,
    };
  }

  // Step 2: Build pure JS runner function
  let runner: Function;
  const detectedUserFn = extractEntryFunctionName(code);
  try {
    runner = new Function(
      "__inputs",
      `var ListNode = typeof globalThis !== 'undefined' ? globalThis.ListNode : undefined;
var TreeNode = typeof globalThis !== 'undefined' ? globalThis.TreeNode : undefined;
var Node = typeof globalThis !== 'undefined' ? globalThis.Node : ListNode;
var _Node = Node;
var setTimeout = function() { throw new Error('Async timer APIs (setTimeout/setInterval) are not supported in algorithmic sandbox'); };
var setInterval = function() { throw new Error('Async timer APIs (setTimeout/setInterval) are not supported in algorithmic sandbox'); };
${runnableCode}
if (typeof ${targetFnName} === 'function') {
  return ${targetFnName}(...__inputs);
}
${detectedUserFn && detectedUserFn !== targetFnName ? `if (typeof ${detectedUserFn} === 'function') {\n  return ${detectedUserFn}(...__inputs);\n}` : ""}
if (typeof solve === 'function') {
  return solve(...__inputs);
}
throw new Error("Function '${targetFnName}' was not defined. Make sure your solution defines '${targetFnName}'.");`,
    );
  } catch (err: any) {
    const translated = translateRuntimeError(err);
    return {
      type: "EXECUTION_RESULT",
      requestId: request.requestId,
      frames: [],
      framesMap: {},
      output: null,
      executionTimeMs: Math.round(performance.now() - startTime),
      error: translated,
    };
  }

  if (
    typeof self !== "undefined" &&
    typeof (self as any).postMessage === "function"
  ) {
    try {
      (self as any).postMessage({
        type: "EXECUTION_START",
        requestId: request.requestId,
      });
    } catch {
      // Safe ignore in non-worker environments
    }
  }

  const execStartTime = performance.now();
  const batchResults: BatchTestCaseResult[] = [];
  let passedCount = 0;

  let activeOutput: unknown = null;
  let activeValidation: ValidationResult | undefined = undefined;
  let activeRuntimeError: TranslatedError | null = null;
  let activeStdout: string[] = [];

  for (const tc of allTestCases) {
    const tcStdout: string[] = [];
    let isStdoutTruncated = false;

    const originalLog = console.log;
    const originalWarn = console.warn;
    const originalError = console.error;

    const interceptor = (...args: unknown[]) => {
      if (tcStdout.length >= 100) {
        if (!isStdoutTruncated) {
          const warning = "[... stdout truncated: 100 lines limit reached]";
          tcStdout.push(warning);
          isStdoutTruncated = true;
        }
        return;
      }
      let formatted = args.map((arg) => serializeArg(arg)).join(" ");
      if (formatted.length > 500) {
        formatted = formatted.slice(0, 500) + "...";
      }
      tcStdout.push(formatted);
    };

    console.log = interceptor;
    console.warn = interceptor;
    console.error = interceptor;

    let tcOutput: unknown = null;
    let tcOriginalInput: unknown = tc.input;
    let tcRuntimeError: TranslatedError | null = null;
    let mutatedTarget: unknown = undefined;

    try {
      const freshTcInput =
        typeof tc.input === "object" && tc.input !== null
          ? JSON.parse(JSON.stringify(tc.input))
          : tc.input;

      const deserialized = deserializeRunArgs(problemDef, freshTcInput);
      tcOriginalInput = deserialized.originalInput;
      mutatedTarget = deserialized.mutatedTarget;

      tcOutput = runner(deserialized.args);

      // Fix void / in-place mutation problems (e.g. Reorder List, in-place sorting)
      if (
        tcOutput === undefined &&
        (mutatedTarget !== undefined ||
          (problemDef as any).returnType === "void-mutated-head" ||
          problemDef.visualizerType === "mutation" ||
          problemDef.category === "Mutation/Reordering")
      ) {
        tcOutput = mutatedTarget;
      }
    } catch (err: any) {
      tcRuntimeError = translateRuntimeError(err);
    } finally {
      console.log = originalLog;
      console.warn = originalWarn;
      console.error = originalError;
    }

    // Validate output
    let tcValidation: ValidationResult | undefined;
    if (!tcRuntimeError) {
      try {
        if (typeof problemDef.validate === "function") {
          tcValidation = problemDef.validate(tcOutput, {
            testCase: tc,
            originalInput: tcOriginalInput,
          });
        } else if (problemDef.engineConfig) {
          const driver = new UniversalEngineDriver(
            problemDef.engineConfig,
            problemDef.constraints as any,
          );
          tcValidation = driver.validate(
            tcOutput,
            tc.expected,
            tcOriginalInput,
          );
        }

        let isPassed = extractStrictBooleanPassed(tcValidation);

        // Strict Type & Equality Guard:
        const expected = tc.expected;
        if (typeof expected === "boolean") {
          if (typeof tcOutput !== "boolean" || tcOutput !== expected) {
            isPassed = false;
            tcValidation = {
              passed: false,
              actual: tcOutput,
              message: `Expected boolean ${expected}, but got ${tcOutput === null ? "null" : tcOutput === undefined ? "undefined" : typeof tcOutput + " (" + String(tcOutput) + ")"}`,
            };
          }
        } else if (expected === null && tcOutput !== null) {
          isPassed = false;
          tcValidation = {
            passed: false,
            actual: tcOutput,
            message: `Expected null, but got ${tcOutput === undefined ? "undefined" : String(tcOutput)}`,
          };
        } else if (
          typeof expected === "number" ||
          typeof expected === "string"
        ) {
          const isNodeRefReturn =
            (problemDef as any).returnType === "ListNodeRef" ||
            (problemDef as any).returnType === "ListNode" ||
            problemDef.engineConfig?.returnContract?.type === "ListNodeRef" ||
            problemDef.engineConfig?.returnContract?.comparator ===
              "node-reference-id" ||
            (tcOutput !== null &&
              typeof tcOutput === "object" &&
              "val" in tcOutput);

          if (!isNodeRefReturn && tcOutput !== expected) {
            isPassed = false;
            tcValidation = {
              passed: false,
              actual: tcOutput,
              message: `Expected ${String(expected)}, but got ${String(tcOutput)}`,
            };
          }
        }

        if (tcValidation) {
          tcValidation.passed = isPassed === true;
        }

        if (isPassed === true) passedCount++;
        batchResults.push({
          testCaseId: tc.id,
          passed: isPassed === true,
          actual: sanitizeOutputForClone(tcOutput),
          message: tcValidation?.message,
          stdout: tcStdout,
        });
      } catch (err: any) {
        tcValidation = {
          passed: false,
          message: `Validation failed: ${String(err)}`,
        };
        batchResults.push({
          testCaseId: tc.id,
          passed: false,
          actual: sanitizeOutputForClone(tcOutput),
          message: tcValidation.message,
          stdout: tcStdout,
        });
      }
    } else {
      tcValidation = {
        passed: false,
        message: tcRuntimeError.message,
      };
      batchResults.push({
        testCaseId: tc.id,
        passed: false,
        actual: null,
        message: tcRuntimeError.message,
        stdout: tcStdout,
      });
    }

    if (tc.id === activeTestCase.id) {
      activeOutput = tcOutput;
      activeValidation = tcValidation;
      activeRuntimeError = tcRuntimeError;
      activeStdout = tcStdout;
    }
  }

  // Fallback if activeTestCase.id was not found in loop
  if (activeOutput === null && batchResults.length > 0 && !activeRuntimeError) {
    activeOutput = batchResults[0]?.actual ?? null;
  }

  const executionTimeMs = Math.round(performance.now() - execStartTime);

  return safeSanitizePayload({
    type: "EXECUTION_RESULT",
    requestId: request.requestId,
    frames: [],
    framesMap: {},
    output: sanitizeOutputForClone(activeOutput),
    validation: activeValidation,
    batchValidation: {
      passedCount,
      totalCount: allTestCases.length,
      results: batchResults,
    },
    executionTimeMs,
    error: activeRuntimeError,
    stdout: activeStdout,
  });
}

/**
 * Executes user code against a problem and test cases in the sandbox environment.
 */
export async function executeSandbox(
  request: ExecuteRequest,
): Promise<ExecuteResponse> {
  const startTime = performance.now();
  const rawCode = request.code || "";
  const code = rawCode.includes("export ") ? rawCode : `${rawCode}\nexport {};`;
  const { activeTestCase, allTestCases = [activeTestCase] } = request;
  const activeProblemJson =
    request.problemJson ||
    (request.problemDef as any)?.rawJson ||
    (request.engineConfig ? { engineConfig: request.engineConfig } : null) ||
    (request.problemDef?.engineConfig
      ? { engineConfig: request.problemDef.engineConfig }
      : null);

  let problemDef = request.problemDef;
  if (
    (!problemDef || typeof problemDef.buildInput !== "function") &&
    (request.problemJson ||
      request.engineConfig ||
      request.problemDef?.engineConfig)
  ) {
    const config =
      request.problemJson?.engineConfig ||
      request.engineConfig ||
      request.problemDef?.engineConfig;
    problemDef = createUniversalProblemDef(
      request.problemId ||
        request.problemJson?.slug ||
        request.problemDef?.id ||
        "custom",
      request.problemJson?.title ||
        request.problemDef?.title ||
        request.problemId ||
        "Problem",
      request.problemJson?.difficulty ||
        request.problemDef?.difficulty ||
        "Medium",
      request.problemJson?.category ||
        request.problemDef?.category ||
        "Universal",
      request.problemJson?.description || request.problemDef?.description || "",
      request.problemJson?.starterCode ||
        request.problemDef?.starterCodes || {
          typescript: code,
          javascript: code,
          cpp: "",
        },
      (request.problemJson?.testCases as any) ||
        (request.problemDef?.testCases as any) ||
        (request.allTestCases as any) || [request.activeTestCase as any],
      config,
      request.problemDef?.constraints as any,
    );
  }
  if (!problemDef && request.problemId) {
    problemDef = getProblemById(request.problemId);
  }

  if (!problemDef) {
    const translated = translateRuntimeError(
      new Error(
        `Problem definition not found for ID: ${request.problemId ?? "unknown"}`,
      ),
    );
    return {
      type: "EXECUTION_RESULT",
      requestId: request.requestId,
      frames: [],
      framesMap: {},
      output: null,
      executionTimeMs: Math.round(performance.now() - startTime),
      error: translated,
    };
  }

  // Pure Run Mode (Requirement 1): Execute against JSON testcases directly for the Result tab,
  // completely bypassing visualizer canvas logic, AST trace instrumentation, and frame recording.
  // Explicit mode: "debug" must never fall into executeRunMode.
  const effectiveMode: "run" | "debug" =
    request.mode ?? (request.type === "RUN" ? "run" : "debug");
  if (effectiveMode === "run") {
    return executeRunMode(request, problemDef, startTime);
  }

  // Step 1: Instrument user code
  const activeEntryFunction =
    activeProblemJson?.engineConfig?.entryFunction ||
    activeProblemJson?.engineConfig?.fnName ||
    request.engineConfig?.entryFunction ||
    request.engineConfig?.fnName ||
    problemDef?.executionConfig?.entryFunction ||
    problemDef?.engineConfig?.entryFunction ||
    problemDef?.engineConfig?.fnName ||
    problemDef?.fnName;

  const targetFnName =
    typeof activeEntryFunction === "string" &&
    activeEntryFunction.trim().length > 0
      ? activeEntryFunction.trim()
      : extractEntryFunctionName(problemDef?.starterCode) || "solve";

  // REQUIREMENT 4: Log active config right before execution
  console.log(
    "Worker Active Config:",
    activeProblemJson?.engineConfig?.entryFunction || targetFnName,
  );

  const targetLanguage = request.language || "typescript";

  let instrumentedCode = "";
  try {
    instrumentedCode = transformUserCode(
      code,
      targetFnName,
      targetLanguage,
      request.breakpoints,
    );
  } catch (err) {
    const translated = translateRuntimeError(err);
    return {
      type: "EXECUTION_RESULT",
      requestId: request.requestId,
      frames: [],
      framesMap: {},
      output: null,
      executionTimeMs: Math.round(performance.now() - startTime),
      error: translated,
    };
  }

  // Step 2: Create sandbox runner
  let runner: Function;
  try {
    runner = new Function(
      "__inputs",
      "__trace",
      `return ${instrumentedCode}(__inputs, __trace);`,
    );
  } catch (err) {
    const translated = translateRuntimeError(err);
    return {
      type: "EXECUTION_RESULT",
      requestId: request.requestId,
      frames: [],
      framesMap: {},
      output: null,
      executionTimeMs: Math.round(performance.now() - startTime),
      error: translated,
    };
  }

  // Step 3: Batch execute all test cases with full frame recording into framesMap
  // Notify client that Babel compilation & AST transformation is complete and user code execution is starting
  if (
    typeof self !== "undefined" &&
    typeof (self as any).postMessage === "function"
  ) {
    try {
      (self as any).postMessage({
        type: "EXECUTION_START",
        requestId: request.requestId,
      });
    } catch {
      // Safe ignore in non-worker environments
    }
  }

  const execStartTime = performance.now();
  const framesMap: Record<string, Frame[]> = {};
  const batchResults: BatchTestCaseResult[] = [];
  let passedCount = 0;

  let activeOutput: unknown = null;
  let activeValidation: ValidationResult | undefined = undefined;
  let activeRuntimeError: TranslatedError | null = null;
  let activeFrames: Frame[] = [];
  let activeStdout: string[] = [];

  try {
    for (const tc of allTestCases) {
    const tracker = new ExecutionTracker(request.breakpoints);
    const ListNodeClass = createInstrumentedListNodeClass(tracker);
    const TreeNodeClass = createInstrumentedTreeNodeClass(tracker);
    const GenericNodeClass = createInstrumentedGenericNodeClass(tracker);

    (tracker as any).__ListNode = ListNodeClass;
    (tracker as any).__TreeNode = TreeNodeClass;
    (tracker as any).__Node = GenericNodeClass;

    // Inject directly into Web Worker execution context before evaluating user code
    if (typeof self !== "undefined") {
      (self as any).ListNode = ListNodeClass;
      (self as any).TreeNode = TreeNodeClass;
      (self as any).Node = GenericNodeClass;
      (self as any).__pushFrame = (name: string) => tracker.pushFrame(name);
      (self as any).__popFrame = () => tracker.popFrame();
      (self as any).__recordErrorStack = (err: unknown) =>
        tracker.recordErrorStack(err);
    }
    if (typeof globalThis !== "undefined") {
      (globalThis as any).ListNode = ListNodeClass;
      (globalThis as any).TreeNode = TreeNodeClass;
      (globalThis as any).Node = GenericNodeClass;
      (globalThis as any).__pushFrame = (name: string) =>
        tracker.pushFrame(name);
      (globalThis as any).__popFrame = () => tracker.popFrame();
      (globalThis as any).__recordErrorStack = (err: unknown) =>
        tracker.recordErrorStack(err);
    }

    const tcStdout: string[] = [];
    let isStdoutTruncated = false;

    const originalLog = console.log;
    const originalWarn = console.warn;
    const originalError = console.error;

    const interceptor = (...args: unknown[]) => {
      if (tcStdout.length >= 100) {
        if (!isStdoutTruncated) {
          const warning = "[... stdout truncated: 100 lines limit reached]";
          tcStdout.push(warning);
          tracker.appendStdout(warning);
          isStdoutTruncated = true;
        }
        return;
      }
      let formatted = args.map((arg) => serializeArg(arg)).join(" ");
      if (formatted.length > 500) {
        formatted = formatted.slice(0, 500) + "...";
      }
      tcStdout.push(formatted);
      tracker.appendStdout(formatted);
    };

    console.log = interceptor;
    console.warn = interceptor;
    console.error = interceptor;

    let tcOutput: unknown = null;
    let tcOriginalInput: unknown = tc.input;
    let tcRuntimeError: TranslatedError | null = null;

    try {
      // Generate completely fresh, independent input clone so objects are never mutated across runs
      const freshTcInput =
        typeof tc.input === "object" && tc.input !== null
          ? JSON.parse(JSON.stringify(tc.input))
          : tc.input;
      const tcInput = problemDef.buildInput(freshTcInput);

      const isLinkedListProblem =
        problemDef.dataStructureCategory === "LinkedList" ||
        problemDef.visualizerType === "linked-list" ||
        problemDef.visualizerType === "mutation" ||
        (tcInput && tcInput.type === "explicit" && tcInput.head !== undefined);

      const isImplicitProblem =
        tcInput &&
        tcInput.type === "implicit" &&
        (problemDef.visualizerType === "implicit-graph" ||
          problemDef.visualizerType === "implicit-array" ||
          problemDef.category === "Implicit Linked Lists" ||
          problemDef.id === "find-the-duplicate-number" ||
          problemDef.id === "happy-number" ||
          (problemDef.trackerConfig?.implicitGraph?.enabled ?? false));

      if (tcInput && tcInput.type === "explicit" && isLinkedListProblem) {
        const rawHead = tcInput.head;
        const initialNodes = buildInitialNodesMap(rawHead);
        const proxiedHead = wrapLinkedList(rawHead, tracker);
        const initialPointers: Record<string, string | null> = proxiedHead
          ? { head: (proxiedHead as any)[NODE_ID_KEY] ?? "node_0" }
          : { head: null };

        tracker.init(initialNodes, initialPointers);
        tcOriginalInput = proxiedHead;
        tcOutput = runner([proxiedHead], tracker);

        // Fix #2: In-place void mutation validation (e.g. Reorder List #143)
        if (
          (problemDef as any).returnType === "void-mutated-head" ||
          (problemDef.visualizerType === "mutation" &&
            tcOutput === undefined) ||
          (problemDef.category === "Mutation/Reordering" &&
            tcOutput === undefined)
        ) {
          tcOutput = proxiedHead;
        }
      } else if (isImplicitProblem) {
        if (Array.isArray(tcInput.initialValue)) {
          tracker.initImplicitArray(tcInput.initialValue);
          const isReadOnly =
            (problemDef as any)?.rules?.noArrayMutation ??
            (problemDef as any)?.constraints?.rules?.noArrayMutation ??
            (problemDef?.id === "find-the-duplicate-number" ||
              (problemDef as any)?.slug === "find-the-duplicate-number");
          tracker.initImplicitArray(tcInput.initialValue, isReadOnly);
          const proxiedArray = wrapArrayProxy(tcInput.initialValue, tracker);
          tcOriginalInput = freshTcInput.nums ?? freshTcInput;
          tcOutput = runner([proxiedArray, tcInput.getNext], tracker);
        } else {
          tracker.initImplicit(tcInput.initialValue, tcInput.getNext);
          tcOriginalInput = tcInput.initialValue;
          tcOutput = runner([tcInput.initialValue, tcInput.getNext], tracker);
        }
      } else {
        // Universal debugger execution: handles arbitrary inputs (strings, primitives, multiple params)
        const runArgs = deserializeRunArgs(problemDef, freshTcInput);
        tracker.init({}, {});
        tcOriginalInput = runArgs.originalInput;
        tcOutput = runner(runArgs.args, tracker);
      }
    } catch (err: any) {
      const errorLine = tracker.getCurrentLine();
      tcRuntimeError = translateRuntimeError(err, errorLine);
      const currentFrames = tracker.getFrames();
      if (!currentFrames.some((f) => f.event === "error")) {
        tracker.recordError(tcRuntimeError.message, errorLine);
      }
    } finally {
      console.log = originalLog;
      console.warn = originalWarn;
      console.error = originalError;
    }

    const pending = tracker.flushPendingStdout();
    const caseFrames = tracker.getFrames();
    if (pending.length > 0 && caseFrames.length > 0) {
      const last = caseFrames[caseFrames.length - 1];
      last.stdout = [...(last.stdout || []), ...pending];
    }

    // Check if tracker caught an error frame (e.g. StepLimitExceeded)
    const errorFrame = caseFrames.find((f) => f.event === "error");
    if (errorFrame && !tcRuntimeError) {
      tcRuntimeError = translateRuntimeError(
        errorFrame.error?.message ?? "Runtime error",
        errorFrame.line,
      );
    }

    // Fix #3: Cap secondary test cases in framesMap to 250 frames max to prevent IPC memory bloat
    const isPrimaryCase = tc.id === activeTestCase.id;
    framesMap[tc.id] = isPrimaryCase ? caseFrames : caseFrames.slice(0, 250);

    // Validate output
    let tcValidation: ValidationResult | undefined;
    if (!tcRuntimeError) {
      try {
        if (typeof problemDef.validate === "function") {
          tcValidation = problemDef.validate(tcOutput, {
            testCase: tc,
            originalInput: tcOriginalInput,
          });
        } else if (problemDef.engineConfig) {
          const driver = new UniversalEngineDriver(
            problemDef.engineConfig,
            problemDef.constraints as any,
          );
          tcValidation = driver.validate(
            tcOutput,
            tc.expected,
            tcOriginalInput,
          );
        }

        let isPassed = extractStrictBooleanPassed(tcValidation);

        // Check for illegal array mutations in read-only problems (D-07)
        if (tracker.hasIllegalArrayMutation()) {
          isPassed = false;
          tcValidation = {
            passed: false,
            actual: tcOutput,
            message:
              "Illegal array mutation: The input array must be treated as read-only.",
          };
        }

        // Engine-Level Strict Type & Equality Guard:
        const expected = tc.expected;
        if (typeof expected === "boolean") {
          if (typeof tcOutput !== "boolean" || tcOutput !== expected) {
            isPassed = false;
            tcValidation = {
              passed: false,
              actual: tcOutput,
              message: `Expected boolean ${expected}, but got ${tcOutput === null ? "null" : tcOutput === undefined ? "undefined" : typeof tcOutput + " (" + String(tcOutput) + ")"}`,
            };
          }
        } else if (expected === null && tcOutput !== null) {
          isPassed = false;
          tcValidation = {
            passed: false,
            actual: tcOutput,
            message: `Expected null, but got ${tcOutput === undefined ? "undefined" : String(tcOutput)}`,
          };
        } else if (
          typeof expected === "number" ||
          typeof expected === "string"
        ) {
          const isNodeRefReturn =
            (problemDef as any).returnType === "ListNodeRef" ||
            (problemDef as any).returnType === "ListNode" ||
            problemDef.engineConfig?.returnContract?.type === "ListNodeRef" ||
            problemDef.engineConfig?.returnContract?.comparator ===
              "node-reference-id" ||
            (tcOutput !== null &&
              typeof tcOutput === "object" &&
              "val" in tcOutput);

          if (!isNodeRefReturn && tcOutput !== expected) {
            isPassed = false;
            tcValidation = {
              passed: false,
              actual: tcOutput,
              message: `Expected ${String(expected)}, but got ${String(tcOutput)}`,
            };
          }
        }

        if (tcValidation) {
          tcValidation.passed = isPassed === true;
        }

        if (isPassed === true) passedCount++;
        batchResults.push({
          testCaseId: tc.id,
          passed: isPassed === true,
          actual: sanitizeOutputForClone(tcOutput),
          message: tcValidation?.message,
          stdout: tcStdout,
        });
      } catch (err) {
        tcValidation = {
          passed: false,
          message: `Validation failed: ${String(err)}`,
        };
        batchResults.push({
          testCaseId: tc.id,
          passed: false,
          actual: sanitizeOutputForClone(tcOutput),
          message: tcValidation.message,
          stdout: tcStdout,
        });
      }
    } else {
      tcValidation = {
        passed: false,
        message: tcRuntimeError.message,
      };
      batchResults.push({
        testCaseId: tc.id,
        passed: false,
        actual: null,
        message: tcRuntimeError.message,
        stdout: tcStdout,
      });
    }

    if (tc.id === activeTestCase.id) {
      activeOutput = tcOutput;
      activeValidation = tcValidation;
      activeRuntimeError = tcRuntimeError;
      activeFrames = caseFrames;
      activeStdout = tcStdout;
    }
  }
  } finally {
    restoreDefaultWorkerGlobals();
  }

  // Fallback if activeTestCase.id was not found in loop
  if (activeFrames.length === 0 && allTestCases.length > 0) {
    const firstCase = allTestCases[0];
    activeFrames = framesMap[firstCase.id] ?? [];
    activeOutput = batchResults[0]?.actual ?? null;
  }

  const executionTimeMs = Math.round(performance.now() - execStartTime);

  return safeSanitizePayload({
    type: "EXECUTION_RESULT",
    requestId: request.requestId,
    frames: activeFrames,
    framesMap,
    output: sanitizeOutputForClone(activeOutput),
    validation: activeValidation,
    batchValidation: {
      passedCount,
      totalCount: allTestCases.length,
      results: batchResults,
    },
    executionTimeMs,
    error: activeRuntimeError,
    stdout: activeStdout,
  });
}

export function safeSanitizePayload<T>(payload: T): T {
  const seenAncestors = new Set<unknown>();

  function sanitize(val: unknown): unknown {
    if (val === null || val === undefined) return val;
    if (typeof val === "function") {
      return `[Function${val.name ? `: ${val.name}` : ""}]`;
    }
    if (typeof val === "symbol") {
      return val.toString();
    }
    if (typeof val === "bigint") {
      return `${val.toString()}n`;
    }
    if (typeof val !== "object") {
      return val;
    }

    if (seenAncestors.has(val)) {
      return "[Circular]";
    }

    if (val instanceof Map || (val as any)?.__rawMap instanceof Map) {
      const mapObj = (val as any)?.__rawMap ?? val;
      const entries: Array<{
        key: string;
        keyType: string;
        val: unknown;
        valType: string;
      }> = [];
      mapObj.forEach((v: unknown, k: unknown) => {
        entries.push({
          key:
            typeof k === "object" && k !== null ? JSON.stringify(k) : String(k),
          keyType: typeof k,
          val: sanitize(v),
          valType: typeof v,
        });
      });
      return {
        __type: "Map",
        size: mapObj.size,
        entries,
      };
    }

    // Check if it is a ListNode or Proxy with val / next
    if ("val" in (val as any) && "next" in (val as any)) {
      const values: number[] = [];
      const nodeSeen = new Set<unknown>();
      let curr: any = val;
      let hasCycle = false;
      while (curr && typeof curr === "object" && "val" in curr) {
        if (nodeSeen.has(curr)) {
          hasCycle = true;
          break;
        }
        nodeSeen.add(curr);
        values.push(curr.val);
        curr = curr.next;
      }
      return {
        __type: "ListNode",
        values,
        hasCycle,
      };
    }

    seenAncestors.add(val);

    try {
      if (Array.isArray(val)) {
        return val.map((item) => sanitize(item));
      }

      const copy: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(val)) {
        copy[k] = sanitize(v);
      }
      return copy;
    } finally {
      seenAncestors.delete(val);
    }
  }

  try {
    return sanitize(payload) as T;
  } catch (err) {
    console.warn(
      "[CodePrism Worker] Failed deep payload sanitization, fallback to basic clone:",
      err,
    );
    return payload;
  }
}

// In Web Worker context, listen for message events
if (typeof self !== "undefined" && "addEventListener" in self) {
  try {
    self.postMessage({ type: "WORKER_READY" });
  } catch {
    // Safe ignore
  }

  self.addEventListener(
    "message",
    async (event: MessageEvent<ExecuteRequest>) => {
      if (event.data?.type === "EXECUTE" || event.data?.type === "RUN") {
        try {
          const response = await executeSandbox(event.data);
          const safePayload = safeSanitizePayload({
            ...response,
            requestId: response.requestId ?? event.data?.requestId,
          });
          self.postMessage(safePayload);
        } catch (err: any) {
          const translated = translateRuntimeError(err);
          const errorResponse = safeSanitizePayload({
            type: "EXECUTION_RESULT",
            requestId: event.data?.requestId,
            frames: [],
            framesMap: {},
            output: null,
            executionTimeMs: 0,
            error: translated,
          });
          self.postMessage(errorResponse);
        }
      }
    },
  );
}
