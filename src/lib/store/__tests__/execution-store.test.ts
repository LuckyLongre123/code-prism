import { describe, it, expect, beforeEach } from 'bun:test';
import { useExecutionStore } from '../execution-store';
import { getProblemById } from '@/problems/registry';

describe('Zustand Execution Store Lifecycle', () => {
  const problem = getProblemById('linked-list-cycle')!;

  beforeEach(() => {
    useExecutionStore.getState().resetExecution();
    useExecutionStore.getState().setActiveTab('testcase');
    useExecutionStore.getState().setCurrentCode('');
    useExecutionStore.getState().setCurrentProblem(null);
  });

  it('initializes with clean default execution states', () => {
    const state = useExecutionStore.getState();
    expect(state.isRunning).toBe(false);
    expect(state.frames).toEqual([]);
    expect(state.executionResult).toBeNull();
    expect(state.activeTab).toBe('testcase');
    expect(state.activeTestCaseIndex).toBe(0);
  });

  it('normalizes tab names in setActiveTab', () => {
    const { setActiveTab } = useExecutionStore.getState();

    setActiveTab('visualizer');
    expect(useExecutionStore.getState().activeTab).toBe('visualizer');

    setActiveTab('testcases');
    expect(useExecutionStore.getState().activeTab).toBe('testcase');

    setActiveTab('testresult');
    expect(useExecutionStore.getState().activeTab).toBe('result');

    setActiveTab('result');
    expect(useExecutionStore.getState().activeTab).toBe('result');
  });

  it('updates activeTestCaseIndex correctly', () => {
    const { setActiveTestCaseIndex } = useExecutionStore.getState();
    setActiveTestCaseIndex(2);
    expect(useExecutionStore.getState().activeTestCaseIndex).toBe(2);
  });

  it('executes user code, switches tab to result, logs frames, and updates executionResult', async () => {
    const solution = `
      function hasCycle(head: ListNode | null): boolean {
        let slow = head;
        let fast = head;
        while (fast !== null && fast.next !== null) {
          slow = slow.next;
          fast = fast.next.next;
          if (slow === fast) return true;
        }
        return false;
      }
    `;

    // Spy on console.log to verify D-05 console output
    const originalLog = console.log;
    let loggedFrames: unknown = null;
    console.log = (...args: unknown[]) => {
      if (args[0] === '[AlgoTrace Execution Frames]:') {
        loggedFrames = args[1];
      }
    };

    try {
      await useExecutionStore.getState().runExecution(problem, solution);

      const state = useExecutionStore.getState();
      expect(state.isRunning).toBe(false);
      expect(state.activeTab).toBe('result');
      expect(state.frames.length).toBeGreaterThan(0);
      expect(state.executionResult).not.toBeNull();
      expect(state.executionResult?.validation?.passed).toBe(true);
      expect(state.executionResult?.batchValidation?.totalCount).toBeGreaterThan(0);
      expect(loggedFrames).not.toBeNull();
      expect(Array.isArray(loggedFrames)).toBe(true);
    } finally {
      console.log = originalLog;
    }
  });

  it('intercepts runtime error and translates it safely in executionResult', async () => {
    const faultyCode = `
      function hasCycle(head: ListNode | null): boolean {
        let dummy = null;
        return dummy.next;
      }
    `;

    await useExecutionStore.getState().runExecution(problem, faultyCode);

    const state = useExecutionStore.getState();
    expect(state.isRunning).toBe(false);
    expect(state.activeTab).toBe('result');
    expect(state.executionResult).not.toBeNull();
    expect(state.executionResult?.error).not.toBeNull();
    expect(state.executionResult?.error?.type).toBe('NullPointerError');
  });

  it('resets execution state and activeTab on reset()', () => {
    useExecutionStore.setState({
      frames: [{ step: 1, line: 1, event: 'init', nodes: {}, pointers: {}, variables: {} }],
      isRunning: true,
      activeTab: 'result',
      executionResult: {
        type: 'EXECUTION_RESULT',
        frames: [],
        output: null,
        executionTimeMs: 10,
        error: null,
      },
      activeTestCaseIndex: 3,
    });

    useExecutionStore.getState().reset();

    const state = useExecutionStore.getState();
    expect(state.frames).toEqual([]);
    expect(state.isRunning).toBe(false);
    expect(state.activeTab).toBe('testcase');
    expect(state.executionResult).toBeNull();
    expect(state.activeTestCaseIndex).toBe(0);
  });

  it('aborts execution and sets CompilationError when Monaco reports critical TS markers', async () => {
    const { setMonaco } = await import('@/lib/monaco/setup');

    // Mock Monaco editor with a critical TypeScript error
    const mockMonaco = {
      editor: {
        getModelMarkers: () => [
          {
            severity: 8, // MarkerSeverity.Error
            message: "Type 'void' is not assignable to type 'boolean'.",
            startLineNumber: 4,
            startColumn: 10,
            code: '2322',
            resource: { path: '/solution.ts' },
          },
        ],
      },
    };

    setMonaco(mockMonaco as any);

    try {
      await useExecutionStore.getState().runExecution(problem, 'function hasCycle() {}');

      const state = useExecutionStore.getState();
      expect(state.isRunning).toBe(false);
      expect(state.activeTab).toBe('result');
      expect(state.executionResult?.error?.type).toBe('CompilationError');
      expect(state.executionResult?.error?.message).toContain("Type 'void' is not assignable to type 'boolean'");
      expect(state.executionResult?.error?.message).toContain('TS2322');
      expect(state.executionResult?.error?.line).toBe(4);
    } finally {
      setMonaco(null as any);
    }
  });
});
