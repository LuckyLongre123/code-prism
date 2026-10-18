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

    try {
      worker.postMessage(serializableRequest);
    } catch (err: any) {
      if (isSettled) return;
      isSettled = true;
      cleanup();
      resolve({
        type: 'EXECUTION_RESULT',
        frames: [],
        output: null,
        error: translateRuntimeError(err),
        executionTimeMs: 0,
      });
    }
  });
}
