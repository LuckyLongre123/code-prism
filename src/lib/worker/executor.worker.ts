import {
  Frame,
  NodeData,
  ProblemDef,
  TestCase,
  ValidationResult,
  ListNode,
} from '@/types';
import { transformUserCode } from '@/lib/instrumentation/babel-transformer';
import {
  ExecutionTracker,
  wrapLinkedList,
  NODE_ID_KEY,
} from '@/lib/tracker';
import {
  translateRuntimeError,
  TranslatedError,
} from './error-translator';
import { getProblemById } from '@/problems/registry';

export interface ExecuteRequest {
  type: 'EXECUTE';
  code: string;
  problemId?: string;
  problemDef?: ProblemDef;
  activeTestCase: TestCase;
  allTestCases?: TestCase[];
}

export interface BatchTestCaseResult {
  testCaseId: string;
  passed: boolean;
  actual?: unknown;
  message?: string;
}

export interface ExecuteResponse {
  type: 'EXECUTION_RESULT';
  frames: Frame[];
  output: unknown;
  validation?: ValidationResult;
  batchValidation?: {
    passedCount: number;
    totalCount: number;
    results: BatchTestCaseResult[];
  };
  executionTimeMs: number;
  error: TranslatedError | null;
}

/**
 * Creates a lightweight no-op tracker for fast batch execution of secondary test cases.
 */
function createFastTracker(): ExecutionTracker {
  return {
    init: () => {},
    initImplicit: () => {},
    line: () => true,
    setVar: (_name: string, val: unknown) => val,
    recordMutation: () => {},
    returnVal: (val: unknown) => val,
    recordError: () => {},
    checkStepLimit: () => {},
    getCurrentLine: () => 1,
    getFrames: () => [],
    snapshotNodes: () => ({}),
    registerNewNode: (_val: number) => 'runtime_node',
  } as unknown as ExecutionTracker;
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
  if (typeof val !== 'object' && typeof val !== 'function') return val;
  if (typeof val === 'function') return '[Function]';

  // Check if it is a ListNode or Proxy with val / next
  if ('val' in (val as any)) {
    const values: number[] = [];
    const seen = new Set<unknown>();
    let curr: any = val;
    let hasCycle = false;
    while (curr && typeof curr === 'object' && 'val' in curr) {
      if (seen.has(curr)) {
        hasCycle = true;
        break;
      }
      seen.add(curr);
      values.push(curr.val);
      curr = curr.next;
    }
    return {
      __type: 'ListNode',
      values,
      hasCycle,
    };
  }

  if (Array.isArray(val)) {
    return val.map(sanitizeOutputForClone);
  }

  const sanitized: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(val)) {
    if (typeof v !== 'function') {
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
    val === 'false' ||
    val === 0 ||
    val === '0' ||
    val === null ||
    val === undefined ||
    val === ''
  ) {
    return false;
  }
  if (typeof val === 'object' && val !== null && 'passed' in val) {
    const p = (val as any).passed;
    if (p === true) return true;
    if (
      p === false ||
      p === 'false' ||
      p === 0 ||
      p === '0' ||
      p === null ||
      p === undefined ||
      p === ''
    ) {
      return false;
    }
    return p === true;
  }
  return false;
}

/**
 * Executes user code against a problem and test cases in the sandbox environment.
 */
