"use client";

import { adaptProblemJsonForWorker } from "@/lib/engine/json-adapter";
import { getMonaco } from "@/lib/monaco/setup";
import {
  TranslatedError,
  translateRuntimeError,
} from "@/lib/worker/error-translator";
import {
  cancelActiveExecution,
  executeCode,
  resetWorkerDispatchRateLimit,
} from "@/lib/worker/executor-client";
import { ExecuteRequest, ExecuteResponse } from "@/lib/worker/executor.worker";
import { Frame, ProblemDef, TestCase } from "@/types";
import { create } from "zustand";

export type ExecutionActiveTab = "visualizer" | "testcase" | "result";
export type ExecutionPayload = ExecuteResponse;

export class RateLimitError extends Error {
  secondsRemaining: number;
  constructor(secondsRemaining: number) {
    super("Whoa, too fast! Please wait a few seconds.");
    this.name = "RateLimitError";
    this.secondsRemaining = secondsRemaining;
  }
}

export function isProblemNonVisualizable(problem: any): boolean {
  if (!problem) return false;
  if (problem.isVisualizable === false) return true;
  if (problem.trackerConfig?.isVisualizable === false) return true;
  if (problem.visualizerConfig?.isVisualizable === false) return true;
  if (problem.visualizerConfig?.type === "code-only") return true;
  if (problem.visualizerType === "code-only") return true;
  return false;
}

export type ExecutionStatus =
  | "idle"
  | "running"
  | "accepted"
  | "wrong_answer"
  | "compile_error"
  | "syntax_error"
  | "runtime_error";

const EXIT_FULLSCREEN_OVERLAY_RESET = {
  isFloatingCodeOpen: false,
  isCallStackOpen: false,
  isFloatingVariablesOpen: false,
  isFloatingHashMapOpen: false,
} as const;

let activeExecutionToken = 0;
let activeExecutionMode: "run" | "debug" | null = null;

export interface ExecutionStore {
  // Navigation & UI trigger state
  status: ExecutionStatus;
  setStatus: (status: ExecutionStatus) => void;
  runTrigger: number;
  runTimestamps: number[];
  triggerRun: () => void;
  requestRun: () => void;
  checkRateLimit: () => { allowed: boolean; secondsRemaining: number };
  runMessage: string | null;
  setRunMessage: (msg: string | null) => void;
  editorFullscreen: boolean;
  setEditorFullscreen: (fullscreen: boolean) => void;
  toggleEditorFullscreen: () => void;
  isFocusMode: boolean;
  setIsFocusMode: (focus: boolean) => void;
  toggleFocusMode: () => void;
  visualizerFullscreen: boolean;
  setVisualizerFullscreen: (fullscreen: boolean) => void;
  toggleVisualizerFullscreen: () => void;
  isFullScreen: boolean;
  setIsFullScreen: (fullscreen: boolean) => void;
  toggleFullScreen: () => void;
  layoutMode: "dynamic-hierarchical" | "contiguous-tape";
  setLayoutMode: (mode: "dynamic-hierarchical" | "contiguous-tape") => void;
  toggleLayoutMode: () => void;

  // Code & Problem contextual state
  currentCode: string;
  setCurrentCode: (code: string) => void;
  currentProblem: ProblemDef | null;
  setCurrentProblem: (problem: ProblemDef | null) => void;
  activeEditor: any | null;
  setActiveEditor: (editor: any | null) => void;
  activeLanguage: "typescript" | "javascript" | "cpp";
  setActiveLanguage: (lang: "typescript" | "javascript" | "cpp") => void;

  // Sandbox Execution Engine state
  frames: Frame[];
  framesMap: Record<string, Frame[]>;
  isRunning: boolean;
  isExecuting: boolean;
  setIsExecuting: (isExecuting: boolean) => void;
  clearError: () => void;
  executionResult: ExecuteResponse | null;
  activeTab: ExecutionActiveTab;
  activeTestCaseIndex: number;

  // Custom Test Cases & Input Overrides (synchronized across Editor, Navbar, and Visualizer)
  customTestCases: TestCase[];
  testCaseInputOverrides: Record<string, unknown>;
  setCustomTestCases: (
    cases: TestCase[] | ((prev: TestCase[]) => TestCase[]),
  ) => void;
  setTestCaseInputOverride: (caseId: string, input: unknown) => void;
  removeCustomTestCase: (caseId: string) => void;
  getEffectiveTestCases: (problemDef?: ProblemDef | null) => TestCase[];

  // Time-Travel Player state & actions (Phase 4)
  currentStep: number;
  isPlaying: boolean;
  playbackSpeed: number; // 0.5, 1, 2, 4
  isPlayerOpen: boolean;
  isTrackerOpen: boolean;
  isDebugMode: boolean;
  autoFollow: boolean;
  setCurrentStep: (step: number) => void;
  stepForward: () => void;
  stepBackward: () => void;
  jumpToStart: () => void;
  jumpToEnd: () => void;
  togglePlay: () => void;
  setIsPlaying: (isPlaying: boolean) => void;
  setPlaybackSpeed: (speed: number) => void;
  setIsPlayerOpen: (isOpen: boolean) => void;
  setIsTrackerOpen: (isOpen: boolean) => void;
  stopDebugging: () => void;
  setIsDebugMode: (isDebug: boolean) => void;
  toggleAutoFollow: () => void;

  // Interactive Breakpoints & Floating Code Context
  breakpoints: number[];
  toggleBreakpoint: (line: number) => void;
  setBreakpoints: (lines: number[]) => void;
  clearBreakpoints: () => void;
  jumpToNextBreakpoint: () => void;
  jumpToPreviousBreakpoint: () => void;
  isFloatingCodeOpen: boolean;
  setIsFloatingCodeOpen: (open: boolean) => void;
  toggleFloatingCode: () => void;
  isCallStackOpen: boolean;
  setIsCallStackOpen: (open: boolean) => void;
  toggleCallStack: () => void;
  isFloatingVariablesOpen: boolean;
  setIsFloatingVariablesOpen: (open: boolean) => void;
  toggleFloatingVariables: () => void;
  isFloatingHashMapOpen: boolean;
  setIsFloatingHashMapOpen: (open: boolean) => void;
  toggleFloatingHashMap: () => void;

