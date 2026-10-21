import {
  ExecuteRequest,
  ExecuteResponse,
  executeSandbox,
} from './executor.worker';
import { translateRuntimeError } from './error-translator';

export const MAX_EXECUTION_TIME = 2000;

let activeWorker: Worker | null = null;

/**
 * Returns the active singleton Web Worker or creates a new one.
 */
export function getOrCreateWorker(): Worker {
  if (!activeWorker) {
    activeWorker = new Worker(
      new URL('./executor.worker.ts', import.meta.url),
      { type: 'module' }
    );
  }
  return activeWorker;
}

/**
 * Explicitly terminates the current worker instance and clears the reference.
 */
export function terminateWorker(): void {
  if (activeWorker) {
    activeWorker.terminate();
    activeWorker = null;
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
  request: ExecuteRequest
): Promise<ExecuteResponse> {
  // If running in an environment without Worker support (e.g. Bun test runner or SSR),
  // execute directly in the sandbox context.
  if (typeof window === 'undefined' || typeof Worker === 'undefined') {
    return executeSandbox(request);
  }

  const worker = getOrCreateWorker();

  return new Promise<ExecuteResponse>((resolve) => {
    let watchdogTimer: any = null;
    let isSettled = false;

    const cleanup = () => {
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      worker.onmessage = null;
      worker.onerror = null;
    };

    // Authoritative 2000ms Watchdog Timer
    watchdogTimer = setTimeout(() => {
      if (isSettled) return;
      isSettled = true;
      cleanup();

      // Forcibly terminate unresponsive worker thread
      terminateWorker();

      const timeoutError = translateRuntimeError(
        new Error('TimeLimitExceeded: Execution timed out (2000ms).')
      );

      resolve({
        type: 'EXECUTION_RESULT',
        frames: [],
        framesMap: {},
        output: null,
        error: timeoutError,
        executionTimeMs: MAX_EXECUTION_TIME,
      });
    }, MAX_EXECUTION_TIME);

    worker.onmessage = (event: MessageEvent<ExecuteResponse>) => {
      if (isSettled) return;
      isSettled = true;
      cleanup();
      resolve(event.data);
    };

    worker.onerror = (err: ErrorEvent) => {
      if (isSettled) return;
      isSettled = true;
      cleanup();

      resolve({
        type: 'EXECUTION_RESULT',
        frames: [],
        framesMap: {},
        output: null,
        error: translateRuntimeError(err.message || 'Worker thread error'),
        executionTimeMs: 0,
      });
    };

    const serializableRequest: ExecuteRequest = {
      type: 'EXECUTE',
      code: request.code,
      problemId: request.problemId || request.problemDef?.id || '',
      activeTestCase: request.activeTestCase,
      allTestCases: request.allTestCases,
    };

    // Strict Web Worker dispatch rate limit: max 2 runs per 5 seconds
    const rateLimitedRemaining = checkWorkerDispatchRateLimit();
    if (rateLimitedRemaining !== null) {
      if (isSettled) return;
      isSettled = true;
      cleanup();
      resolve({
        type: 'EXECUTION_RESULT',
        frames: [],
        framesMap: {},
        output: null,
        error: {
          type: 'RateLimitError',
          message: 'Whoa, too fast! Please wait a few seconds.',
          line: 1,
          hint: `Please wait ${rateLimitedRemaining}s before running again.`,
        },
        executionTimeMs: 0,
      });
      return;
    }

    try {
      worker.postMessage(serializableRequest);
    } catch (err: any) {
      if (isSettled) return;
      isSettled = true;
      cleanup();
      resolve({
        type: 'EXECUTION_RESULT',
        frames: [],
        framesMap: {},
        output: null,
        error: translateRuntimeError(err),
        executionTimeMs: 0,
      });
    }
  });
}