export async function executeSandbox(
  request: ExecuteRequest
): Promise<ExecuteResponse> {
  const startTime = performance.now();
  const { code, activeTestCase, allTestCases = [activeTestCase] } = request;
  const problemDef =
    request.problemDef ??
    (request.problemId ? getProblemById(request.problemId) : undefined);

  if (!problemDef) {
    const translated = translateRuntimeError(
      new Error(`Problem definition not found for ID: ${request.problemId ?? 'unknown'}`)
    );
    return {
      type: 'EXECUTION_RESULT',
      frames: [],
      output: null,
      executionTimeMs: Math.round(performance.now() - startTime),
      error: translated,
    };
  }

  // Step 1: Instrument user code
  let instrumentedCode = '';
  try {
    instrumentedCode = transformUserCode(code);
  } catch (err) {
    const translated = translateRuntimeError(err);
    return {
      type: 'EXECUTION_RESULT',
      frames: [],
      output: null,
      executionTimeMs: Math.round(performance.now() - startTime),
      error: translated,
    };
  }

  // Step 2: Create sandbox runner
  let runner: Function;
  try {
    runner = new Function('__inputs', '__trace', `return ${instrumentedCode}(__inputs, __trace);`);
  } catch (err) {
    const translated = translateRuntimeError(err);
    return {
      type: 'EXECUTION_RESULT',
      frames: [],
      output: null,
      executionTimeMs: Math.round(performance.now() - startTime),
      error: translated,
    };
  }

  // Step 3: Execute active test case with full frame recording
  const tracker = new ExecutionTracker();
  let activeOutput: unknown = null;
  let activeOriginalInput: unknown = activeTestCase.input;
  let runtimeError: TranslatedError | null = null;

  try {
    // Generate completely fresh, independent input clone so objects are never mutated across runs
    const freshActiveInput =
      typeof activeTestCase.input === 'object' && activeTestCase.input !== null
        ? JSON.parse(JSON.stringify(activeTestCase.input))
        : activeTestCase.input;
    const problemInput = problemDef.buildInput(freshActiveInput);

    if (problemInput.type === 'explicit') {
      const rawHead = problemInput.head;
      const initialNodes = buildInitialNodesMap(rawHead);
      const proxiedHead = wrapLinkedList(rawHead, tracker);
      const initialPointers: Record<string, string | null> = proxiedHead
        ? { head: (proxiedHead as any)[NODE_ID_KEY] ?? 'node_0' }
        : { head: null };

      tracker.init(initialNodes, initialPointers);
      activeOriginalInput = proxiedHead;
      activeOutput = runner([proxiedHead], tracker);
    } else {
      tracker.initImplicit(problemInput.initialValue, problemInput.getNext);
      activeOriginalInput = problemInput.initialValue;
      activeOutput = runner([problemInput.initialValue], tracker);
    }
  } catch (err: any) {
    runtimeError = translateRuntimeError(err, tracker.getCurrentLine());
  }

  // Check if tracker caught an error frame (e.g. StepLimitExceeded)
  const frames = tracker.getFrames();
  const errorFrame = frames.find((f) => f.event === 'error');
  if (errorFrame && !runtimeError) {
    runtimeError = translateRuntimeError(
      errorFrame.error?.message ?? 'Runtime error',
      errorFrame.line
    );
  }

  // Validate active test case output
  let activeValidation: ValidationResult | undefined;
  if (!runtimeError) {
    try {
      activeValidation = problemDef.validate(activeOutput, {
        testCase: activeTestCase,
        originalInput: activeOriginalInput,
      });

      let isPassed = extractStrictBooleanPassed(activeValidation);

      // Engine-Level Strict Type & Equality Guard:
      // Guarantee that null/undefined, strings, or mismatched types never loosely pass when boolean or primitive is expected
      const expected = activeTestCase.expected;
      if (typeof expected === 'boolean') {
        if (typeof activeOutput !== 'boolean' || activeOutput !== expected) {
          isPassed = false;
          activeValidation = {
            passed: false,
            actual: activeOutput,
            message: `Expected boolean ${expected}, but got ${activeOutput === null ? 'null' : activeOutput === undefined ? 'undefined' : typeof activeOutput + ' (' + String(activeOutput) + ')'}`,
          };
        }
      } else if (expected === null && activeOutput !== null) {
        isPassed = false;
        activeValidation = {
          passed: false,
          actual: activeOutput,
          message: `Expected null, but got ${activeOutput === undefined ? 'undefined' : String(activeOutput)}`,
        };
      } else if (typeof expected === 'number' || typeof expected === 'string') {
        if (activeOutput !== expected) {
          isPassed = false;
          activeValidation = {
            passed: false,
            actual: activeOutput,
            message: `Expected ${String(expected)}, but got ${String(activeOutput)}`,
          };
        }
      }

      if (activeValidation) {
        activeValidation.passed = isPassed === true;
      }
    } catch (err) {
      activeValidation = {
        passed: false,
        message: `Validation failed: ${String(err)}`,
      };
    }
  } else {
    activeValidation = {
      passed: false,
      message: runtimeError.message,
    };
  }

  // Step 4: Batch test case validation (D-06)
  const batchResults: BatchTestCaseResult[] = [];
  let passedCount = 0;

  for (const tc of allTestCases) {
    if (tc.id === activeTestCase.id) {
      const isPassed = activeValidation?.passed === true;
      if (isPassed === true) passedCount++;
      batchResults.push({
        testCaseId: tc.id,
        passed: isPassed === true,
        actual: sanitizeOutputForClone(activeOutput),
        message: activeValidation?.message,
      });
      continue;
    }

    if (runtimeError) {
      batchResults.push({
        testCaseId: tc.id,
        passed: false,
        actual: null,
        message: runtimeError.message,
      });
      continue;
    }

    // Execute secondary test cases with fast tracker
    try {
      const fastTracker = createFastTracker();
      // Ensure buildInput is called to generate a completely fresh, independent Linked List graph
      // (new ListNode instances) for EVERY single test case in the batch loop.
      // Deep clone tc.input to guarantee inputs are never mutated and shared across testcase runs.
      const freshTcInput =
        typeof tc.input === 'object' && tc.input !== null
          ? JSON.parse(JSON.stringify(tc.input))
          : tc.input;
      const tcInput = problemDef.buildInput(freshTcInput);
      let tcOutput: unknown;
      let tcOriginalInput: unknown = freshTcInput;

      if (tcInput.type === 'explicit') {
        const proxiedHead = wrapLinkedList(tcInput.head, fastTracker);
        tcOriginalInput = proxiedHead;
        tcOutput = runner([proxiedHead], fastTracker);
      } else {
        fastTracker.initImplicit(tcInput.initialValue, tcInput.getNext);
        tcOriginalInput = tcInput.initialValue;
        tcOutput = runner([tcInput.initialValue], fastTracker);
      }

      let tcValidation = problemDef.validate(tcOutput, {
        testCase: tc,
        originalInput: tcOriginalInput,
      });

      let isPassed = extractStrictBooleanPassed(tcValidation);

      // Strict Engine-Level Check for batch cases
      const tcExpected = tc.expected;
      if (typeof tcExpected === 'boolean') {
        if (typeof tcOutput !== 'boolean' || tcOutput !== tcExpected) {
          isPassed = false;
          tcValidation = {
            passed: false,
            actual: tcOutput,
            message: `Expected boolean ${tcExpected}, but got ${tcOutput === null ? 'null' : tcOutput === undefined ? 'undefined' : typeof tcOutput}`,
          };
        }
      } else if (tcExpected === null && tcOutput !== null) {
        isPassed = false;
        tcValidation = {
          passed: false,
          actual: tcOutput,
          message: `Expected null, but got ${tcOutput === undefined ? 'undefined' : String(tcOutput)}`,
        };
      } else if (typeof tcExpected === 'number' || typeof tcExpected === 'string') {
        if (tcOutput !== tcExpected) {
          isPassed = false;
          tcValidation = {
            passed: false,
            actual: tcOutput,
            message: `Expected ${String(tcExpected)}, but got ${String(tcOutput)}`,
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
      });
    } catch (err) {
      batchResults.push({
        testCaseId: tc.id,
        passed: false,
        actual: null,
        message: String(err),
      });
    }
  }

  const executionTimeMs = Math.round(performance.now() - startTime);

  return safeSanitizePayload({
    type: 'EXECUTION_RESULT',
    frames,
    output: sanitizeOutputForClone(activeOutput),
    validation: activeValidation,
    batchValidation: {
      passedCount,
      totalCount: allTestCases.length,
      results: batchResults,
    },
    executionTimeMs,
    error: runtimeError,
  });
}

export function safeSanitizePayload<T>(payload: T): T {
  const seen = new WeakSet();

  const replacer = (_key: string, value: unknown): unknown => {
    if (typeof value === 'function') {
      return `[Function${value.name ? `: ${value.name}` : ''}]`;
    }
    if (typeof value === 'symbol') {
      return value.toString();
    }
    if (typeof value === 'bigint') {
      return `${value.toString()}n`;
    }
    if (typeof value === 'undefined') {
      return null;
    }
    if (typeof value === 'object' && value !== null) {
      if (seen.has(value)) {
        return '[Circular]';
      }
      seen.add(value);

      // Check if it is a ListNode or Proxy with val / next
      if ('val' in (value as any) && 'next' in (value as any)) {
        const values: number[] = [];
        const nodeSeen = new Set<unknown>();
        let curr: any = value;
        let hasCycle = false;
        while (curr && typeof curr === 'object' && 'val' in curr) {
          if (nodeSeen.has(curr)) {
            hasCycle = true;
            break;
          }
          nodeSeen.add(curr);
          values.push(curr.val);
          curr = curr.next;
        }
        return {
          __type: 'ListNode',
          values,
          hasCycle,
        };
      }
    }
    return value;
  };

  try {
    const jsonString = JSON.stringify(payload, replacer);
    return JSON.parse(jsonString);
  } catch (err) {
    console.warn('[AlgoTrace Worker] Failed deep payload sanitization, fallback to basic clone:', err);
    return payload;
  }
}

// In Web Worker context, listen for message events
if (typeof self !== 'undefined' && 'addEventListener' in self) {
  self.addEventListener('message', async (event: MessageEvent<ExecuteRequest>) => {
    if (event.data?.type === 'EXECUTE') {
      try {
        const response = await executeSandbox(event.data);
        const safePayload = safeSanitizePayload(response);
        self.postMessage(safePayload);
      } catch (err: any) {
        const translated = translateRuntimeError(err);
        const errorResponse = safeSanitizePayload({
          type: 'EXECUTION_RESULT',
          frames: [],
          output: null,
          executionTimeMs: 0,
          error: translated,
        });
        self.postMessage(errorResponse);
      }
    }
  });
}
