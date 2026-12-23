import {
  ExecuteRequest,
  ExecuteResponse,
  executeSandbox,
} from "./executor.worker";
import { translateRuntimeError } from "./error-translator";

export const INIT_TIMEOUT = 20000;
export const EXEC_TIMEOUT = 3000;
export const MAX_EXECUTION_TIME = EXEC_TIMEOUT;

let activeWorker: Worker | null = null;
let activeWatchdogTimer: ReturnType<typeof setTimeout> | null = null;
let inFlightExecution: {
  requestId: string;
  mode: "run" | "debug";
  settleCancelled: () => void;
} | null = null;
let requestSeq = 0;

/**
 * Returns the active singleton Web Worker or creates a new one.
 */
export function getOrCreateWorker(): Worker {
  if (!activeWorker) {
    activeWorker = new Worker(
      new URL("./executor.worker.ts", import.meta.url),
      { type: "module" },
    );
  }
  return activeWorker;
}

/**
 * Explicitly terminates the current worker instance and clears the reference.
 */
export function terminateWorker(): void {
  if (activeWatchdogTimer) {
    clearTimeout(activeWatchdogTimer);
    activeWatchdogTimer = null;
  }
  if (activeWorker) {
    activeWorker.onmessage = null;
    activeWorker.onerror = null;
    activeWorker.terminate();
    activeWorker = null;
  }
}

/**
 * Cancels any currently in-flight worker execution, settles its pending promise
 * with `{ cancelled: true }`, and forcibly terminates the worker thread so a
 * fresh worker is created for subsequent executions.
 */
export function cancelActiveExecution(): void {
  if (inFlightExecution) {
    const active = inFlightExecution;
    inFlightExecution = null;
    active.settleCancelled();
    terminateWorker();
  }
}

const dispatchTimestamps: number[] = [];

/**
 * Checks if a worker dispatch is permitted under the 2 runs per 5000ms rate limit.
 * Returns the exact seconds remaining if rate limited, or null if allowed.
 */
export function checkWorkerDispatchRateLimit(): number | null {
  const now = Date.now();
  while (dispatchTimestamps.length > 0 && now - dispatchTimestamps[0] >= 5000) {
    dispatchTimestamps.shift();
  }
  if (dispatchTimestamps.length >= 2) {
    const oldest = dispatchTimestamps[0];
    const remainingMs = 5000 - (now - oldest);
    return Math.max(1, Math.ceil(remainingMs / 1000));
  }
  dispatchTimestamps.push(now);
  return null;
}

export function resetWorkerDispatchRateLimit(): void {
  dispatchTimestamps.length = 0;
}

/**
 * Executes user code safely in a Web Worker with an authoritative 2000ms watchdog timer.
 *
 * @param request Execution request containing user code, problem definition, and test cases
 * @returns Promise resolving to the ExecutionResponse
 */