  // Node & Pointer Inspector & Canvas Focus
  focusedNodeId: string | null;
  setFocusedNodeId: (id: string | null) => void;
  inspectedNodeId: string | null;
  setInspectedNodeId: (id: string | null) => void;
  inspectedPointerName: string | null;
  setInspectedPointerName: (name: string | null) => void;

  // Actions
  triggerDebug: () => void;
  setActiveTab: (tab: ExecutionActiveTab | "testcases" | "testresult") => void;
  setActiveTestCaseIndex: (index: number) => void;
  setExecutionResult: (result: ExecuteResponse | null) => void;
  jumpToCrashFrame: () => void;
  runExecution: (
    problemDef?: ProblemDef,
    code?: string,
    testCases?: TestCase[],
    activeTestCaseIndex?: number,
    mode?: "run" | "debug",
  ) => Promise<void>;
  runDebug: (
    problemDef?: ProblemDef,
    code?: string,
    caseIndex?: number,
  ) => Promise<void>;
  reset: () => void;
  resetExecution: () => void;
}

export function deriveExecutionStatus(
  response: ExecuteResponse,
): ExecutionStatus {
  if (response.error) {
    const errorType = response.error.type || "";
    const errorMsg = response.error.message || "";
    if (
      errorType === "CompilationError" ||
      errorType === "SyntaxError" ||
      errorMsg.includes("Compilation") ||
      errorMsg.includes("Syntax error")
    ) {
      return "compile_error";
    }
    return "runtime_error";
  }

  if (response.batchValidation) {
    const bv = response.batchValidation;
    if (
      typeof bv.passedCount === "number" &&
      typeof bv.totalCount === "number"
    ) {
      if (bv.passedCount !== bv.totalCount) return "wrong_answer";
    }
    if (Array.isArray(bv.results) && bv.results.length > 0) {
      const anyFailed = bv.results.some((r) => r.passed !== true);
      if (anyFailed) return "wrong_answer";
      const allPassed = bv.results.every((r) => r.passed === true);
      return allPassed ? "accepted" : "wrong_answer";
    }
  }

  if (response.validation && response.validation.passed === true) {
    return "accepted";
  }

  return "wrong_answer";
}

