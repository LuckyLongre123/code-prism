"use client";

import React, { useState, useMemo, useEffect } from "react";
import { ProblemDef, TestCase } from "@/types";
import {
  ExecutionPayload,
  useExecutionStore,
} from "@/lib/store/execution-store";
import {
  Check,
  X,
  ChevronDown,
  Heart,
  ExternalLink,
  Terminal,
} from "lucide-react";

export interface ExecutionResultCardProps {
  result: ExecutionPayload;
  problemDef: ProblemDef;
  activeTestCaseIndex?: number;
  testCases?: TestCase[];
  onSelectTestCase?: (index: number) => void;
}

type StatusType =
  | "Accepted"
  | "Wrong Answer"
  | "Runtime Error"
  | "Limit Exceeded"
  | "Compilation Error";

function getExecutionStatus(result: ExecutionPayload): StatusType {
  if (result.error) {
    const errorType = result.error.type || "";
    const errorMsg = result.error.message || "";
    if (
      errorType === "CompilationError" ||
      errorType.includes("Compilation") ||
      errorType === "SyntaxError" ||
      errorMsg.includes("Compilation") ||
      errorMsg.includes("Syntax error")
    ) {
      return "Compilation Error";
    }
    if (
      errorType.includes("LimitExceeded") ||
      errorType.includes("Timeout") ||
      errorMsg.includes("LimitExceeded") ||
      errorMsg.includes("timed out") ||
      errorMsg.includes("1000 steps")
    ) {
      return "Limit Exceeded";
    }
    return "Runtime Error";
  }

  // Strict check on batch validation:
  // If ANY case in results array evaluates to anything other than true, it is Wrong Answer.
  const batchValidation = result.batchValidation;
  if (batchValidation) {
    if (
      typeof batchValidation.passedCount === "number" &&
      typeof batchValidation.totalCount === "number" &&
      batchValidation.passedCount !== batchValidation.totalCount
    ) {
      return "Wrong Answer";
    }

    const batchResults = batchValidation.results;
    if (Array.isArray(batchResults) && batchResults.length > 0) {
      const anyFailed = batchResults.some((r) => r.passed !== true);
      if (anyFailed) {
        return "Wrong Answer";
      }
      const allPassed = batchResults.every((r) => r.passed === true);
      return allPassed ? "Accepted" : "Wrong Answer";
    }
  }

  if (result.validation && result.validation.passed === true) {
    return "Accepted";
  }

  return "Wrong Answer";
}

