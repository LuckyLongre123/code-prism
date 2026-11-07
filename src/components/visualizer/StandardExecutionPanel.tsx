"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  Eye,
  CheckSquare,
  Terminal,
  Plus,
  Trash2,
  Code,
  Layers,
  HelpCircle,
  Maximize2,
  Minimize2,
  ChevronUp,
  ChevronDown,
  AlertTriangle,
  AlertCircle,
  Loader2,
  Play,
  PanelLeftOpen,
  PanelLeftClose,
  Variable,
} from "lucide-react";
import { ProblemDef, TestCase } from "@/types";
import {
  useExecutionStore,
  isProblemNonVisualizable,
} from "@/lib/store/execution-store";
import { Toast } from "@/components/ui/Toast";
import { useWorkspacePanels } from "@/components/workspace/WorkspacePanelContext";
import { useKeyboardShortcuts } from "@/components/player/useKeyboardShortcuts";
import { ExecutionResultCard } from "./ExecutionResultCard";
import { TestResultSkeleton } from "./TestResultSkeleton";
import { FloatingCodePanel } from "./FloatingCodePanel";
import { CallStackPanel } from "@/components/workspace/CallStackPanel";
import { FloatingVariablesPanel } from "./FloatingVariablesPanel";
import { TimeTravelPlayer } from "@/components/player/TimeTravelPlayer";
import { FullScreenTestCaseSelector } from "./FullScreenTestCaseSelector";

export interface VariableEntry {
  name: string;
  key: string;
  value: string;
}

/**
 * Derives a human-readable parameter name based on problem metadata or starterCode signature.
 */
export function inferParamName(problem?: ProblemDef): string {
  if (!problem) return "input";
  if (problem.dataStructureCategory === "LinkedList") return "head";
  if (problem.dataStructureCategory === "Tree") return "root";
  if (problem.starterCode) {
    const match = problem.starterCode.match(
      /function\s+[a-zA-Z0-9_$]+\s*\(\s*([a-zA-Z_$][a-zA-Z0-9_$]*)/,
    );
    if (match && match[1]) {
      return match[1];
    }
  }
  if (problem.dataStructureCategory === "String") return "s";
  return "nums";
}

/**
 * Formats any JavaScript value into a clean, syntax-safe string.
 * Prevents React child object errors and handles 2D arrays, nulls, and primitives cleanly.
 */
export function formatVariableValue(val: unknown): string {
  if (val === null) return "null";
  if (val === undefined) return "undefined";
  if (typeof val === "boolean" || typeof val === "number") return String(val);
  if (typeof val === "string") {
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      return val;
    }
    return JSON.stringify(val);
  }
  if (Array.isArray(val)) {
    try {
      const items = val.map((item) => {
        if (item === null) return "null";
        if (item === undefined) return "undefined";
        if (typeof item === "string") return JSON.stringify(item);
        if (typeof item === "object") return formatVariableValue(item);
        return String(item);
      });
      return `[${items.join(", ")}]`;
    } catch {
      return JSON.stringify(val);
    }
  }
  if (typeof val === "object") {
    if ("values" in (val as any) && Array.isArray((val as any).values)) {
      return `[${(val as any).values.join(", ")}]`;
    }
    if ("val" in (val as any) || "next" in (val as any)) {
      const values: number[] = [];
      const seen = new Set<unknown>();
      let curr: any = val;
      while (curr && typeof curr === "object") {
        if (seen.has(curr)) break;
        seen.add(curr);
        values.push(curr.val);
        curr = curr.next;
      }
      return `[${values.join(", ")}]`;
    }
    try {
      return JSON.stringify(val);
    } catch {
      return String(val);
    }
  }
  return String(val);
}

/**
 * Universal Test Case Variable Mapper.
 * Maps any problem input shape (objects, arrays, primitives) into clean VariableEntry rows.
 * Guarantees zero React child object crashes.
 */
export function getTestCaseVariables(
  input: unknown,
  problem?: ProblemDef,
): VariableEntry[] {
  const fallbackParam = inferParamName(problem);

  if (input === null || input === undefined) {
    return [{ name: `${fallbackParam} =`, key: fallbackParam, value: "[]" }];
  }

  if (Array.isArray(input)) {
    return [
      {
        name: `${fallbackParam} =`,
        key: fallbackParam,
        value: formatVariableValue(input),
      },
    ];
  }

  if (typeof input !== "object") {
    return [
      {
        name: `${fallbackParam} =`,
        key: fallbackParam,
        value: formatVariableValue(input),
      },
    ];
  }

  const obj = input as Record<string, unknown>;
  const entries: VariableEntry[] = [];

  // Order priority: 'list', 'head', 'pos', then other keys
  if ("list" in obj) {
    entries.push({
      name: "head =",
      key: "list",
      value: formatVariableValue(obj.list),
    });
  } else if ("head" in obj) {
    entries.push({
      name: "head =",
      key: "head",
      value: formatVariableValue(obj.head),
    });
  }

  if ("pos" in obj && obj.pos !== undefined) {
    entries.push({ name: "pos =", key: "pos", value: String(obj.pos) });
  }

  for (const [key, val] of Object.entries(obj)) {
    if (key === "list" || key === "head" || key === "pos") continue;
    entries.push({ name: `${key} =`, key, value: formatVariableValue(val) });
  }

  if (entries.length === 0) {
    entries.push({
      name: `${fallbackParam} =`,
      key: fallbackParam,
      value: JSON.stringify(obj),
    });
  }

  return entries;
}

/**
 * Universal Source Mode Line Formatter.
 */
export function getRawSourceLines(
  cases: TestCase[],
  _problem?: ProblemDef,
): string[] {
  const lines: string[] = [];
  for (const tc of cases) {
    const input = tc.input;
    if (input === null || input === undefined) {
      lines.push("[]");
      continue;
    }
    if (Array.isArray(input)) {
      lines.push(formatVariableValue(input));
      continue;
    }
    if (typeof input !== "object") {
      lines.push(formatVariableValue(input));
      continue;
    }
    const obj = input as Record<string, unknown>;
    if ("list" in obj) {
      lines.push(formatVariableValue(obj.list));
    } else if ("head" in obj) {
      lines.push(formatVariableValue(obj.head));
    }
    if ("pos" in obj && obj.pos !== undefined) {
      lines.push(String(obj.pos));
    }
    for (const [key, val] of Object.entries(obj)) {
      if (key === "list" || key === "head" || key === "pos") continue;
      lines.push(formatVariableValue(val));
    }
  }
  return lines;
}