export const useExecutionStore = create<ExecutionStore>((set, get) => ({
  status: "idle",
  setStatus: (status) => set({ status }),
  runTrigger: 0,
  runTimestamps: [],
  checkRateLimit: () => {
    const now = Date.now();
    const valid = get().runTimestamps.filter((t) => now - t < 5000);
    if (valid.length >= 2) {
      const oldest = valid[0];
      const remainingMs = 5000 - (now - oldest);
      const secondsRemaining = Math.max(1, Math.ceil(remainingMs / 1000));
      return { allowed: false, secondsRemaining };
    }
    return { allowed: true, secondsRemaining: 0 };
  },
  triggerRun: () => {
    const state = get();
    // Intercept C++ execution gracefully before Web Worker dispatch
    if (state.activeLanguage === "cpp") {
      set({
        frames: [],
        isRunning: false,
        isExecuting: false,
        activeTab: "result",
        executionResult: {
          type: "EXECUTION_RESULT",
          frames: [],
          output: null,
          executionTimeMs: 0,
          error: {
            type: "CompilationError",
            message:
              "C++ execution requires WebAssembly and is coming in v2. Editor and auto-save are fully active.",
            hint: "Switch to TypeScript or JavaScript to run and visualize pointer frames.",
          },
        },
      });
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("codeprism:cpp-notice", {
            detail: {
              message:
                "C++ execution requires WebAssembly and is coming in v2. Editor and auto-save are fully active.",
            },
          }),
        );
      }
      return;
    }

    const now = Date.now();
    const valid = state.runTimestamps.filter((t) => now - t < 5000);
    if (valid.length >= 2) {
      const oldest = valid[0];
      const remainingMs = 5000 - (now - oldest);
      const secondsRemaining = Math.max(1, Math.ceil(remainingMs / 1000));
      set({ runTimestamps: valid });
      throw new RateLimitError(secondsRemaining);
    }
    set((s) => ({
      runTimestamps: [...valid, now],
      runTrigger: s.runTrigger + 1,
      isExecuting: true,
    }));
  },
  requestRun: () => {
    const state = get();
    if (state.isRunning || state.isExecuting) return;

    let latestCode = state.currentCode;
    if (state.activeEditor) {
      try {
        const val = state.activeEditor.getValue();
        if (typeof val === "string" && val.length > 0) {
          latestCode = val;
        }
      } catch {
        // Safe no-op
      }
    }
    if (latestCode !== state.currentCode) {
      set({ currentCode: latestCode });
    }

    try {
      get().triggerRun();
    } catch (err: unknown) {
      if (
        err instanceof RateLimitError ||
        (err as { name?: string })?.name === "RateLimitError"
      ) {
        const secondsRemaining =
          (err as { secondsRemaining?: number })?.secondsRemaining ?? 3;
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("codeprism:rate-limit", {
              detail: { secondsRemaining },
            }),
          );
        }
      }
      throw err;
    }

    set({
      editorFullscreen: false,
      isFocusMode: false,
      visualizerFullscreen: false,
      isFullScreen: false,
      activeTab: "result",
      isDebugMode: false,
      isPlayerOpen: false,
      isTrackerOpen: false,
      ...EXIT_FULLSCREEN_OVERLAY_RESET,
    });

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("codeprism:maximize-bottom-panel"));
      if (window.innerWidth < 1024) {
        window.dispatchEvent(new CustomEvent("codeprism:run-mobile"));
        setTimeout(() => {
          const bottomPanel = document.getElementById("mobile-bottom-panel");
          if (bottomPanel) {
            bottomPanel.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }, 50);
      }
    }
  },
  triggerDebug: () => {
    const state = get();
    if (
      (state.isRunning || state.isExecuting) &&
      activeExecutionMode === "debug"
    ) {
      return;
    }

    // Intercept C++ execution gracefully before Web Worker dispatch
    if (state.activeLanguage === "cpp") {
      set({
        frames: [],
        isRunning: false,
        isExecuting: false,
        activeTab: "result",
        executionResult: {
          type: "EXECUTION_RESULT",
          frames: [],
          output: null,
          executionTimeMs: 0,
          error: {
            type: "CompilationError",
            message:
              "C++ execution requires WebAssembly and is coming in v2. Editor and auto-save are fully active.",
            hint: "Switch to TypeScript or JavaScript to run and visualize pointer frames.",
          },
        },
      });
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("codeprism:cpp-notice", {
            detail: {
              message:
                "C++ execution requires WebAssembly and is coming in v2. Editor and auto-save are fully active.",
            },
          }),
        );
      }
      return;
    }

    const now = Date.now();
    const valid = state.runTimestamps.filter((t) => now - t < 5000);
    if (valid.length >= 2) {
      const oldest = valid[0];
      const remainingMs = 5000 - (now - oldest);
      const secondsRemaining = Math.max(1, Math.ceil(remainingMs / 1000));
      set({ runTimestamps: valid });
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("codeprism:rate-limit", {
            detail: { secondsRemaining },
          }),
        );
      }
      throw new RateLimitError(secondsRemaining);
    }
    set({
      runTimestamps: [...valid, now],
      isExecuting: true,
    });

    // Strictly fetch the freshest code directly from Monaco activeEditor instance if available
    let latestCode = state.currentCode;
    if (state.activeEditor) {
      try {
        const editorVal = state.activeEditor.getValue();
        if (typeof editorVal === "string" && editorVal.length > 0) {
          latestCode = editorVal;
        }
      } catch {
        // Safe no-op
      }
    }
    if (latestCode !== state.currentCode) {
      set({ currentCode: latestCode });
    }

    get().runDebug(state.currentProblem ?? undefined, latestCode);
  },
  runMessage: null,
  setRunMessage: (msg) => set({ runMessage: msg }),
  editorFullscreen: false,
  setEditorFullscreen: (fullscreen) =>
    set({
      editorFullscreen: fullscreen,
      ...(fullscreen ? { isFocusMode: false } : {}),
    }),
  toggleEditorFullscreen: () =>
    set((state) => ({
      editorFullscreen: !state.editorFullscreen,
      isFocusMode: false,
    })),
  isFocusMode: false,
  setIsFocusMode: (focus) =>
    set({
      isFocusMode: focus,
      editorFullscreen: false,
    }),
  toggleFocusMode: () =>
    set((state) => ({
      isFocusMode: !state.isFocusMode,
      editorFullscreen: false,
    })),
  visualizerFullscreen: false,
  isFullScreen: false,
  setVisualizerFullscreen: (fullscreen) =>
    set((state) => ({
      visualizerFullscreen: fullscreen,
      isFullScreen: fullscreen,
      ...((state.isFullScreen || state.visualizerFullscreen) && !fullscreen
        ? EXIT_FULLSCREEN_OVERLAY_RESET
        : {}),
    })),
  toggleVisualizerFullscreen: () =>
    set((state) => {
      const wasFullscreen = state.isFullScreen || state.visualizerFullscreen;
      const nextFullscreen = !state.visualizerFullscreen;
      return {
        visualizerFullscreen: nextFullscreen,
        isFullScreen: nextFullscreen,
        ...(wasFullscreen && !nextFullscreen
          ? EXIT_FULLSCREEN_OVERLAY_RESET
          : {}),
      };
    }),
  setIsFullScreen: (fullscreen) =>
    set((state) => ({
      visualizerFullscreen: fullscreen,
      isFullScreen: fullscreen,
      ...((state.isFullScreen || state.visualizerFullscreen) && !fullscreen
        ? EXIT_FULLSCREEN_OVERLAY_RESET
        : {}),
    })),
  toggleFullScreen: () =>
    set((state) => {
      const wasFullscreen = state.isFullScreen || state.visualizerFullscreen;
      const nextFullscreen = !state.visualizerFullscreen;
      return {
        visualizerFullscreen: nextFullscreen,
        isFullScreen: nextFullscreen,
        ...(wasFullscreen && !nextFullscreen
          ? EXIT_FULLSCREEN_OVERLAY_RESET
          : {}),
      };
    }),
  layoutMode: "dynamic-hierarchical",
  setLayoutMode: (mode) => set({ layoutMode: mode }),
  toggleLayoutMode: () =>
    set((state) => ({
      layoutMode:
        state.layoutMode === "dynamic-hierarchical"
          ? "contiguous-tape"
          : "dynamic-hierarchical",
    })),

  currentCode: "",
  setCurrentCode: (code) => set({ currentCode: code }),
  currentProblem: null,
  setCurrentProblem: (problem) =>
    set((state) => {
      if (state.currentProblem?.id !== problem?.id) {
        return {
          currentProblem: problem,
          customTestCases: [],
          testCaseInputOverrides: {},
          activeTestCaseIndex: 0,
          breakpoints: [],
        };
      }
      return { currentProblem: problem };
    }),
  activeEditor: null,
  setActiveEditor: (editor) => set({ activeEditor: editor }),
  activeLanguage: "typescript",
  setActiveLanguage: (lang) => set({ activeLanguage: lang }),

  frames: [],
  framesMap: {},
  isRunning: false,
  isExecuting: false,
  setIsExecuting: (isExecuting) => set({ isExecuting }),
  clearError: () =>
    set((state) => {
      if (!state.executionResult?.error) return state;
      return {
        executionResult: {
          ...state.executionResult,
          error: null,
        },
      };
    }),
  executionResult: null,
  activeTab: "testcase",
  activeTestCaseIndex: 0,

  customTestCases: [],
  testCaseInputOverrides: {},
  setCustomTestCases: (cases) =>
    set((state) => ({
      customTestCases:
        typeof cases === "function" ? cases(state.customTestCases) : cases,
    })),
  setTestCaseInputOverride: (caseId: string, input: unknown) =>
    set((state) => ({
      testCaseInputOverrides: {
        ...state.testCaseInputOverrides,
        [caseId]: input,
      },
    })),
  removeCustomTestCase: (caseId: string) =>
    set((state) => {
      const remainingCustom = state.customTestCases.filter(
        (c) => c.id !== caseId,
      );
      const remainingOverrides = { ...state.testCaseInputOverrides };
      delete remainingOverrides[caseId];
      return {
        customTestCases: remainingCustom,
        testCaseInputOverrides: remainingOverrides,
        activeTestCaseIndex: Math.max(0, state.activeTestCaseIndex - 1),
      };
    }),
  getEffectiveTestCases: (problemDef?: ProblemDef | null) => {
    const state = get();
    const problem = problemDef ?? state.currentProblem;
    const baseCases = problem?.testCases ?? [];
    const combined = [...baseCases, ...state.customTestCases];
    return combined.map((tc) => {
      if (state.testCaseInputOverrides[tc.id] !== undefined) {
        return {
          ...tc,
          input: state.testCaseInputOverrides[tc.id],
        };
      }
      return tc;
    });
  },

  setActiveTab: (tab) => {
    let normalized: ExecutionActiveTab = "testcase";
    if (tab === "visualizer") {
      normalized = "visualizer";
    } else if (tab === "testcases" || tab === "testcase") {
      normalized = "testcase";
    } else if (tab === "testresult" || tab === "result") {
      normalized = "result";
    }
    set({ activeTab: normalized });
  },

  setActiveTestCaseIndex: (index: number) => {
    const state = get();
    const wasTrackerOpen = state.isTrackerOpen || state.isPlayerOpen;
    const wasDebugMode = state.isDebugMode;
    const wasFullscreen = state.visualizerFullscreen;

    const effectiveCases = state.getEffectiveTestCases(state.currentProblem);
    const targetCase =
      effectiveCases[index] ?? state.currentProblem?.testCases?.[index];
    const targetCaseId = targetCase?.id;

    // Immediately swap active frames from framesMap if available (zero re-runs, zero rate limit)
    let newFrames: Frame[] = [];
    if (
      targetCaseId &&
      state.framesMap &&
      state.framesMap[targetCaseId] &&
      state.framesMap[targetCaseId].length > 0
    ) {
      newFrames = state.framesMap[targetCaseId];
    } else if (
      state.framesMap &&
      Object.values(state.framesMap)[index]?.length > 0
    ) {
      newFrames = Object.values(state.framesMap)[index];
    } else if (!wasDebugMode && state.frames.length === 0) {
      newFrames = [];
    } else {
      newFrames = state.frames;
    }

    set({
      activeTestCaseIndex: index,
      currentStep: 0,
      frames: newFrames,
      isPlaying: false,
      isPlayerOpen: wasTrackerOpen,
      isTrackerOpen: wasTrackerOpen,
      isDebugMode: wasDebugMode,
      visualizerFullscreen: wasFullscreen,
      isFullScreen: wasFullscreen,
    });

    // If in debug mode and target case has no cached frames (e.g. freshly added custom testcase),
    // trigger internal runDebug directly without invoking user rate limiter
    if (
      wasDebugMode &&
      newFrames.length === 0 &&
      targetCase &&
      state.currentProblem
    ) {
      state.runDebug(state.currentProblem, state.currentCode, index);
    }
  },

  setExecutionResult: (result) =>
    set((state) => ({
      executionResult: result,
      frames:
        result?.frames && result.frames.length > 0
          ? result.frames
          : state.frames,
    })),

  jumpToCrashFrame: () => {
    const state = get();
    let frames = state.frames;

    // Fallback: if state.frames is empty, retrieve from executionResult or framesMap
    if (!frames || frames.length === 0) {
      if (
        state.executionResult?.frames &&
        state.executionResult.frames.length > 0
      ) {
        frames = state.executionResult.frames;
      }
    }
    if (!frames || frames.length === 0) {
      const activeCaseId =
        state.currentProblem?.testCases?.[state.activeTestCaseIndex]?.id;
      if (activeCaseId && state.framesMap?.[activeCaseId]) {
        frames = state.framesMap[activeCaseId];
      } else if (state.framesMap && Object.values(state.framesMap).length > 0) {
        frames = Object.values(state.framesMap)[0] || [];
      }
    }

    if (!frames || frames.length === 0) return;

    let crashIndex = frames.findIndex(
      (f) => f.event === "error" || Boolean(f.error),
    );
    if (crashIndex === -1) {
      crashIndex = frames.length - 1;
    }

    const crashFrame = frames[crashIndex];
    let crashNodeId: string | null = null;
    if (crashFrame) {
      if (crashFrame.pointers) {
        const ptrs = Object.values(crashFrame.pointers).filter(Boolean);
        if (ptrs.length > 0) {
          crashNodeId = ptrs[0] as string;
        }
      }
      if (!crashNodeId && crashFrame.nodes) {
        crashNodeId = Object.keys(crashFrame.nodes)[0] || null;
      }
    }

    // Auto-expand bottom visualizer panel if collapsed on mobile/desktop
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("codeprism:run-mobile"));
      if (window.innerWidth < 1024) {
        setTimeout(() => {
          const bottomPanel = document.getElementById("mobile-bottom-panel");
          if (bottomPanel) {
            bottomPanel.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }, 50);
      }
    }

    set({
      frames,
      currentStep: crashIndex,
      isPlaying: false,
      focusedNodeId: crashNodeId,
      activeTab: "visualizer",
      isPlayerOpen: true,
      isTrackerOpen: true,
      isDebugMode: true,
    });
  },

  runExecution: async (
    problemDef?: ProblemDef,
    code?: string,
    testCases?: TestCase[],
    caseIndex?: number,
    mode: "run" | "debug" = "run",
  ) => {
    if (mode === "debug") {
      return get().runDebug(problemDef, code, caseIndex);
    }

    const state = get();
    if (state.isRunning && activeExecutionMode === "run") return;

    // Intercept C++ execution gracefully before Web Worker dispatch
    if (state.activeLanguage === "cpp") {
      set({
        frames: [],
        isRunning: false,
        isExecuting: false,
        activeTab: "result",
        executionResult: {
          type: "EXECUTION_RESULT",
          frames: [],
          output: null,
          executionTimeMs: 0,
          error: {
            type: "CompilationError",
            message:
              "C++ execution requires WebAssembly and is coming in v2. Editor and auto-save are fully active.",
            hint: "Switch to TypeScript or JavaScript to run and visualize pointer frames.",
          },
        },
      });
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("codeprism:cpp-notice", {
            detail: {
              message:
                "C++ execution requires WebAssembly and is coming in v2. Editor and auto-save are fully active.",
            },
          }),
        );
      }
      return;
    }

    // Rate limiter check: max 2 runs per 5 seconds
    const now = Date.now();
    const valid = state.runTimestamps.filter((t) => now - t < 5000);
    // If a run timestamp was added within the last 500ms, it was recorded by triggerRun for this execution
    const isAlreadyRegistered =
      valid.length > 0 && now - valid[valid.length - 1] < 500;

    if (!isAlreadyRegistered) {
      if (valid.length >= 2) {
        const oldest = valid[0];
        const remainingMs = 5000 - (now - oldest);
        const secondsRemaining = Math.max(1, Math.ceil(remainingMs / 1000));
        set({ runTimestamps: valid, isRunning: false, isExecuting: false });
        throw new RateLimitError(secondsRemaining);
      }
      set({ runTimestamps: [...valid, now] });
    }

    // Standard Run execution exits debug mode and closes player dock
    set({
      isDebugMode: false,
      isPlayerOpen: false,
      isTrackerOpen: false,
    });

    const activeProblem = problemDef ?? state.currentProblem;
    if (!activeProblem) {
      console.warn(
        "[CodePrism Execution]: No problem definition found for execution.",
      );
      set({ isRunning: false, isExecuting: false });
      return;
    }

    // Strictly resolve freshest code directly from Monaco activeEditor if available
    let activeCode = code;
    if (!activeCode && state.activeEditor) {
      try {
        const editorVal = state.activeEditor.getValue();
        if (typeof editorVal === "string" && editorVal.length > 0) {
          activeCode = editorVal;
        }
      } catch {
        // Safe no-op
      }
    }
    if (!activeCode) {
      activeCode = state.currentCode || activeProblem.starterCode || "";
    }
    if (activeCode !== state.currentCode) {
      set({ currentCode: activeCode });
    }

    const activeIdx = caseIndex ?? state.activeTestCaseIndex;
    const effectiveCases =
      testCases ?? state.getEffectiveTestCases(activeProblem);
    const allCases =
      effectiveCases.length > 0
        ? effectiveCases
        : (activeProblem.testCases ?? []);
    const activeTestCase = allCases[activeIdx] ??
      allCases[0] ?? {
        id: "default",
        name: "Case 1",
        input: null,
        expected: null,
      };

    // Check input schema constraints if problem defines validateInput
    if (activeProblem.validateInput && activeTestCase) {
      const inputValidation = activeProblem.validateInput(activeTestCase.input);
      if (!inputValidation.isValid) {
        set({
          frames: [],
          isRunning: false,
          isExecuting: false,
          activeTab: "testcase",
          isDebugMode: false,
          executionResult: {
            type: "EXECUTION_RESULT",
            frames: [],
            output: null,
            executionTimeMs: 0,
            error: {
              type: "ValidationError",
              message:
                inputValidation.error ??
                "Invalid testcase input for this problem.",
              hint: "Update testcase input values to satisfy the problem constraints before running.",
            },
          },
        });
        return;
      }
    }

    // Pre-run TypeScript Validation: Check for active TypeScript errors using monaco.editor.getModelMarkers() ONLY when activeLanguage === 'typescript'
    const monaco = getMonaco();
    if (
      state.activeLanguage === "typescript" &&
      typeof monaco?.editor?.getModelMarkers === "function"
    ) {
      const activeEditor = state.activeEditor;
      const model = activeEditor?.getModel();
      const markers = model
        ? monaco.editor.getModelMarkers({ resource: model.uri })
        : monaco.editor
            .getModelMarkers({})
            .filter((m: any) => !m.resource?.path?.includes(".d.ts"));

      // Filter for critical TS errors (MarkerSeverity.Error is 8), ignoring duplicate function implementation (TS2393) from global script scope
      const tsErrors = markers.filter(
        (m: any) =>
          (m.severity === 8 || (m.severity as any) === "Error") &&
          m.code !== 2393 &&
          m.code !== "2393" &&
          !m.message?.includes("Duplicate function implementation"),
      );

      if (tsErrors.length > 0) {
        const firstError = tsErrors[0];
        const errorFormattedList = tsErrors
          .map(
            (e: any) =>
              `Line ${e.startLineNumber}: Char ${e.startColumn}: ${e.message}${
                e.code ? ` (TS${e.code})` : ""
              }`,
          )
          .join("\n");

        const compileError: TranslatedError = {
          type: "CompilationError",
          message: errorFormattedList,
          line: firstError.startLineNumber,
          hint: "Fix TypeScript compilation errors before running your solution.",
        };

        set({
          frames: [],
          isRunning: false,
          isExecuting: false,
          status: "compile_error",
          activeTab: "result",
          executionResult: {
            type: "EXECUTION_RESULT",
            frames: [],
            output: null,
            executionTimeMs: 0,
            error: compileError,
          },
        });
        return;
      }
    }

    if (activeExecutionMode !== null || state.isRunning) {
      cancelActiveExecution();
    }
    const myToken = ++activeExecutionToken;
    activeExecutionMode = "run";

    set({
      isRunning: true,
      isExecuting: true,
      status: "running",
      editorFullscreen: false,
      isFocusMode: false,
      visualizerFullscreen: false,
      isFullScreen: false,
      activeTab: "result",
      runMessage: null,
    });

    const adaptedProblemJson = adaptProblemJsonForWorker(activeProblem);

    try {
      const request: ExecuteRequest = {
        type: "RUN",
        code: activeCode,
        problemId: activeProblem.id,
        problemDef: activeProblem,
        engineConfig: adaptedProblemJson.engineConfig,
        problemJson: adaptedProblemJson,
        activeTestCase,
        allTestCases: allCases,
        breakpoints: state.breakpoints,
        language: state.activeLanguage,
        mode: "run",
        bypassRateLimit: true,
      };

      const response = await executeCode(request);

      if (myToken !== activeExecutionToken || response.cancelled) {
        return;
      }
      activeExecutionMode = null;

      set({
        frames: [],
        framesMap: {},
        executionResult: response,
        status: deriveExecutionStatus(response),
        isRunning: false,
        isExecuting: false,
        editorFullscreen: false,
        visualizerFullscreen: false,
        isFullScreen: false,
        activeTab: "result",
        isDebugMode: false,
        isPlayerOpen: false,
        isTrackerOpen: false,
        isFloatingCodeOpen: false,
        isCallStackOpen: false,
      });

      console.log(
        "[CodePrism Execution Run]:",
        response.batchValidation?.passedCount,
        "/",
        response.batchValidation?.totalCount,
      );
    } catch (err: unknown) {
      if (myToken !== activeExecutionToken) {
        return;
      }
      activeExecutionMode = null;

      const translatedError = translateRuntimeError(err);
      const errorResponse: ExecuteResponse = {
        type: "EXECUTION_RESULT",
        frames: [],
        framesMap: {},
        output: null,
        executionTimeMs: 0,
        error: translatedError,
      };

      set({
        frames: [],
        framesMap: {},
        executionResult: errorResponse,
        status: "runtime_error",
        isRunning: false,
        isExecuting: false,
        editorFullscreen: false,
        visualizerFullscreen: false,
        isFullScreen: false,
        activeTab: "result",
      });
    }
  },

  runDebug: async (
    problemDef?: ProblemDef,
    code?: string,
    caseIndex?: number,
  ) => {
    const state = get();

    const activeProblem = problemDef ?? state.currentProblem;
    if (!activeProblem) {
      set({ isRunning: false, isExecuting: false, runMessage: null });
      return;
    }

    // Strictly resolve freshest code directly from Monaco activeEditor if available
    let activeCode = code;
    if (!activeCode && state.activeEditor) {
      try {
        const editorVal = state.activeEditor.getValue();
        if (typeof editorVal === "string" && editorVal.length > 0) {
          activeCode = editorVal;
        }
      } catch {
        // Safe no-op
      }
    }
    if (!activeCode) {
      activeCode = state.currentCode || activeProblem.starterCode || "";
    }
    if (activeCode !== state.currentCode) {
      set({ currentCode: activeCode });
    }

    // Pre-run TypeScript Validation: Check for active TypeScript errors before debug execution ONLY when activeLanguage === 'typescript'
    const monaco = getMonaco();
    if (state.activeLanguage === "typescript" && monaco?.editor) {
      const activeEditor = state.activeEditor;
      const model = activeEditor?.getModel();
      const markers = model
        ? monaco.editor.getModelMarkers({ resource: model.uri })
        : monaco.editor
            .getModelMarkers({})
            .filter((m: any) => !m.resource?.path?.includes(".d.ts"));

      // Filter for critical TS errors (MarkerSeverity.Error is 8), ignoring duplicate function implementation (TS2393) from global script scope
      const tsErrors = markers.filter(
        (m: any) =>
          (m.severity === 8 || (m.severity as any) === "Error") &&
          m.code !== 2393 &&
          m.code !== "2393" &&
          !m.message?.includes("Duplicate function implementation"),
      );

      if (tsErrors.length > 0) {
        const firstError = tsErrors[0];
        const errorFormattedList = tsErrors
          .map(
            (e: any) =>
              `Line ${e.startLineNumber}: Char ${e.startColumn}: ${e.message}${
                e.code ? ` (TS${e.code})` : ""
              }`,
          )
          .join("\n");

        const compileError: TranslatedError = {
          type: "CompilationError",
          message: errorFormattedList,
          line: firstError.startLineNumber,
          hint: "Fix TypeScript compilation errors before debugging your solution.",
        };

        set({
          frames: [],
          framesMap: {},
          isRunning: false,
          isExecuting: false,
          status: "compile_error",
          activeTab: "result",
          visualizerFullscreen: false,
          isFullScreen: false,
          isPlayerOpen: false,
          isDebugMode: false,
          executionResult: {
            type: "EXECUTION_RESULT",
            frames: [],
            framesMap: {},
            output: null,
            executionTimeMs: 0,
            error: compileError,
          },
        });
        return;
      }
    }

    const allCases = state.getEffectiveTestCases(activeProblem);
    const targetCaseIndex = caseIndex ?? state.activeTestCaseIndex;
    const activeCase = allCases[targetCaseIndex] ?? allCases[0];

    // Check input schema constraints if problem defines validateInput
    if (activeProblem.validateInput && activeCase) {
      const inputValidation = activeProblem.validateInput(activeCase.input);
      if (!inputValidation.isValid) {
        set({
          frames: [],
          isRunning: false,
          isExecuting: false,
          status: "runtime_error",
          activeTab: "testcase",
          visualizerFullscreen: false,
          isFullScreen: false,
          isDebugMode: false,
          isPlayerOpen: false,
          isTrackerOpen: false,
          runMessage: null,
          executionResult: {
            type: "EXECUTION_RESULT",
            frames: [],
            output: null,
            executionTimeMs: 0,
            error: {
              type: "ValidationError",
              message:
                inputValidation.error ??
                "Invalid testcase input for this problem.",
              hint: "Update testcase input values to satisfy the problem constraints before debugging.",
            },
          },
        });
        return;
      }
    }

    // Supersede any prior in-flight execution (Run or stale Debug) cleanly
    cancelActiveExecution();
    const myToken = ++activeExecutionToken;
    activeExecutionMode = "debug";

    set({
      isRunning: true,
      isExecuting: true,
      status: "running",
      runMessage: "Tracing pointers...",
      isDebugMode: false,
    });

    const adaptedProblemJson = adaptProblemJsonForWorker(activeProblem);

    try {
      const request: ExecuteRequest = {
        type: "EXECUTE",
        code: activeCode,
        problemId: activeProblem.id,
        problemDef: activeProblem,
        engineConfig: adaptedProblemJson.engineConfig,
        problemJson: adaptedProblemJson,
        activeTestCase: activeCase,
        allTestCases: allCases,
        breakpoints: state.breakpoints,
        language: state.activeLanguage,
        mode: "debug",
        bypassRateLimit: true,
      };

      const response = await executeCode(request);

      if (myToken !== activeExecutionToken || response.cancelled) {
        return;
      }
      activeExecutionMode = null;

      // Check for errors (Syntax, Compilation, or Runtime error) or empty frames
      const hasError = Boolean(response.error);
      const caseFrames =
        (activeCase && response.framesMap?.[activeCase.id]) ??
        response.frames ??
        [];
      const hasValidFrames = caseFrames.length > 0;

      if (hasError || !hasValidFrames) {
        const effectiveResponse: ExecuteResponse =
          !hasError && !hasValidFrames
            ? {
                ...response,
                error: {
                  type: "InstrumentationError",
                  message:
                    "Debug instrumentation produced no execution trace frames.",
                  line: 1,
                  hint: "Ensure your solution defines the expected entry function with executable statements and retry Debug.",
                },
              }
            : response;

        // If execution throws an error or yields zero trace frames: show the result/error panel,
        // and do NOT enter Debug Mode or silently fall back to a normal Run result.
        set({
          frames: caseFrames,
          framesMap: effectiveResponse.framesMap ?? {},
          executionResult: effectiveResponse,
          status:
            !hasError && !hasValidFrames
              ? "runtime_error"
              : deriveExecutionStatus(effectiveResponse),
          isRunning: false,
          isExecuting: false,
          activeTab: "result",
          visualizerFullscreen: false,
          isFullScreen: false,
          isPlayerOpen: false,
          isTrackerOpen: false,
          isFloatingCodeOpen: false,
          isCallStackOpen: false,
          isDebugMode: false,
          runMessage: null,
        });
        return;
      }

      // ONLY automatically enter Debug Mode if execution completes successfully WITH valid execution frames (no errors)
      const isNonVis = isProblemNonVisualizable(activeProblem);
      const hasMapsInFrames = caseFrames.some(
        (f) =>
          f._maps &&
          Object.keys(f._maps).length > 0 &&
          Object.values(f._maps).some(
            (entries) => entries && entries.length > 0,
          ),
      );
      set({
        frames: caseFrames,
        framesMap: response.framesMap ?? {},
        executionResult: response,
        status: deriveExecutionStatus(response),
        isRunning: false,
        isExecuting: false,
        activeTab: "visualizer",
        editorFullscreen: false,
        isFocusMode: false,
        visualizerFullscreen: true,
        isFullScreen: true,
        isPlayerOpen: true,
        isTrackerOpen: true,
        isDebugMode: true,
        isFloatingCodeOpen: isNonVis ? true : false,
        isCallStackOpen: isNonVis ? true : false,
        isFloatingVariablesOpen: false,
        isFloatingHashMapOpen: hasMapsInFrames,
        currentStep: 0,
        runMessage: null,
      });

      console.log("[CodePrism Debug Execution Frames]:", caseFrames);
    } catch (err: unknown) {
      if (myToken !== activeExecutionToken) {
        return;
      }
      activeExecutionMode = null;

      const translatedError = translateRuntimeError(err);
      const errorResponse: ExecuteResponse = {
        type: "EXECUTION_RESULT",
        frames: [],
        framesMap: {},
        output: null,
        executionTimeMs: 0,
        error: translatedError,
      };

      set({
        frames: [],
        framesMap: {},
        executionResult: errorResponse,
        status: "runtime_error",
        isRunning: false,
        isExecuting: false,
        activeTab: "result",
        visualizerFullscreen: false,
        isFullScreen: false,
        isPlayerOpen: false,
        isTrackerOpen: false,
        isFloatingCodeOpen: false,
        isDebugMode: false,
        currentStep: 0,
        runMessage: null,
      });
    }
  },

  // Time-Travel Player slice defaults & actions
  currentStep: 0,
  isPlaying: false,
  playbackSpeed: 1,
  isPlayerOpen: false,
  isTrackerOpen: false,
  isDebugMode: false,
  autoFollow: true,

  setCurrentStep: (step: number) => {
    const frames = get().frames;
    const maxStep = Math.max(0, frames.length - 1);
    const clamped = Math.max(0, Math.min(step, maxStep));
    set({ currentStep: clamped });
  },

  stepForward: () => {
    const { currentStep, frames, isPlaying } = get();
    const maxStep = Math.max(0, frames.length - 1);
    if (currentStep >= maxStep) {
      if (isPlaying) set({ isPlaying: false });
      return;
    }
    const nextStep = currentStep + 1;
    const shouldPause = nextStep >= maxStep;
    set({
      currentStep: nextStep,
      isPlaying: shouldPause ? false : isPlaying,
    });
  },

  stepBackward: () => {
    const { currentStep } = get();
    const prevStep = Math.max(0, currentStep - 1);
    set({ currentStep: prevStep });
  },

  jumpToStart: () => {
    set({ currentStep: 0 });
  },

  jumpToEnd: () => {
    const maxStep = Math.max(0, get().frames.length - 1);
    set({ currentStep: maxStep, isPlaying: false });
  },

  togglePlay: () => {
    const { isPlaying, currentStep, frames } = get();
    const maxStep = Math.max(0, frames.length - 1);
    if (!isPlaying) {
      if (currentStep >= maxStep && maxStep > 0) {
        set({ currentStep: 0, isPlaying: true });
      } else {
        set({ isPlaying: true });
      }
    } else {
      set({ isPlaying: false });
    }
  },

  setIsPlaying: (isPlaying: boolean) => {
    set({ isPlaying });
  },

  setPlaybackSpeed: (speed: number) => {
    const valid = [0.25, 0.5, 1, 2, 4];
    set({ playbackSpeed: valid.includes(speed) ? speed : 1 });
  },

  setIsPlayerOpen: (isOpen: boolean) => {
    set({ isPlayerOpen: isOpen, isTrackerOpen: isOpen });
  },

  setIsTrackerOpen: (isOpen: boolean) => {
    set({ isTrackerOpen: isOpen, isPlayerOpen: isOpen });
  },

  stopDebugging: () => {
    activeExecutionToken++;
    activeExecutionMode = null;
    cancelActiveExecution();
    set({
      isDebugMode: false,
      isTrackerOpen: false,
      isPlayerOpen: false,
      isFloatingCodeOpen: false,
      isCallStackOpen: false,
      isFloatingVariablesOpen: false,
      isFloatingHashMapOpen: false,
      visualizerFullscreen: false,
      isFullScreen: false,
      isFocusMode: false,
      inspectedNodeId: null,
      inspectedPointerName: null,
      frames: [],
      framesMap: {},
      isPlaying: false,
      currentStep: 0,
      activeTab: "visualizer",
      isRunning: false,
      isExecuting: false,
      status: "idle",
      runMessage: null,
      executionResult: null,
    });
  },

  setIsDebugMode: (isDebug: boolean) => {
    set({ isDebugMode: isDebug });
  },

  toggleAutoFollow: () => {
    set((state) => ({ autoFollow: !state.autoFollow }));
  },

  // Interactive Breakpoints & Floating Code Actions
  breakpoints: [],
  toggleBreakpoint: (line: number) =>
    set((state) => {
      const exists = state.breakpoints.includes(line);
      const next = exists
        ? state.breakpoints.filter((l) => l !== line)
        : [...state.breakpoints, line].sort((a, b) => a - b);
      return { breakpoints: next };
    }),
  setBreakpoints: (lines: number[]) =>
    set({
      breakpoints: Array.from(new Set(lines)).sort((a, b) => a - b),
    }),
  clearBreakpoints: () => set({ breakpoints: [] }),
  jumpToNextBreakpoint: () => {
    const { currentStep, frames, breakpoints } = get();
    if (breakpoints.length === 0 || frames.length === 0) return;
    for (let step = currentStep + 1; step < frames.length; step++) {
      const frameLine = frames[step]?.line;
      if (frameLine && breakpoints.includes(frameLine)) {
        set({ currentStep: step });
        return;
      }
    }
  },
  jumpToPreviousBreakpoint: () => {
    const { currentStep, frames, breakpoints } = get();
    if (breakpoints.length === 0 || frames.length === 0) return;
    for (let step = currentStep - 1; step >= 0; step--) {
      const frameLine = frames[step]?.line;
      if (frameLine && breakpoints.includes(frameLine)) {
        set({ currentStep: step });
        return;
      }
    }
  },
  isFloatingCodeOpen: false,
  setIsFloatingCodeOpen: (open: boolean) => set({ isFloatingCodeOpen: open }),
  toggleFloatingCode: () =>
    set((state) => ({ isFloatingCodeOpen: !state.isFloatingCodeOpen })),

  isCallStackOpen: false,
  setIsCallStackOpen: (open: boolean) => {
    const isMedium =
      typeof window !== "undefined" &&
      window.innerWidth >= 768 &&
      window.innerWidth <= 1024;
    if (isMedium && open) {
      set({
        isCallStackOpen: true,
        isFloatingVariablesOpen: false,
        isFloatingHashMapOpen: false,
      });
      return;
    }
    set({ isCallStackOpen: open });
  },
  toggleCallStack: () =>
    set((state) => {
      const next = !state.isCallStackOpen;
      const isMedium =
        typeof window !== "undefined" &&
        window.innerWidth >= 768 &&
        window.innerWidth <= 1024;
      if (isMedium && next) {
        return {
          isCallStackOpen: true,
          isFloatingVariablesOpen: false,
          isFloatingHashMapOpen: false,
        };
      }
      return { isCallStackOpen: next };
    }),

  isFloatingVariablesOpen: false,
  setIsFloatingVariablesOpen: (open: boolean) => {
    const isMedium =
      typeof window !== "undefined" &&
      window.innerWidth >= 768 &&
      window.innerWidth <= 1024;
    if (isMedium && open) {
      set({
        isFloatingVariablesOpen: true,
        isCallStackOpen: false,
        isFloatingHashMapOpen: false,
      });
      return;
    }
    set({ isFloatingVariablesOpen: open });
  },
  toggleFloatingVariables: () =>
    set((state) => {
      const next = !state.isFloatingVariablesOpen;
      const isMedium =
        typeof window !== "undefined" &&
        window.innerWidth >= 768 &&
        window.innerWidth <= 1024;
      if (isMedium && next) {
        return {
          isFloatingVariablesOpen: true,
          isCallStackOpen: false,
          isFloatingHashMapOpen: false,
        };
      }
      return { isFloatingVariablesOpen: next };
    }),

  isFloatingHashMapOpen: false,
  setIsFloatingHashMapOpen: (open: boolean) => {
    const isMedium =
      typeof window !== "undefined" &&
      window.innerWidth >= 768 &&
      window.innerWidth <= 1024;
    if (isMedium && open) {
      set({
        isFloatingHashMapOpen: true,
        isCallStackOpen: false,
        isFloatingVariablesOpen: false,
      });
      return;
    }
    set({ isFloatingHashMapOpen: open });
  },
  toggleFloatingHashMap: () =>
    set((state) => {
      const next = !state.isFloatingHashMapOpen;
      const isMedium =
        typeof window !== "undefined" &&
        window.innerWidth >= 768 &&
        window.innerWidth <= 1024;
      if (isMedium && next) {
        return {
          isFloatingHashMapOpen: true,
          isCallStackOpen: false,
          isFloatingVariablesOpen: false,
        };
      }
      return { isFloatingHashMapOpen: next };
    }),

  focusedNodeId: null,
  setFocusedNodeId: (id: string | null) => set({ focusedNodeId: id }),
  inspectedNodeId: null,
  setInspectedNodeId: (id: string | null) =>
    set({
      inspectedNodeId: id,
      ...(id !== null ? { inspectedPointerName: null } : {}),
    }),
  inspectedPointerName: null,
  setInspectedPointerName: (name: string | null) =>
    set({
      inspectedPointerName: name,
      ...(name !== null ? { inspectedNodeId: null } : {}),
    }),

  reset: () => {
    activeExecutionToken++;
    activeExecutionMode = null;
    cancelActiveExecution();
    resetWorkerDispatchRateLimit();
    set({
      status: "idle",
      runTrigger: 0,
      frames: [],
      framesMap: {},
      breakpoints: [],
      isRunning: false,
      isExecuting: false,
      isDebugMode: false,
      executionResult: null,
      activeTestCaseIndex: 0,
      activeTab: "testcase",
      runMessage: null,
      runTimestamps: [],
      currentStep: 0,
      isPlaying: false,
      playbackSpeed: 1,
      isPlayerOpen: false,
      isTrackerOpen: false,
      autoFollow: true,
      editorFullscreen: false,
      isFocusMode: false,
      visualizerFullscreen: false,
      isFullScreen: false,
      isFloatingCodeOpen: false,
      isCallStackOpen: false,
      isFloatingVariablesOpen: false,
      isFloatingHashMapOpen: false,
      activeEditor: null,
      focusedNodeId: null,
      inspectedNodeId: null,
      inspectedPointerName: null,
    });
  },

  resetExecution: () => get().reset(),
}));