export async function executeCode(
  request: ExecuteRequest,
): Promise<ExecuteResponse> {
  // Ensure user code is treated as an isolated ES module across runs (avoids TS2393 duplicate function implementation)
  const userCode = request.code || "";
  const codeWithModuleScope = userCode.includes("export ")
    ? userCode
    : `${userCode}\nexport {};`;

  const effectiveMode: "run" | "debug" =
    request.mode ?? (request.type === "RUN" ? "run" : "debug");
  const requestId = request.requestId ?? `req_${++requestSeq}_${Date.now()}`;

  const scopedRequest: ExecuteRequest = {
    ...request,
    requestId,
    mode: effectiveMode,
    code: codeWithModuleScope,
  };

  // If running in an environment without Worker support (e.g. Bun test runner or SSR),
  // execute directly in the sandbox context.
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return executeSandbox(scopedRequest);
  }

  // Strict Web Worker dispatch rate limit: max 2 runs per 5 seconds (unless authorized by store)
  if (!request.bypassRateLimit) {
    const rateLimitedRemaining = checkWorkerDispatchRateLimit();
    if (rateLimitedRemaining !== null) {
      return {
        type: "EXECUTION_RESULT",
        requestId,
        frames: [],
        framesMap: {},
        output: null,
        error: {
          type: "RateLimitError",
          message: "Whoa, too fast! Please wait a few seconds.",
          line: 1,
          hint: `Please wait ${rateLimitedRemaining}s before running again.`,
        },
        executionTimeMs: 0,
      };
    }
  }

  // Supersede any in-flight or busy/stale worker before starting a new request
  if (inFlightExecution) {
    cancelActiveExecution();
  } else if (
    activeWorker &&
    (activeWorker.onmessage !== null || activeWorker.onerror !== null)
  ) {
    terminateWorker();
  }

  const worker = getOrCreateWorker();

  return new Promise<ExecuteResponse>((resolve) => {
    let isSettled = false;
    let hasExecutionStarted = false;

    const cleanup = () => {
      if (activeWatchdogTimer) {
        clearTimeout(activeWatchdogTimer);
        activeWatchdogTimer = null;
      }
      if (inFlightExecution?.requestId === requestId) {
        inFlightExecution = null;
      }
      worker.onmessage = null;
      worker.onerror = null;
    };

    const settleCancelled = () => {
      if (isSettled) return;
      isSettled = true;
      cleanup();
      resolve({
        type: "EXECUTION_RESULT",
        requestId,
        frames: [],
        framesMap: {},
        output: null,
        error: null,
        executionTimeMs: 0,
        cancelled: true,
      });
    };

    inFlightExecution = {
      requestId,
      mode: effectiveMode,
      settleCancelled,
    };

    const handleTimeout = () => {
      if (isSettled) return;
      isSettled = true;
      cleanup();

      // Forcibly terminate unresponsive worker thread
      terminateWorker();

      // Immediately recreate worker instance to ensure fresh state for next execution
      try {
        if (typeof window !== "undefined" && typeof Worker !== "undefined") {
          getOrCreateWorker();
        }
      } catch {
        // Safe fallback in non-browser environments
      }

      if (!hasExecutionStarted) {
        // Init timeout (20s) triggered before user code began executing
        const networkError = translateRuntimeError(
          new Error(
            "Network Error: Engine initialization timed out. Your internet might be too slow to download the execution dependencies.",
          ),
        );

        resolve({
          type: "EXECUTION_RESULT",
          requestId,
          frames: [],
          framesMap: {},
          output: null,
          error: networkError,
          executionTimeMs: INIT_TIMEOUT,
        });
      } else {
        // Strict execution timeout (3000ms guillotine) triggered while user code was running
        const timeoutError = translateRuntimeError(
          new Error(
            "Time Limit Exceeded (TLE) / Infinite Loop detected: Code exceeded 3000ms execution limit.",
          ),
        );

        resolve({
          type: "EXECUTION_RESULT",
          requestId,
          frames: [],
          framesMap: {},
          output: null,
          error: timeoutError,
          executionTimeMs: EXEC_TIMEOUT,
        });
      }
    };

    // Initial startup watchdog: 20000ms allowed for Web Worker to download dependencies & initialize Babel
    activeWatchdogTimer = setTimeout(handleTimeout, INIT_TIMEOUT);

    worker.onmessage = (event: MessageEvent<any>) => {
      const data = event.data;
      if (!data) return;

      if (data.type === "WORKER_READY") {
        return;
      }

      if (data.requestId && data.requestId !== requestId) {
        return;
      }

      if (data.type === "EXECUTION_START") {
        // Worker has finished downloading & preparing dependencies and has begun executing user code
        // Arm strict EXEC_TIMEOUT (3000ms) watchdog
        hasExecutionStarted = true;
        if (activeWatchdogTimer) clearTimeout(activeWatchdogTimer);
        activeWatchdogTimer = setTimeout(handleTimeout, EXEC_TIMEOUT);
        return;
      }

      if (isSettled) return;
      isSettled = true;
      cleanup();
      resolve(data);
    };

    worker.onerror = (err: ErrorEvent) => {
      if (isSettled) return;
      isSettled = true;
      cleanup();
      terminateWorker();

      resolve({
        type: "EXECUTION_RESULT",
        requestId,
        frames: [],
        framesMap: {},
        output: null,
        error: translateRuntimeError(err.message || "Worker thread error"),
        executionTimeMs: 0,
      });
    };

    const serializableRequest: ExecuteRequest = {
      type: request.type || "EXECUTE",
      requestId,
      code: codeWithModuleScope,
      problemId: request.problemId || request.problemDef?.id || "",
      activeTestCase: request.activeTestCase,
      allTestCases: request.allTestCases,
      engineConfig:
        request.engineConfig ||
        request.problemDef?.engineConfig ||
        request.problemJson?.engineConfig,
      problemJson: request.problemJson ||
        (request.problemDef as any)?.rawJson || {
          engineConfig:
            request.engineConfig || request.problemDef?.engineConfig,
        },
      breakpoints: request.breakpoints,
      language: request.language,
      mode: effectiveMode,
    };

    try {
      worker.postMessage(serializableRequest);
    } catch (err: any) {
      if (isSettled) return;
      isSettled = true;
      cleanup();
      resolve({
        type: "EXECUTION_RESULT",
        requestId,
        frames: [],
        framesMap: {},
        output: null,
        error: translateRuntimeError(err),
        executionTimeMs: 0,
      });
    }
  });
}