export interface StandardExecutionPanelProps {
  problem: ProblemDef;
  children:
    | React.ReactNode
    | ((props: {
        activeTestCase?: TestCase;
        allTestCases: TestCase[];
        activeCaseIndex: number;
        containerRef: React.RefObject<HTMLDivElement | null>;
      }) => React.ReactNode);
  extraDocks?: (
    containerRef: React.RefObject<HTMLDivElement | null>,
  ) => React.ReactNode;
  headerActions?: React.ReactNode;
  visualizerTabTitle?: string;
  hideFloatingDocks?: boolean;
  activeTab?: "visualizer" | "testcase" | "result";
  isDebugMode?: boolean;
  isFullScreen?: boolean;
  isFloatingCodeOpen?: boolean;
  isCallStackOpen?: boolean;
  frames?: any[];
}

/**
 * StandardExecutionPanel
 * Standardized execution panel UI across ALL problems in AlgoTrace.
 * Provides the clean LeetCode tabbed design ('Visualizer', 'Testcase', 'Result')
 * with full custom case management, inline validation, and execution results.
 */
export function StandardExecutionPanel({
  problem,
  children,
  extraDocks,
  headerActions,
  visualizerTabTitle = "Visualizer",
  hideFloatingDocks = false,
  activeTab: controlledActiveTab,
  isDebugMode: controlledIsDebugMode,
  isFullScreen: controlledIsFullScreen,
  isFloatingCodeOpen: controlledIsFloatingCodeOpen,
  isCallStackOpen: controlledIsCallStackOpen,
  frames: controlledFrames,
}: StandardExecutionPanelProps) {
  useKeyboardShortcuts();

  const containerRef = useRef<HTMLDivElement>(null);

  const storeActiveTab = useExecutionStore((state) => state.activeTab);
  const activeTab = controlledActiveTab ?? storeActiveTab;
  const setActiveTab = useExecutionStore((state) => state.setActiveTab);
  const activeCaseIndex = useExecutionStore(
    (state) => state.activeTestCaseIndex,
  );
  const setActiveCaseIndex = useExecutionStore(
    (state) => state.setActiveTestCaseIndex,
  );
  const executionResult = useExecutionStore((state) => state.executionResult);
  const isRunning = useExecutionStore((state) => state.isRunning);

  const customTestCases = useExecutionStore((state) => state.customTestCases);
  const setCustomTestCases = useExecutionStore(
    (state) => state.setCustomTestCases,
  );
  const testCaseInputOverrides = useExecutionStore(
    (state) => state.testCaseInputOverrides,
  );
  const setTestCaseInputOverride = useExecutionStore(
    (state) => state.setTestCaseInputOverride,
  );
  const removeCustomTestCase = useExecutionStore(
    (state) => state.removeCustomTestCase,
  );
  const isVisualizerFullscreen = useExecutionStore(
    (state) => state.visualizerFullscreen,
  );
  const storeIsFullScreen = useExecutionStore(
    (state) => state.isFullScreen ?? state.visualizerFullscreen,
  );
  const isFullScreen = controlledIsFullScreen ?? storeIsFullScreen;
  const setIsFullScreen = useExecutionStore((state) => state.setIsFullScreen);
  const toggleFullScreen = useExecutionStore((state) => state.toggleFullScreen);
  const isTrackerOpen = useExecutionStore((state) => state.isTrackerOpen);
  const isPlayerOpen = useExecutionStore((state) => state.isPlayerOpen);
  const setIsTrackerOpen = useExecutionStore((state) => state.setIsTrackerOpen);
  const storeIsDebugMode = useExecutionStore((state) => state.isDebugMode);
  const isDebugMode = controlledIsDebugMode ?? storeIsDebugMode;
  const storeFrames = useExecutionStore((state) => state.frames);
  const frames = controlledFrames ?? storeFrames;
  const storeIsFloatingCodeOpen = useExecutionStore(
    (state) => state.isFloatingCodeOpen,
  );
  const isFloatingCodeOpen =
    controlledIsFloatingCodeOpen ?? storeIsFloatingCodeOpen;
  const toggleFloatingCode = useExecutionStore(
    (state) => state.toggleFloatingCode,
  );
  const storeIsCallStackOpen = useExecutionStore(
    (state) => state.isCallStackOpen,
  );
  const isCallStackOpen = controlledIsCallStackOpen ?? storeIsCallStackOpen;
  const toggleCallStack = useExecutionStore((state) => state.toggleCallStack);

  const isFloatingVariablesOpen = useExecutionStore(
    (state) => state.isFloatingVariablesOpen,
  );
  const toggleFloatingVariables = useExecutionStore(
    (state) => state.toggleFloatingVariables,
  );
  const setIsFloatingCodeOpen = useExecutionStore(
    (state) => state.setIsFloatingCodeOpen,
  );
  const setIsCallStackOpen = useExecutionStore(
    (state) => state.setIsCallStackOpen,
  );

  const breakpoints = useExecutionStore((state) => state.breakpoints);
  const isNonVisualizable = isProblemNonVisualizable(problem);
  const canDebug =
    !isNonVisualizable || (breakpoints && breakpoints.length > 0);

  // Default layout for non-visualizable problems: automatically open Floating Code and Call Stack panels on entering debug
  const prevDebugModeRef = useRef(isDebugMode);
  useEffect(() => {
    if (!prevDebugModeRef.current && isDebugMode) {
      if (isNonVisualizable) {
        setIsFloatingCodeOpen(true);
        setIsCallStackOpen(true);
      }
    }
    prevDebugModeRef.current = isDebugMode;
  }, [
    isDebugMode,
    isNonVisualizable,
    setIsFloatingCodeOpen,
    setIsCallStackOpen,
  ]);

  const [breakpointToastMessage, setBreakpointToastMessage] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (!breakpointToastMessage) return;
    const timer = setTimeout(() => {
      setBreakpointToastMessage(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [breakpointToastMessage]);

  useEffect(() => {
    const handleBreakpointNotice = (e: Event) => {
      const custom = e as CustomEvent<{ message: string }>;
      setBreakpointToastMessage(
        custom.detail?.message ||
          "Please apply at least one breakpoint to debug this code.",
      );
    };
    window.addEventListener(
      "algotrace:breakpoint-warning",
      handleBreakpointNotice,
    );
    return () =>
      window.removeEventListener(
        "algotrace:breakpoint-warning",
        handleBreakpointNotice,
      );
  }, []);

  const [isSourceMode, setIsSourceMode] = useState<boolean>(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);

  const [variableTextOverrides, setVariableTextOverrides] = useState<
    Record<string, Record<string, string>>
  >({});
  const [validationErrors, setValidationErrors] = useState<
    Record<string, Record<string, string>>
  >({});
  const [constraintErrors, setConstraintErrors] = useState<
    Record<string, string | null>
  >({});

  const {
    isVisualizerCollapsed,
    toggleVisualizerCollapse,
    isVisualizerMaximized,
    toggleVisualizerMaximize,
  } = useWorkspacePanels();

  // Escape key listener to exit visualizer fullscreen (desktop only during debug mode)
  useEffect(() => {
    if (!isFullScreen && !isVisualizerFullscreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (
          isDebugMode &&
          typeof window !== "undefined" &&
          window.innerWidth < 1024
        ) {
          return;
        }
        useExecutionStore.getState().setIsFullScreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFullScreen, isVisualizerFullscreen, isDebugMode]);

  // Combined list of static + dynamically added custom test cases, with input overrides merged
  const allTestCases = useMemo<TestCase[]>(() => {
    const baseCases = problem?.testCases ?? [];
    const combined = [...baseCases, ...customTestCases];
    return combined.map((tc) => {
      if (testCaseInputOverrides[tc.id] !== undefined) {
        return {
          ...tc,
          input: testCaseInputOverrides[tc.id],
        };
      }
      return tc;
    });
  }, [problem?.testCases, customTestCases, testCaseInputOverrides]);

  const hasTestCases = allTestCases.length > 0;
  const activeTestCase = allTestCases[activeCaseIndex] ?? allTestCases[0];

  const activeConstraintError = useMemo(() => {
    if (!activeTestCase) return null;
    const directErr = constraintErrors[activeTestCase.id];
    if (directErr !== undefined) return directErr;
    if (problem?.validateInput && activeTestCase?.input) {
      const res = problem.validateInput(activeTestCase.input as any);
      return res.isValid
        ? null
        : res.error
          ? String(res.error)
          : "Invalid testcase input";
    }
    return null;
  }, [activeTestCase, constraintErrors, problem]);

  const variables = useMemo(() => {
    return getTestCaseVariables(activeTestCase?.input, problem);
  }, [activeTestCase?.input, problem]);

  const rawSourceLines = useMemo(() => {
    return getRawSourceLines(allTestCases, problem);
  }, [allTestCases, problem]);

  const getVariableValue = (
    caseId: string,
    key: string,
    fallback: string,
  ): string => {
    const override = variableTextOverrides[caseId]?.[key];
    return override !== undefined ? String(override) : String(fallback);
  };

  const handleVariableChange = (caseId: string, key: string, val: string) => {
    setVariableTextOverrides((prev) => ({
      ...prev,
      [caseId]: {
        ...(prev[caseId] ?? {}),
        [key]: val,
      },
    }));

    let errorMsg: string | null = null;
    let parsedVal: unknown = undefined;
    const trimmed = val.trim();

    if (trimmed.startsWith("[") || trimmed.endsWith("]")) {
      if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) {
        errorMsg =
          'Invalid array syntax: Missing opening or closing bracket "[" / "]"';
      } else {
        try {
          parsedVal = JSON.parse(trimmed);
          if (!Array.isArray(parsedVal)) {
            errorMsg = "Expected an array format, e.g. [1, 2, 3]";
          }
        } catch (e: unknown) {
          const message = e instanceof Error ? e.message : "Syntax error";
          errorMsg = `Invalid JSON array: ${message}`;
        }
      }
    } else if (trimmed === "true" || trimmed === "false") {
      parsedVal = trimmed === "true";
    } else if (!isNaN(Number(trimmed)) && trimmed !== "") {
      parsedVal = Number(trimmed);
    } else if (trimmed.startsWith("{") || trimmed.endsWith("}")) {
      if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) {
        errorMsg =
          'Invalid JSON object: Missing opening or closing brace "{" / "}"';
      } else {
        try {
          parsedVal = JSON.parse(trimmed);
        } catch (e: unknown) {
          const message = e instanceof Error ? e.message : "Syntax error";
          errorMsg = `Invalid JSON object: ${message}`;
        }
      }
    } else {
      if (
        (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
        (trimmed.startsWith("'") && trimmed.endsWith("'"))
      ) {
        parsedVal = trimmed.slice(1, -1);
      } else {
        parsedVal = val;
      }
    }

    if (errorMsg) {
      setValidationErrors((prev) => ({
        ...prev,
        [caseId]: {
          ...(prev[caseId] ?? {}),
          [key]: errorMsg!,
        },
      }));
      return;
    }

    setValidationErrors((prev) => {
      const prevCase = prev[caseId];
      if (!prevCase || !(key in prevCase)) return prev;
      const copy = { ...prevCase };
      delete copy[key];
      return {
        ...prev,
        [caseId]: copy,
      };
    });

    const currentBaseInput = activeTestCase?.input;
    let currentObj: unknown;

    if (
      typeof currentBaseInput === "object" &&
      currentBaseInput !== null &&
      !Array.isArray(currentBaseInput)
    ) {
      const copy = { ...(currentBaseInput as Record<string, unknown>) };
      copy[key] = parsedVal;
      currentObj = copy;
    } else {
      currentObj = parsedVal;
    }

    setTestCaseInputOverride(caseId, currentObj);

    if (problem?.validateInput) {
      const valResult = problem.validateInput(currentObj as any);
      setConstraintErrors((prev) => ({
        ...prev,
        [caseId]: valResult.isValid
          ? null
          : valResult.error
            ? String(valResult.error)
            : "Invalid input",
      }));
    }

    if (caseId.startsWith("custom-")) {
      if (problem?.oracle) {
        try {
          const updatedExpected = problem.oracle(currentObj as any);
          setCustomTestCases((prev) =>
            prev.map((c) =>
              c.id === caseId ? { ...c, expected: updatedExpected } : c,
            ),
          );
        } catch {
          // preserve
        }
      } else if (problem?.id === "linked-list-cycle") {
        const posVal = key === "pos" ? parsedVal : (currentObj as any)?.pos;
        const expectedBool =
          posVal !== undefined && posVal !== -1 && posVal !== "-1";
        setCustomTestCases((prev) =>
          prev.map((c) =>
            c.id === caseId ? { ...c, expected: expectedBool } : c,
          ),
        );
      }
    }
  };

  const handleAddCase = () => {
    const currentInput = activeTestCase?.input;
    const duplicatedInput =
      currentInput !== undefined
        ? JSON.parse(JSON.stringify(currentInput))
        : problem?.testCases?.[0]?.input !== undefined
          ? JSON.parse(JSON.stringify(problem.testCases[0].input))
          : { nums: [1, 2, 3, 4] };

    const newCaseId = `custom-${Date.now()}`;
    const newCaseIndex = allTestCases.length;

    let computedExpected: unknown = activeTestCase?.expected ?? false;
    if (problem?.oracle) {
      try {
        computedExpected = problem.oracle(duplicatedInput);
      } catch {
        computedExpected = activeTestCase?.expected ?? false;
      }
    } else if (problem?.id === "linked-list-cycle") {
      computedExpected =
        duplicatedInput?.pos !== undefined &&
        duplicatedInput.pos !== -1 &&
        duplicatedInput.pos !== "-1";
    }

    const newCase: TestCase = {
      id: newCaseId,
      name: `Case ${newCaseIndex + 1}`,
      input: duplicatedInput,
      expected: computedExpected,
      explanation: "User custom test case",
    };

    setCustomTestCases((prev) => [...prev, newCase]);
    setActiveCaseIndex(newCaseIndex);
    setActiveTab("testcase");
  };

  const handleDeleteCustomCase = (caseId: string) => {
    removeCustomTestCase(caseId);
    setVariableTextOverrides((prev) => {
      const copy = { ...prev };
      delete copy[caseId];
      return copy;
    });
    setValidationErrors((prev) => {
      const copy = { ...prev };
      delete copy[caseId];
      return copy;
    });
  };

  if (!hasTestCases) {
    return (
      <div className="flex h-full flex-col bg-panel">
        <div className="flex h-10 items-center border-b border-border bg-panel px-3">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <Eye className="h-4 w-4 text-muted" />
            <span>{visualizerTabTitle}</span>
          </div>
        </div>
        <div className="flex h-full flex-1 flex-col items-center justify-center p-6 text-center">
          <div className="mb-3 rounded-full border border-border bg-background p-3 text-muted">
            <Terminal className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            No Test Cases Available
          </h3>
          <p className="mt-1 max-w-sm text-xs text-muted">
            This problem does not currently define any test cases to visualize.
          </p>
          <button
            type="button"
            onClick={handleAddCase}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-easy px-3 py-1.5 text-sm font-semibold text-background hover:bg-easy/90 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add Custom Testcase</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative flex w-full flex-col bg-panel select-none transition-all ${
        isVisualizerCollapsed && !isFullScreen
          ? "h-10 max-h-10 overflow-hidden"
          : "h-full"
      }`}
    >
      {/* Top Header Tabs matching LeetCode Panel Tabs (Strictly hidden in Full Size Mode) */}
      <div
        id="execution-panel-header"
        className={`${
          isFullScreen ? "hidden" : "flex"
        } h-10 items-center justify-between border-b border-border bg-panel px-2 sm:px-3 select-none shrink-0 overflow-x-auto whitespace-nowrap scrollbar-hide gap-2 min-w-0`}
      >
        <div className="flex items-center gap-1 sm:gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("visualizer")}
            className={`flex items-center gap-1.5 sm:gap-1.5 border-b-2 px-2.5 sm:px-3 py-2 sm:py-2 text-sm sm:text-sm font-medium transition-colors cursor-pointer ${
              activeTab === "visualizer"
                ? "border-easy text-foreground font-semibold"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            <Eye className="h-4 w-4 sm:h-4 sm:w-4" />
            <span>{visualizerTabTitle}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("testcase")}
            className={`flex items-center gap-1.5 sm:gap-1.5 border-b-2 px-2.5 sm:px-3 py-2 sm:py-2 text-sm sm:text-sm font-medium transition-colors cursor-pointer ${
              activeTab === "testcase" || activeTab === ("testcases" as any)
                ? "border-easy text-foreground font-semibold"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            <CheckSquare className="h-4 w-4 sm:h-4 sm:w-4 text-[#2cbb5d]" />
            <span>Testcase</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("result")}
            className={`flex items-center gap-1.5 sm:gap-1.5 border-b-2 px-2.5 sm:px-3 py-2 sm:py-2 text-sm sm:text-sm font-medium transition-colors cursor-pointer ${
              activeTab === "result" || activeTab === ("testresult" as any)
                ? "border-easy text-foreground font-semibold"
                : "border-transparent text-muted hover:text-foreground"
            }`}
            title="Execution results (Test Result)"
          >
            <Terminal className="h-4 w-4 sm:h-4 sm:w-4" />
            <span className="hidden xs:inline">Test Result</span>
            <span className="xs:hidden">Result</span>
            {isRunning && (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
            )}
          </button>
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 text-muted shrink-0">
          {activeTab === "visualizer" && isDebugMode && (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Show Tracker Button (when actively debugging and dock is dismissed) */}
              {!isTrackerOpen && !isPlayerOpen && (
                <button
                  type="button"
                  onClick={() => {
                    setIsTrackerOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md bg-easy/15 border border-easy/40 text-easy hover:bg-easy/25 hover:border-easy/60 transition-all active:scale-95 cursor-pointer shadow-xs"
                  title="Show Tracker Dock"
                  aria-label="Show Tracker"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span className="hidden xs:inline">Show Tracker</span>
                  <span className="xs:hidden">Tracker</span>
                </button>
              )}

              {/* In-Visualizer Testcase Switcher */}
              {allTestCases.length > 0 && (
                <>
                  {/* Mobile Compact Dropdown */}
                  <div className="flex md:hidden relative items-center">
                    <select
                      value={activeCaseIndex}
                      onChange={(e) =>
                        setActiveCaseIndex(Number(e.target.value))
                      }
                      className="h-7 appearance-none rounded-md border border-border/80 bg-background dark:bg-black/40 pl-2 pr-6 text-xs font-mono font-medium text-foreground cursor-pointer focus:outline-none focus:border-easy"
                      aria-label="Select test case"
                    >
                      {allTestCases.map((tc, idx) => {
                        const label = tc.id.startsWith("custom-")
                          ? tc.name
                          : `Case ${idx + 1}`;
                        return (
                          <option
                            key={tc.id ?? idx}
                            value={idx}
                            className="bg-panel text-foreground"
                          >
                            {label}
                          </option>
                        );
                      })}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-muted" />
                  </div>

                  {/* Desktop / Tablet View */}
                  <div className="hidden md:flex items-center">
                    {allTestCases.length <= 4 ? (
                      <div className="flex items-center gap-0.5 rounded-md border border-border/80 bg-panel-border/50 dark:bg-black/40 p-0.5 select-none">
                        {allTestCases.map((tc, idx) => {
                          const isActive = activeCaseIndex === idx;
                          const label = tc.id.startsWith("custom-")
                            ? tc.name
                            : `Case ${idx + 1}`;
                          return (
                            <button
                              key={tc.id ?? idx}
                              type="button"
                              onClick={() => setActiveCaseIndex(idx)}
                              className={`px-2 py-0.5 rounded text-xs font-mono font-medium transition-all active:scale-95 cursor-pointer ${
                                isActive
                                  ? "bg-easy text-background font-semibold shadow-xs"
                                  : "text-muted hover:text-foreground hover:bg-panel"
                              }`}
                              title={`Switch to ${label}`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="relative inline-flex items-center">
                        <select
                          value={activeCaseIndex}
                          onChange={(e) =>
                            setActiveCaseIndex(Number(e.target.value))
                          }
                          className="h-7 appearance-none rounded-md border border-border/80 bg-background dark:bg-black/40 pl-2 pr-6 text-xs font-mono font-medium text-foreground cursor-pointer focus:outline-none focus:border-easy"
                          aria-label="Select test case"
                        >
                          {allTestCases.map((tc, idx) => {
                            const label = tc.id.startsWith("custom-")
                              ? tc.name
                              : `Case ${idx + 1}`;
                            return (
                              <option
                                key={tc.id ?? idx}
                                value={idx}
                                className="bg-panel text-foreground"
                              >
                                {label}
                              </option>
                            );
                          })}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-muted" />
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {headerActions}

          {/* Debug Mode Full Size / Max Size Toggle Button */}
          {isDebugMode && (
            <button
              id="fullscreen-toggle-btn"
              type="button"
              onClick={toggleFullScreen}
              className="hidden md:flex items-center rounded p-1.5 sm:p-1 hover:bg-panel-hover hover:text-foreground transition-all active:scale-95 cursor-pointer text-muted hover:text-foreground"
              title={
                isFullScreen
                  ? "Exit Full Screen (Show Sidebar)"
                  : "Full Size (Hide Sidebar)"
              }
              aria-label={isFullScreen ? "Exit Full Screen" : "Full Size"}
            >
              {isFullScreen ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}

          {/* Universal Panel Maximize within Split-Pane Layout across ALL tabs */}
          <button
            id="visualizer-maximize-btn"
            type="button"
            onClick={toggleVisualizerMaximize}
            className="rounded p-1.5 sm:p-1 hover:bg-panel-hover hover:text-foreground transition-all active:scale-95 cursor-pointer"
            title={
              isVisualizerMaximized ? "Restore Panel Height" : "Maximize Panel"
            }
            aria-label={
              isVisualizerMaximized ? "Restore Panel Height" : "Maximize Panel"
            }
          >
            {isVisualizerMaximized ? (
              <Minimize2 className="h-4 w-4 sm:h-4 sm:w-4" />
            ) : (
              <Maximize2 className="h-4 w-4 sm:h-4 sm:w-4" />
            )}
          </button>

          <button
            id="visualizer-collapse-btn"
            type="button"
            onClick={toggleVisualizerCollapse}
            className="rounded p-1.5 sm:p-1 hover:bg-panel-hover hover:text-foreground transition-all active:scale-95 cursor-pointer"
            title={isVisualizerCollapsed ? "Expand panel" : "Collapse panel"}
            aria-label={
              isVisualizerCollapsed ? "Expand panel" : "Collapse panel"
            }
          >
            {isVisualizerCollapsed ? (
              <ChevronUp className="h-4.5 w-4.5 sm:h-4.5 sm:w-4.5" />
            ) : (
              <ChevronDown className="h-4.5 w-4.5 sm:h-4.5 sm:w-4.5" />
            )}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {!isVisualizerCollapsed && (
        <div
          id="visualizer-canvas-container"
          className="flex-1 min-h-0 h-full w-full overflow-hidden relative flex flex-col"
        >
          {/* TAB 1: Visualizer */}
          {activeTab === "visualizer" && (
            <div className="relative flex-1 min-h-0 h-full w-full overflow-hidden flex flex-col">
              {/* Full Size Mode: Top-Right Floating Controls (Testcase Selector, Sleek Toggles & Exit Button) */}
              {isFullScreen && (
                <div className="absolute top-2.5 right-2.5 z-30 flex items-center gap-2 select-none max-w-[calc(100%-1.5rem)]">
                  {allTestCases && allTestCases.length > 0 && (
                    <FullScreenTestCaseSelector testCases={allTestCases} />
                  )}

                  {isDebugMode && (
                    <div className="flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-800/80 backdrop-blur p-0.5 shadow-md select-none shrink-0">
                      <button
                        type="button"
                        id="fullscreen-toggle-code-btn"
                        onClick={toggleFloatingCode}
                        className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-mono font-medium transition-all duration-150 active:scale-95 cursor-pointer ${
                          isFloatingCodeOpen
                            ? "bg-easy/20 text-easy font-semibold border border-easy/50 shadow-[0_0_8px_rgba(0,184,163,0.3)]"
                            : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700/50 border border-transparent"
                        }`}
                        title={
                          isFloatingCodeOpen
                            ? "Hide Code Panel (C)"
                            : "Show Code Panel (C)"
                        }
                        aria-label="Toggle Code Panel"
                      >
                        <Code className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Code</span>
                      </button>

                      <button
                        type="button"
                        id="fullscreen-toggle-stack-btn"
                        onClick={toggleCallStack}
                        className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-mono font-medium transition-all duration-150 active:scale-95 cursor-pointer ${
                          isCallStackOpen
                            ? "bg-easy/20 text-easy font-semibold border border-easy/50 shadow-[0_0_8px_rgba(0,184,163,0.3)]"
                            : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700/50 border border-transparent"
                        }`}
                        title={
                          isCallStackOpen
                            ? "Hide Call Stack (S)"
                            : "Show Call Stack (S)"
                        }
                        aria-label="Toggle Call Stack"
                      >
                        <Layers className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Stack</span>
                      </button>

                      <button
                        type="button"
                        id="fullscreen-toggle-vars-btn"
                        onClick={toggleFloatingVariables}
                        className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-mono font-medium transition-all duration-150 active:scale-95 cursor-pointer ${
                          isFloatingVariablesOpen
                            ? "bg-easy/20 text-easy font-semibold border border-easy/50 shadow-[0_0_8px_rgba(0,184,163,0.3)]"
                            : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700/50 border border-transparent"
                        }`}
                        title={
                          isFloatingVariablesOpen
                            ? "Hide Variables Panel"
                            : "Show Variables Panel"
                        }
                        aria-label="Toggle Variables Panel"
                      >
                        <Variable className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Vars</span>
                      </button>
                    </div>
                  )}

                  <div className="h-5 w-px bg-zinc-700/80 shrink-0 mx-0.5" />

                  <button
                    id="exit-fullscreen-btn"
                    type="button"
                    onClick={() => setIsFullScreen(false)}
                    className="flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800/80 backdrop-blur px-2.5 py-1.5 text-xs font-medium text-zinc-200 shadow-md hover:bg-zinc-700/60 hover:text-white transition-all cursor-pointer select-none active:scale-95 shrink-0"
                    title="Exit Full Screen (Restore Left Sidebar & Editor) (Esc)"
                    aria-label="Exit Full Screen"
                  >
                    <Minimize2 className="h-3.5 w-3.5 text-zinc-400" />
                    <span>Exit</span>
                  </button>
                </div>
              )}

              {/* Max Size Mode: Top-Right Floating Controls (Sleek Toggles & Full Screen Button) */}
              {isDebugMode && !isFullScreen && (
                <div className="absolute top-2.5 right-2.5 z-30 flex items-center gap-2 select-none">
                  <div className="flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-800/80 backdrop-blur p-0.5 shadow-md select-none shrink-0">
                    <button
                      type="button"
                      id="canvas-toggle-code-btn"
                      onClick={toggleFloatingCode}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-mono font-medium transition-all duration-150 active:scale-95 cursor-pointer ${
                        isFloatingCodeOpen
                          ? "bg-easy/20 text-easy font-semibold border border-easy/50 shadow-[0_0_8px_rgba(0,184,163,0.3)]"
                          : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700/50 border border-transparent"
                      }`}
                      title={
                        isFloatingCodeOpen
                          ? "Hide Code Panel (C)"
                          : "Show Code Panel (C)"
                      }
                      aria-label="Toggle Code Panel"
                    >
                      <Code className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Code</span>
                    </button>

                    <button
                      type="button"
                      id="canvas-toggle-stack-btn"
                      onClick={toggleCallStack}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-mono font-medium transition-all duration-150 active:scale-95 cursor-pointer ${
                        isCallStackOpen
                          ? "bg-easy/20 text-easy font-semibold border border-easy/50 shadow-[0_0_8px_rgba(0,184,163,0.3)]"
                          : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700/50 border border-transparent"
                      }`}
                      title={
                        isCallStackOpen
                          ? "Hide Call Stack (S)"
                          : "Show Call Stack (S)"
                      }
                      aria-label="Toggle Call Stack"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Stack</span>
                    </button>

                    <button
                      type="button"
                      id="canvas-toggle-vars-btn"
                      onClick={toggleFloatingVariables}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-mono font-medium transition-all duration-150 active:scale-95 cursor-pointer ${
                        isFloatingVariablesOpen
                          ? "bg-easy/20 text-easy font-semibold border border-easy/50 shadow-[0_0_8px_rgba(0,184,163,0.3)]"
                          : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700/50 border border-transparent"
                      }`}
                      title={
                        isFloatingVariablesOpen
                          ? "Hide Variables Panel"
                          : "Show Variables Panel"
                      }
                      aria-label="Toggle Variables Panel"
                    >
                      <Variable className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Vars</span>
                    </button>
                  </div>

                  <button
                    id="enter-fullscreen-btn"
                    type="button"
                    onClick={() => setIsFullScreen(true)}
                    className="flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800/80 backdrop-blur px-2.5 py-1.5 text-xs font-medium text-zinc-200 shadow-md hover:bg-zinc-700/60 hover:text-white transition-all cursor-pointer select-none active:scale-95 shrink-0"
                    title="Full Screen (Hide Sidebar & Editor)"
                    aria-label="Full Screen"
                  >
                    <Maximize2 className="h-3.5 w-3.5 text-zinc-400" />
                    <span>Full Screen</span>
                  </button>
                </div>
              )}

              {/* Non-debug visualizer fullscreen testcase selector fallback */}
              {!isDebugMode &&
                isVisualizerFullscreen &&
                allTestCases &&
                allTestCases.length > 0 && (
                  <div className="absolute top-2.5 right-2.5 z-30 flex items-center gap-3">
                    <FullScreenTestCaseSelector testCases={allTestCases} />
                  </div>
                )}

              {typeof children === "function"
                ? children({
                    activeTestCase,
                    allTestCases,
                    activeCaseIndex,
                    containerRef,
                  })
                : children}
            </div>
          )}

          {/* TAB 2: Testcase */}
          {(activeTab === "testcase" || activeTab === ("testcases" as any)) && (
            <div className="flex h-full flex-col overflow-y-auto p-2.5 sm:p-4 text-xs sm:text-sm font-mono text-foreground">
              {isSourceMode ? (
                /* Raw Source Text View with Line Numbers */
                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex-1 flex flex-col rounded-lg border border-border/80 bg-background dark:bg-[#1A1A1A] p-2.5 sm:p-3.5 font-mono text-xs sm:text-sm overflow-hidden max-w-2xl min-h-[140px]">
                    <div className="flex-1 flex overflow-y-auto">
                      {/* Line Numbers Gutter */}
                      <div className="pr-2.5 pl-1 select-none text-right font-mono text-xs sm:text-sm text-muted/50 border-r border-border/40">
                        {rawSourceLines.map((_, i) => (
                          <div key={i} className="leading-6">
                            {i + 1}
                          </div>
                        ))}
                      </div>

                      {/* Raw Content Lines */}
                      <div className="flex-1 pl-2.5 font-mono text-xs sm:text-sm text-foreground select-text">
                        {rawSourceLines.map((line, i) => (
                          <div
                            key={i}
                            className="leading-6 whitespace-pre font-mono"
                          >
                            {line}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Footer with Source button in Active State */}
                  <div className="mt-5 sm:mt-8 flex items-center justify-between text-xs sm:text-sm text-muted font-sans select-none">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsSourceMode(false)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-panel-border border border-border px-2 sm:px-2.5 py-1 text-xs sm:text-sm text-foreground font-semibold hover:bg-panel-hover transition-all active:scale-95 cursor-pointer shadow-2xs"
                        title="Return to GUI Case view"
                      >
                        <Code className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-easy" />
                        <span>Source</span>
                        <span className="rounded bg-easy/20 text-easy px-1 py-0.2 text-[9px] font-mono">
                          ON
                        </span>
                      </button>
                      <span
                        className="inline-flex cursor-help items-center text-muted/70 hover:text-foreground"
                        title="Raw plain-text format of current test cases stacked vertically."
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                /* GUI Mode (Case Pills + Inputs) */
                <>
                  {/* Case Selector Pills (Case 1, Case 2, Case 3, +) */}
                  <div className="flex items-center gap-1.5 sm:gap-2 mb-3 sm:mb-4 font-sans select-none flex-wrap">
                    {allTestCases.map((tc, idx) => {
                      const isCustom = tc.id.startsWith("custom-");
                      const isActive = activeCaseIndex === idx;
                      const label = isCustom ? tc.name : `Case ${idx + 1}`;
                      return (
                        <div
                          key={tc.id ?? idx}
                          className="relative group inline-flex items-center"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveCaseIndex(idx);
                            }}
                            className={`inline-flex items-center rounded-lg px-3 py-1.5 sm:px-3.5 sm:py-1.5 text-sm sm:text-sm font-medium transition-all active:scale-95 cursor-pointer ${
                              isActive
                                ? "bg-panel-border/90 dark:bg-[#323232] border border-border/80 dark:border-transparent text-foreground font-semibold shadow-xs"
                                : "text-muted hover:text-foreground hover:bg-panel-hover border border-transparent"
                            }`}
                          >
                            <span>{label}</span>
                            {isCustom && (
                              <span
                                role="button"
                                tabIndex={0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteCustomCase(tc.id);
                                }}
                                className="ml-1.5 sm:ml-2 inline-flex h-4 w-4 sm:h-4 sm:w-4 items-center justify-center rounded-full hover:bg-hard/20 hover:text-hard text-muted text-xs leading-none transition-colors active:scale-90"
                                title="Delete custom testcase"
                              >
                                ×
                              </span>
                            )}
                          </button>
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={handleAddCase}
                      className="rounded-lg px-3 py-1.5 sm:px-3 sm:py-1.5 text-sm sm:text-sm font-medium transition-all active:scale-95 cursor-pointer flex items-center justify-center text-muted hover:text-foreground hover:bg-panel-hover border border-transparent"
                      title="Add Custom Testcase (Duplicates active case)"
                    >
                      <Plus className="h-4 w-4 sm:h-4 sm:w-4" />
                    </button>
                  </div>

                  {/* LeetCode Strict Layout: Variable Rows */}
                  {activeTestCase && (
                    <div className="flex flex-1 flex-col justify-between">
                      <div className="space-y-3 sm:space-y-4 max-w-2xl w-full">
                        {variables.map((variable, idx) => {
                          const variableError =
                            validationErrors[activeTestCase.id]?.[variable.key];
                          const inputVal = getVariableValue(
                            activeTestCase.id,
                            variable.key,
                            variable.value,
                          );
                          return (
                            <div
                              key={variable.key}
                              className="flex flex-col space-y-1 sm:space-y-1.5 w-full"
                            >
                              <label className="block text-xs sm:text-xs md:text-[13px] font-mono text-muted dark:text-[#8a8a8a] select-none break-all font-medium">
                                {variable.name}
                              </label>
                              <div
                                className={`w-full min-w-0 rounded-lg bg-background dark:bg-[#1A1A1A] border transition-all ${
                                  variableError
                                    ? "border-hard ring-1 ring-hard/30"
                                    : focusedIndex === idx
                                      ? "border-lc-blue ring-1 ring-lc-blue/30"
                                      : "border-border/80 dark:border-border/60 hover:border-border"
                                }`}
                              >
                                <input
                                  type="text"
                                  value={inputVal}
                                  onFocus={() => setFocusedIndex(idx)}
                                  onChange={(e) =>
                                    handleVariableChange(
                                      activeTestCase.id,
                                      variable.key,
                                      e.target.value,
                                    )
                                  }
                                  className="w-full min-w-0 bg-transparent px-3 py-2 sm:px-3.5 sm:py-2.5 font-mono text-sm sm:text-sm text-foreground focus:outline-none"
                                  spellCheck={false}
                                />
                              </div>
                              {variableError && (
                                <div className="flex items-start gap-1.5 text-xs sm:text-xs text-hard font-sans pt-0.5 break-words">
                                  <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                  <span className="break-words">
                                    {String(variableError)}
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Inline Constraint Validation Warning Banner */}
                      {activeConstraintError && (
                        <div className="mt-3 flex items-center gap-2 rounded-lg border border-hard/30 bg-hard/10 px-3.5 py-2.5 text-xs text-hard animate-in fade-in slide-in-from-top-1 select-none">
                          <AlertTriangle className="h-4 w-4 shrink-0 text-hard" />
                          <span className="font-sans font-medium">
                            {String(activeConstraintError)}
                          </span>
                        </div>
                      )}

                      {/* LeetCode Footer: </> Source (?) */}
                      <div className="mt-5 sm:mt-8 flex items-center justify-between text-sm sm:text-sm text-muted font-sans select-none">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setIsSourceMode(true)}
                            className="inline-flex items-center gap-1.5 rounded px-2.5 sm:px-2.5 py-1.5 sm:py-1 text-sm sm:text-sm text-muted hover:text-foreground hover:bg-panel-hover transition-all active:scale-95 cursor-pointer"
                            title="Toggle raw source test cases"
                          >
                            <Code className="h-4 w-4 sm:h-4 sm:w-4" />
                            <span>Source</span>
                          </button>
                          <span
                            className="inline-flex cursor-help items-center text-muted/70 hover:text-foreground"
                            title="Standard problem testcase inputs and visualizer configurations."
                          >
                            <HelpCircle className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                          </span>
                        </div>

                        {activeTestCase.id.startsWith("custom-") && (
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteCustomCase(activeTestCase.id)
                            }
                            className="flex items-center gap-1 text-xs sm:text-xs text-hard/80 hover:text-hard transition-colors"
                          >
                            <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                            <span>Delete Custom Case</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 3: Result */}
          {(activeTab === "result" || activeTab === ("testresult" as any)) && (
            <div className="h-full w-full overflow-hidden">
              {isRunning ? (
                <TestResultSkeleton />
              ) : executionResult ? (
                <ExecutionResultCard
                  result={executionResult}
                  problemDef={problem}
                  activeTestCaseIndex={activeCaseIndex}
                  testCases={allTestCases}
                  onSelectTestCase={(idx) => setActiveCaseIndex(idx)}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center bg-panel">
                  <div className="mb-3 rounded-full border border-border bg-background p-3 text-muted">
                    <Terminal className="h-6 w-6" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    No Execution Results Yet
                  </h3>
                  <p className="mt-1 max-w-sm text-xs text-muted">
                    Click Run or press{" "}
                    <kbd className="rounded bg-background px-1.5 py-0.5 text-[10px] font-mono border border-border text-foreground">
                      Ctrl+↵
                    </kbd>{" "}
                    to execute your code against test cases.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const { currentCode, runExecution } =
                        useExecutionStore.getState();
                      runExecution(
                        problem,
                        currentCode,
                        allTestCases,
                        activeCaseIndex,
                      );
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-easy px-3.5 py-1.5 text-xs font-semibold text-background hover:bg-easy/90 transition-colors shadow-2xs active:scale-95 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Run Code</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Floating Code Panel & Time Travel Dock (Debug Only) */}
      {isDebugMode && !hideFloatingDocks && (
        <FloatingCodePanel problem={problem} containerRef={containerRef} />
      )}
      {isDebugMode && !hideFloatingDocks && (
        <CallStackPanel
          problem={problem}
          containerRef={containerRef}
          isDebugMode={isDebugMode}
        />
      )}
      {isDebugMode && !hideFloatingDocks && (
        <FloatingVariablesPanel
          containerRef={containerRef}
          isDebugMode={isDebugMode}
        />
      )}
      {extraDocks?.(containerRef)}
      {isDebugMode &&
        canDebug &&
        (frames.length > 0 ||
          isTrackerOpen ||
          isPlayerOpen ||
          Boolean(controlledIsDebugMode)) && (
          <TimeTravelPlayer
            containerRef={containerRef}
            isOpen={
              isTrackerOpen || isPlayerOpen || Boolean(controlledIsDebugMode)
            }
            frames={frames}
          />
        )}

      {/* Breakpoint Notice Toast */}
      <Toast
        message={breakpointToastMessage || ""}
        isVisible={!!breakpointToastMessage}
        position="top-center"
        variant="warning"
      />

      {/* Floating "Show Tracker" button when debugging is active or frames exist but dock is closed */}
      {isDebugMode && frames.length > 0 && !isTrackerOpen && !isPlayerOpen && (
        <div className="fixed bottom-6 right-6 z-40 animate-in fade-in slide-in-from-bottom-2">
          <button
            type="button"
            onClick={() => {
              setIsTrackerOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-2 sm:px-3.5 sm:py-2 rounded-full border border-easy/60 bg-panel/95 hover:bg-panel text-easy shadow-2xl backdrop-blur-md text-xs font-semibold tracking-wide transition-all hover:scale-105 active:scale-95 cursor-pointer group"
            title="Show Time-Travel Tracker Dock"
            aria-label="Show Tracker"
          >
            <Play className="h-3.5 w-3.5 fill-current text-easy group-hover:scale-110 transition-transform" />
            <span>Show Tracker</span>
            {frames.length > 0 && (
              <span className="text-[10px] font-mono opacity-80 rounded bg-easy/15 px-1 py-0.2 text-easy">
                {useExecutionStore.getState().currentStep + 1}/{frames.length}
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
