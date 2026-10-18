'use client';

import { create } from 'zustand';
import { Frame, ProblemDef, TestCase } from '@/types';
import {
  ExecuteResponse,
  ExecuteRequest,
} from '@/lib/worker/executor.worker';
import { executeCode } from '@/lib/worker/executor-client';
import { translateRuntimeError } from '@/lib/worker/error-translator';

export type ExecutionActiveTab = 'visualizer' | 'testcase' | 'result';
export type ExecutionPayload = ExecuteResponse;

export interface ExecutionStore {
  // Navigation & UI trigger state
  runTrigger: number;
  triggerRun: () => void;
  runMessage: string | null;
  setRunMessage: (msg: string | null) => void;
  editorFullscreen: boolean;
  setEditorFullscreen: (fullscreen: boolean) => void;
  toggleEditorFullscreen: () => void;

  // Code & Problem contextual state
  currentCode: string;
  setCurrentCode: (code: string) => void;
  currentProblem: ProblemDef | null;
  setCurrentProblem: (problem: ProblemDef | null) => void;

  // Sandbox Execution Engine state
  frames: Frame[];
  isRunning: boolean;
  executionResult: ExecuteResponse | null;
  activeTab: ExecutionActiveTab;
  activeTestCaseIndex: number;

  // Actions
  setActiveTab: (tab: ExecutionActiveTab | 'testcases' | 'testresult') => void;
  setActiveTestCaseIndex: (index: number) => void;
  setExecutionResult: (result: ExecuteResponse | null) => void;
  runExecution: (
    problemDef?: ProblemDef,
    code?: string,
    testCases?: TestCase[],
    activeTestCaseIndex?: number
  ) => Promise<void>;
  resetExecution: () => void;
}

export const useExecutionStore = create<ExecutionStore>((set, get) => ({
  runTrigger: 0,
  triggerRun: () => set((state) => ({ runTrigger: state.runTrigger + 1 })),
  runMessage: null,
  setRunMessage: (msg) => set({ runMessage: msg }),
  editorFullscreen: false,
  setEditorFullscreen: (fullscreen) => set({ editorFullscreen: fullscreen }),
  toggleEditorFullscreen: () =>
    set((state) => ({ editorFullscreen: !state.editorFullscreen })),

  currentCode: '',
  setCurrentCode: (code) => set({ currentCode: code }),
  currentProblem: null,
  setCurrentProblem: (problem) => set({ currentProblem: problem }),

  frames: [],
  isRunning: false,
  executionResult: null,
  activeTab: 'testcase',
  activeTestCaseIndex: 0,

  setActiveTab: (tab) => {
    let normalized: ExecutionActiveTab = 'testcase';
    if (tab === 'visualizer') {
      normalized = 'visualizer';
    } else if (tab === 'testcases' || tab === 'testcase') {
      normalized = 'testcase';
    } else if (tab === 'testresult' || tab === 'result') {
      normalized = 'result';
    }
    set({ activeTab: normalized });
  },

  setActiveTestCaseIndex: (index) => set({ activeTestCaseIndex: index }),

  setExecutionResult: (result) => set({ executionResult: result }),

  runExecution: async (
    problemDef?: ProblemDef,
    code?: string,
    testCases?: TestCase[],
    caseIndex?: number
  ) => {
    const state = get();
    if (state.isRunning) return;

    const activeProblem = problemDef ?? state.currentProblem;
    if (!activeProblem) {
      console.warn('[AlgoTrace Execution]: No problem definition found for execution.');
      return;
    }

    const activeCode = code ?? (state.currentCode || activeProblem.starterCode || '');
    const activeIdx = caseIndex ?? state.activeTestCaseIndex;
    const allCases = testCases ?? activeProblem.testCases ?? [];
    const activeTestCase = allCases[activeIdx] ?? allCases[0] ?? {
      id: 'default',
      name: 'Case 1',
      input: null,
      expected: null,
    };

    set({
      isRunning: true,
      activeTab: 'result',
      runMessage: null,
    });

    try {
      const request: ExecuteRequest = {
        type: 'EXECUTE',
        code: activeCode,
        problemId: activeProblem.id,
        problemDef: activeProblem,
        activeTestCase,
        allTestCases: allCases,
      };

      const response = await executeCode(request);

      set({
        frames: response.frames ?? [],
        executionResult: response,
        isRunning: false,
      });

      console.log('[AlgoTrace Execution Frames]:', response.frames);
    } catch (err: unknown) {
      const translatedError = translateRuntimeError(err);
      const errorResponse: ExecuteResponse = {
        type: 'EXECUTION_RESULT',
        frames: [],
        output: null,
        executionTimeMs: 0,
        error: translatedError,
      };

      set({
        frames: [],
        executionResult: errorResponse,
        isRunning: false,
      });
    }
  },

  resetExecution: () =>
    set({
      frames: [],
      isRunning: false,
      executionResult: null,
      activeTestCaseIndex: 0,
    }),
}));