function formatValue(val: unknown): string {
  if (val === null) return "null";
  if (val === undefined) return "undefined";
  if (typeof val === "boolean") return val ? "true" : "false";
  if (typeof val === "number") return String(val);
  if (typeof val === "string") return val;

  // Serialized or raw Linked list node detection
  if (
    typeof val === "object" &&
    val !== null &&
    "__type" in val &&
    (val as any).__type === "ListNode"
  ) {
    const listObj = val as unknown as { values: number[]; hasCycle?: boolean };
    const base = `[${(listObj.values || []).join(",")}]`;
    return listObj.hasCycle ? `${base} (cycle detected)` : base;
  }

  if (
    typeof val === "object" &&
    val !== null &&
    ("val" in val || "next" in val)
  ) {
    const values: number[] = [];
    const seen = new Set<unknown>();
    let curr: any = val;
    let cycleDetected = false;

    while (curr && typeof curr === "object") {
      if (seen.has(curr)) {
        cycleDetected = true;
        break;
      }
      seen.add(curr);
      values.push(curr.val);
      curr = curr.next;
    }

    const base = `[${values.join(",")}]`;
    return cycleDetected ? `${base} (cycle detected)` : base;
  }

  if (Array.isArray(val)) {
    return `[${val.map((item) => formatValue(item)).join(",")}]`;
  }

  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

interface InputVariable {
  name: string;
  value: string;
}

function getInputVariables(input: unknown): InputVariable[] {
  if (input === null || input === undefined) {
    return [{ name: "head =", value: "[]" }];
  }
  if (Array.isArray(input)) {
    return [{ name: "head =", value: `[${input.join(",")}]` }];
  }
  if (typeof input !== "object") {
    return [{ name: "input =", value: String(input) }];
  }

  const obj = input as Record<string, unknown>;
  const vars: InputVariable[] = [];

  if ("list" in obj) {
    const listVal = Array.isArray(obj.list)
      ? `[${obj.list.join(",")}]`
      : String(obj.list ?? "[]");
    vars.push({ name: "head =", value: listVal });
  }

  if ("pos" in obj && obj.pos !== undefined) {
    vars.push({ name: "pos =", value: String(obj.pos) });
  }

  for (const [key, val] of Object.entries(obj)) {
    if (key === "list" || key === "pos") continue;
    vars.push({ name: `${key} =`, value: formatValue(val) });
  }

  if (vars.length === 0) {
    vars.push({ name: "input =", value: JSON.stringify(obj) });
  }

  return vars;
}

function renderDiffText(
  actual: string,
  expected: string,
  type: "output" | "expected",
) {
  if (actual === expected) {
    return <span>{type === "output" ? actual : expected}</span>;
  }

  // Find common prefix
  let prefixLen = 0;
  while (
    prefixLen < actual.length &&
    prefixLen < expected.length &&
    actual[prefixLen] === expected[prefixLen]
  ) {
    prefixLen++;
  }

  // Find common suffix
  let suffixLen = 0;
  while (
    suffixLen < actual.length - prefixLen &&
    suffixLen < expected.length - prefixLen &&
    actual[actual.length - 1 - suffixLen] ===
      expected[expected.length - 1 - suffixLen]
  ) {
    suffixLen++;
  }

  const prefix = actual.slice(0, prefixLen);
  const suffix = actual.slice(actual.length - suffixLen);
  const actualDiff = actual.slice(prefixLen, actual.length - suffixLen);
  const expectedDiff = expected.slice(prefixLen, expected.length - suffixLen);

  if (type === "output") {
    return (
      <span>
        <span>{prefix}</span>
        {actualDiff ? (
          <span className="text-red-400 font-semibold">{actualDiff}</span>
        ) : null}
        <span>{suffix}</span>
      </span>
    );
  } else {
    return (
      <span>
        <span>{prefix}</span>
        {expectedDiff ? (
          <span className="text-green-400 font-semibold">{expectedDiff}</span>
        ) : null}
        <span>{suffix}</span>
      </span>
    );
  }
}

import { TestResultSkeleton } from "./TestResultSkeleton";

export function ExecutionResultCard({
  result,
  problemDef,
  activeTestCaseIndex = 0,
  testCases,
  onSelectTestCase,
}: ExecutionResultCardProps) {
  const isRunning = useExecutionStore((state) => state.isRunning);
  const [selectedCaseIdx, setSelectedCaseIdx] =
    useState<number>(activeTestCaseIndex);
  const [isStackExpanded, setIsStackExpanded] = useState<boolean>(false);
  const [showDiff, setShowDiff] = useState<boolean>(true);
  const [isCopiedStdout, setIsCopiedStdout] = useState<boolean>(false);

  useEffect(() => {
    setSelectedCaseIdx(activeTestCaseIndex);
  }, [activeTestCaseIndex]);

  const currentCode = useExecutionStore((state) => state.currentCode);
  const setActiveTab = useExecutionStore((state) => state.setActiveTab);
  const jumpToCrashFrame = useExecutionStore((state) => state.jumpToCrashFrame);

  const handleCopyStdout = () => {
    if (!result.stdout) return;
    const text = result.stdout.join("\n");
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setIsCopiedStdout(true);
    setTimeout(() => setIsCopiedStdout(false), 2000);
  };

  const cases = testCases ?? problemDef.testCases ?? [];
  const currentCase = cases[selectedCaseIdx] ?? cases[0];
  const status = getExecutionStatus(result);

  const handleCaseClick = (idx: number) => {
    setSelectedCaseIdx(idx);
    if (onSelectTestCase) {
      onSelectTestCase(idx);
    }
  };

  const isExecutedCase = selectedCaseIdx === activeTestCaseIndex;
  const batchResult =
    result.batchValidation?.results?.find(
      (r) => r.testCaseId === currentCase?.id,
    ) ?? result.batchValidation?.results?.[selectedCaseIdx];

  // Extract failing code snippet from user's current code with accurate caret pointer
  const failedLineInfo = useMemo(() => {
    if (!result.error?.line || !currentCode) return null;
    const lines = currentCode.split("\n");
    const lineIndex = result.error.line - 1;
    if (lineIndex >= 0 && lineIndex < lines.length) {
      const lineText = lines[lineIndex];
      const indentMatch = lineText.match(/^\s*/);
      const indentLength = indentMatch ? indentMatch[0].length : 0;

      let pointerOffset = indentLength + 4;
      const errorMsg = result.error.message || "";

      // Check for undefined identifier, e.g. "hed is not defined"
      const idMatch = errorMsg.match(
        /([a-zA-Z_$][a-zA-Z0-9_$]*)\s+is not defined/,
      );
      if (idMatch && idMatch[1]) {
        const id = idMatch[1];
        const foundIdx = lineText.indexOf(id);
        if (foundIdx !== -1) {
          pointerOffset = foundIdx;
        }
      } else if (errorMsg.includes(".next") && lineText.includes(".next")) {
        pointerOffset = lineText.indexOf(".next");
      } else if (errorMsg.includes(".val") && lineText.includes(".val")) {
        pointerOffset = lineText.indexOf(".val");
      }

      return {
        lineText,
        pointerIndent: " ".repeat(Math.max(0, pointerOffset)),
      };
    }
    return null;
  }, [result.error?.line, result.error?.message, currentCode]);

  const isCppNotice = result.error?.message?.includes("WebAssembly");

  const displayErrorMessage = useMemo(() => {
    if (!result.error) return "";
    const msg = result.error.message || "";
    if (isCppNotice) {
      return msg;
    }
    const type = result.error.type || "Runtime Error";
    if (msg.startsWith(type + ":") || msg.startsWith(type)) {
      return msg;
    }
    return `${type}: ${msg}`;
  }, [result.error, isCppNotice]);

  const inputVars = useMemo(() => {
    return getInputVariables(currentCase?.input);
  }, [currentCase?.input]);

  const isCasePassed =
    batchResult !== undefined
      ? batchResult.passed === true
      : !result.batchValidation && isExecutedCase
        ? result.validation?.passed === true
        : false;

  const actualOutputString = useMemo(() => {
    if (
      batchResult &&
      "actual" in batchResult &&
      (batchResult as any).actual !== undefined
    ) {
      return formatValue((batchResult as any).actual);
    }
    if (isExecutedCase) {
      if (result.error) return result.error.message;
      return formatValue(result.output);
    }
    if (batchResult?.passed === true) {
      return formatValue(currentCase?.expected);
    }
    return batchResult?.message ?? "Test failed";
  }, [
    isExecutedCase,
    result.error,
    result.output,
    batchResult,
    currentCase?.expected,
  ]);

  const expectedOutputString = useMemo(() => {
    return formatValue(currentCase?.expected);
  }, [currentCase?.expected]);

  const isOutputMismatch = status === "Wrong Answer" || !isCasePassed;

  // Parse stack trace lines
  const stackLines = useMemo(() => {
    if (!result.error?.stack) return [];
    return result.error.stack.split("\n").filter((l) => l.trim().length > 0);
  }, [result.error?.stack]);

  if (isRunning) {
    return <TestResultSkeleton />;
  }

  const hasLongStack = stackLines.length > 5;
  const displayedStack = isStackExpanded ? stackLines : stackLines.slice(0, 5);

  return (
    <div className="flex h-full flex-col overflow-y-auto p-4 sm:p-5 font-sans text-foreground bg-panel select-text">
      {/* ─────────────────────────────────────────────────────────────
          1. Header Section
          ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-col pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {status === "Accepted" && (
              <span className="text-lg sm:text-lg font-bold text-green-500 tracking-tight">
                Accepted
              </span>
            )}
            {status === "Wrong Answer" && (
              <span className="text-lg sm:text-lg font-bold text-red-500 tracking-tight">
                Wrong Answer
              </span>
            )}
            {status === "Compilation Error" && (
              <span
                className={`text-lg sm:text-lg font-bold tracking-tight ${isCppNotice ? "text-amber-500" : "text-red-500"}`}
              >
                {isCppNotice ? "C++ Notice" : "Compilation Error"}
              </span>
            )}
            {status === "Runtime Error" && (
              <span className="text-lg sm:text-lg font-bold text-red-500 tracking-tight">
                Runtime Error
              </span>
            )}
            {status === "Limit Exceeded" && (
              <span className="text-lg sm:text-lg font-bold text-amber-500 tracking-tight">
                Time Limit Exceeded
              </span>
            )}

            {status !== "Runtime Error" && status !== "Compilation Error" && (
              <span className="text-xs sm:text-xs text-muted">
                Runtime: {result.executionTimeMs} ms
              </span>
            )}
          </div>

          {status === "Wrong Answer" && (
            <button
              type="button"
              onClick={() => setShowDiff((prev) => !prev)}
              className="text-sm sm:text-xs text-accent hover:underline font-medium cursor-pointer"
            >
              {showDiff ? "Hide Diff" : "Diff"}
            </button>
          )}
        </div>

        {/* Subtle Plain-Text Debug Hint on WA / TLE (D-27) */}
        {(status === "Wrong Answer" || status === "Limit Exceeded") && (
          <p className="text-sm text-zinc-500 italic mt-2">
            💡 Tip: Step through the time-travel visualizer above to see exactly
            where your logic broke.
          </p>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. Runtime Error / Compilation Error State (Image 2 style)
          ───────────────────────────────────────────────────────────── */}
      {(status === "Runtime Error" || status === "Compilation Error") &&
        result.error && (
          <div className="space-y-4">
            {/* Themed error/notice container */}
            <div
              className={`rounded-lg border p-4 font-mono text-xs sm:text-sm space-y-2.5 overflow-hidden ${
                isCppNotice
                  ? "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400"
                  : "bg-red-500/10 border-red-500/25 dark:bg-[#281414] dark:border-[#482020] text-red-600 dark:text-[#f87171]"
              }`}
            >
              {/* Header row in error box: line number + Jump to Crash Frame button */}
              <div className="flex items-center justify-between">
                {result.error.line !== undefined ? (
                  <div className="text-xs text-red-600 dark:text-[#f87171]">
                    Line {result.error.line} in solution.ts
                  </div>
                ) : (
                  <div className="text-xs text-red-600 dark:text-[#f87171]">
                    Runtime Error
                  </div>
                )}

                {status === "Runtime Error" && (
                  <button
                    type="button"
                    onClick={jumpToCrashFrame}
                    className="inline-flex items-center gap-1.5 rounded-md bg-red-600 hover:bg-red-500 text-white px-2.5 py-1 text-xs font-semibold shadow-xs transition-colors cursor-pointer active:scale-95 whitespace-nowrap"
                  >
                    Jump to Crash Frame
                  </button>
                )}
              </div>

              {/* Failing code snippet with caret pointer */}
              {failedLineInfo && (
                <div className="py-1 text-xs text-red-600 dark:text-[#f87171] leading-relaxed">
                  <div className="whitespace-pre">
                    {failedLineInfo.lineText}
                  </div>
                  <div className="text-red-600 dark:text-red-400 whitespace-pre">
                    {failedLineInfo.pointerIndent}^
                  </div>
                </div>
              )}

              {/* Error Type and Message */}
              <div
                className={`text-xs sm:text-sm font-semibold whitespace-pre-wrap ${
                  isCppNotice
                    ? "text-amber-600 dark:text-amber-300"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                {displayErrorMessage}
              </div>

              {result.error.hint && (
                <div
                  className={`text-xs pt-1 ${
                    isCppNotice
                      ? "text-amber-600/90 dark:text-amber-400/90"
                      : "text-red-600/90 dark:text-[#f87171]/90"
                  }`}
                >
                  💡 {result.error.hint}
                </div>
              )}

              {/* Stack trace lines */}
              {displayedStack.length > 0 && (
                <div className="pt-1 space-y-0.5 text-[11px] sm:text-xs text-red-600/80 dark:text-[#f87171]/80 overflow-x-auto scrollbar-thin">
                  {displayedStack.map((line, idx) => (
                    <div key={idx} className="whitespace-pre">
                      {line}
                    </div>
                  ))}
                </div>
              )}

              {/* Subtle View more / View less toggle */}
              {hasLongStack && (
                <div className="pt-2 text-center border-t border-red-500/20 dark:border-[#482020]/60">
                  <button
                    type="button"
                    onClick={() => setIsStackExpanded((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs text-red-600/80 dark:text-[#f87171]/80 hover:text-red-700 dark:hover:text-[#f87171] transition-colors cursor-pointer select-none"
                  >
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-150 ${
                        isStackExpanded ? "rotate-180" : ""
                      }`}
                    />
                    <span>{isStackExpanded ? "View less" : "View more"}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Stdout Section in Runtime Error view (D-21) */}
            {result.stdout && result.stdout.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-sm sm:text-xs text-muted font-medium">
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Stdout</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyStdout}
                    className="inline-flex items-center gap-1 text-xs text-muted hover:text-foreground transition-colors cursor-pointer select-none"
                  >
                    {isCopiedStdout ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-green-500" />
                        <span className="text-green-500 font-medium">
                          Copied!
                        </span>
                      </>
                    ) : (
                      <span>Copy Stdout</span>
                    )}
                  </button>
                </div>
                <div className="rounded-lg bg-zinc-900/60 border border-zinc-800 p-3 text-xs font-mono text-zinc-300 overflow-x-auto scrollbar-thin space-y-1">
                  {result.stdout.map((line, idx) => (
                    <div key={idx} className="whitespace-pre-wrap break-all">
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Last Executed Input footer bar */}
            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>Last Executed Input</span>
                <button
                  type="button"
                  onClick={() => setActiveTab("testcase")}
                  className="inline-flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer"
                >
                  <span>Open Testcase</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>

              {/* Input containers */}
              <div className="space-y-2">
                {inputVars.map((v, i) => (
                  <div
                    key={i}
                    className="rounded-lg bg-background border border-border/60 p-3 text-xs sm:text-sm font-mono overflow-x-auto scrollbar-thin"
                  >
                    <div className="text-xs text-muted mb-1 font-mono">
                      {v.name}
                    </div>
                    <div className="text-foreground font-mono whitespace-pre-wrap break-all">
                      {v.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      {/* ─────────────────────────────────────────────────────────────
          3. Accepted & Wrong Answer / Limit Exceeded States (Image 1 & 3 style)
          ───────────────────────────────────────────────────────────── */}
      {status !== "Runtime Error" && status !== "Compilation Error" && (
        <div className="space-y-5">
          {/* Clean Pill-shaped Case Tabs */}
          {cases.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap select-none pb-1">
              {cases.map((tc, idx) => {
                const isSelected = selectedCaseIdx === idx;
                const itemBatch =
                  result.batchValidation?.results?.find(
                    (r) => r.testCaseId === tc.id,
                  ) ?? result.batchValidation?.results?.[idx];
                const isPassed =
                  itemBatch?.passed !== undefined
                    ? itemBatch.passed === true
                    : !result.batchValidation && idx === activeTestCaseIndex
                      ? result.validation?.passed === true
                      : false;

                const label = tc.id?.startsWith("custom-")
                  ? tc.name
                  : `Case ${idx + 1}`;

                return (
                  <button
                    key={tc.id ?? idx}
                    type="button"
                    onClick={() => handleCaseClick(idx)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 sm:px-3.5 sm:py-1.5 text-xs sm:text-xs font-medium transition-all active:scale-95 cursor-pointer ${
                      isSelected
                        ? "bg-panel-border/80 border border-border text-foreground font-semibold shadow-xs"
                        : "text-muted hover:text-foreground hover:bg-panel-hover"
                    }`}
                  >
                    {isPassed === true && (
                      <Check className="w-3.5 h-3.5 text-green-500 stroke-[3]" />
                    )}
                    {isPassed === false && (
                      <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] bg-red-500/80 text-white">
                        <X className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Input Section */}
          <div className="space-y-1.5">
            <div className="text-sm sm:text-xs text-muted font-medium">
              Input
            </div>
            <div className="space-y-2">
              {inputVars.map((v, i) => (
                <div
                  key={i}
                  className="rounded-lg bg-background border border-border/60 p-3.5 sm:p-3 text-xs sm:text-sm font-mono overflow-x-auto scrollbar-thin"
                >
                  <div className="text-xs text-muted mb-1 font-mono">
                    {v.name}
                  </div>
                  <div className="text-foreground font-mono whitespace-pre-wrap break-all">
                    {v.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Output Section */}
          <div className="space-y-1.5">
            <div className="text-sm sm:text-xs text-muted font-medium">
              Output
            </div>
            <div className="rounded-lg bg-background border border-border/60 p-3.5 sm:p-3 text-xs sm:text-sm font-mono overflow-x-auto scrollbar-thin">
              {showDiff && isOutputMismatch ? (
                renderDiffText(
                  actualOutputString,
                  expectedOutputString,
                  "output",
                )
              ) : (
                <span
                  className={
                    isOutputMismatch
                      ? "text-red-500 dark:text-red-400 font-semibold"
                      : "text-foreground"
                  }
                >
                  {actualOutputString}
                </span>
              )}
            </div>
          </div>

          {/* Stdout Section (D-21) */}
          {result.stdout && result.stdout.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-sm sm:text-xs text-muted font-medium">
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Stdout</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyStdout}
                  className="inline-flex items-center gap-1 text-xs text-muted hover:text-foreground transition-colors cursor-pointer select-none"
                >
                  {isCopiedStdout ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-green-500" />
                      <span className="text-green-500 font-medium">
                        Copied!
                      </span>
                    </>
                  ) : (
                    <span>Copy Stdout</span>
                  )}
                </button>
              </div>
              <div className="rounded-lg bg-zinc-900/60 border border-zinc-800 p-3 text-xs font-mono text-zinc-300 overflow-x-auto scrollbar-thin space-y-1">
                {result.stdout.map((line, idx) => (
                  <div key={idx} className="whitespace-pre-wrap break-all">
                    {line}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Expected Section */}
          <div className="space-y-1.5">
            <div className="text-sm sm:text-xs text-muted font-medium">
              Expected
            </div>
            <div className="rounded-lg bg-background border border-border/60 p-3.5 sm:p-3 text-xs sm:text-sm font-mono text-foreground overflow-x-auto scrollbar-thin">
              {showDiff && isOutputMismatch
                ? renderDiffText(
                    actualOutputString,
                    expectedOutputString,
                    "expected",
                  )
                : expectedOutputString}
            </div>
          </div>

          {/* Contribute a testcase footer */}
          <div className="pt-2 pb-1">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-foreground transition-colors cursor-pointer select-none"
            >
              <Heart className="w-3.5 h-3.5 text-muted" />
              <span>Contribute a testcase</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
