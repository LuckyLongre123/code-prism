'use client';

import React, { useState } from 'react';
import { ProblemDef, TestCase, ListNode } from '@/types';
import { ExecutionPayload } from '@/lib/store/execution-store';
import {
  AlertCircle,
  ChevronRight,
  Clock,
  Layers,
  CheckCircle2,
  Terminal,
  Check,
  X,
} from 'lucide-react';

export interface ExecutionResultCardProps {
  result: ExecutionPayload;
  problemDef: ProblemDef;
  activeTestCaseIndex?: number;
  testCases?: TestCase[];
  onSelectTestCase?: (index: number) => void;
}

type StatusType = 'Accepted' | 'Wrong Answer' | 'Runtime Error' | 'Limit Exceeded';

function getExecutionStatus(result: ExecutionPayload): {
  status: StatusType;
  badgeClass: string;
} {
  if (result.error) {
    const errorType = result.error.type || '';
    const errorMsg = result.error.message || '';
    if (
      errorType.includes('LimitExceeded') ||
      errorType.includes('Timeout') ||
      errorMsg.includes('LimitExceeded') ||
      errorMsg.includes('timed out') ||
      errorMsg.includes('1000 steps')
    ) {
      return {
        status: 'Limit Exceeded',
        badgeClass: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
      };
    }
    return {
      status: 'Runtime Error',
      badgeClass: 'bg-rose-500/10 text-rose-400 border border-rose-500/20',
    };
  }

  const activePassed = result.validation?.passed ?? false;
  if (activePassed) {
    return {
      status: 'Accepted',
      badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    };
  }

  return {
    status: 'Wrong Answer',
    badgeClass: 'bg-rose-500/10 text-rose-400 border border-rose-500/20',
  };
}

function formatValue(val: unknown): string {
  if (val === null) return 'null';
  if (val === undefined) return 'undefined';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'string') return `"${val}"`;

  // Linked list node detection
  if (typeof val === 'object' && val !== null && ('val' in val || 'next' in val)) {
    const values: number[] = [];
    const seen = new Set<unknown>();
    let curr: any = val;
    let cycleDetected = false;

    while (curr && typeof curr === 'object') {
      if (seen.has(curr)) {
        cycleDetected = true;
        break;
      }
      seen.add(curr);
      values.push(curr.val);
      curr = curr.next;
    }

    const base = `[${values.join(', ')}]`;
    return cycleDetected ? `${base} (cycle detected)` : base;
  }

  if (Array.isArray(val)) {
    return `[${val.map((item) => formatValue(item)).join(', ')}]`;
  }

  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

function formatInput(input: unknown): string {
  if (input === null || input === undefined) return 'head = []';
  if (Array.isArray(input)) return `head = [${input.join(', ')}]`;
  if (typeof input !== 'object') return `input = ${String(input)}`;

  const obj = input as Record<string, unknown>;
  const parts: string[] = [];

  if ('list' in obj) {
    const listVal = Array.isArray(obj.list) ? `[${obj.list.join(', ')}]` : String(obj.list ?? '[]');
    parts.push(`head = ${listVal}`);
  }
  if ('pos' in obj && obj.pos !== undefined) {
    parts.push(`pos = ${obj.pos}`);
  }

  for (const [key, val] of Object.entries(obj)) {
    if (key === 'list' || key === 'pos') continue;
    parts.push(`${key} = ${formatValue(val)}`);
  }

  return parts.length > 0 ? parts.join(', ') : JSON.stringify(obj);
}

export function ExecutionResultCard({
  result,
  problemDef,
  activeTestCaseIndex = 0,
  testCases,
  onSelectTestCase,
}: ExecutionResultCardProps) {
  const [selectedCaseIdx, setSelectedCaseIdx] = useState<number>(activeTestCaseIndex);
  const [showStack, setShowStack] = useState<boolean>(false);

  const cases = testCases ?? problemDef.testCases ?? [];
  const currentCase = cases[selectedCaseIdx] ?? cases[0];
  const { status, badgeClass } = getExecutionStatus(result);

  const handleCaseClick = (idx: number) => {
    setSelectedCaseIdx(idx);
    if (onSelectTestCase) {
      onSelectTestCase(idx);
    }
  };

  const isExecutedCase = selectedCaseIdx === activeTestCaseIndex;
  const batchResult = result.batchValidation?.results?.[selectedCaseIdx];

  return (
    <div className="flex h-full flex-col overflow-y-auto p-3 sm:p-5 space-y-4 font-mono text-xs sm:text-sm text-foreground bg-panel">
      {/* Status Header & Performance Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-border/70">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold tracking-wide ${badgeClass}`}
          >
            {status}
          </span>
        </div>

        {/* Performance Metrics Pills */}
        <div className="flex items-center gap-2 flex-wrap text-xs text-muted font-sans">
          <div className="inline-flex items-center gap-1 rounded-md bg-black/20 dark:bg-white/5 border border-border/50 px-2 py-0.5">
            <Clock className="h-3 w-3 text-muted" />
            <span>
              Runtime: <strong className="text-foreground font-mono">{result.executionTimeMs} ms</strong>
            </span>
          </div>
          <div className="inline-flex items-center gap-1 rounded-md bg-black/20 dark:bg-white/5 border border-border/50 px-2 py-0.5">
            <Layers className="h-3 w-3 text-muted" />
            <span>
              Steps: <strong className="text-foreground font-mono">{result.frames.length} frames</strong>
            </span>
          </div>
          <div className="inline-flex items-center gap-1 rounded-md bg-black/20 dark:bg-white/5 border border-border/50 px-2 py-0.5">
            <CheckCircle2 className="h-3 w-3 text-muted" />
            <span>
              Cases:{' '}
              <strong className="text-foreground font-mono">
                {result.batchValidation?.passedCount ?? (result.validation?.passed ? 1 : 0)} /{' '}
                {result.batchValidation?.totalCount ?? cases.length} passed
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Case Selector Pills */}
      {cases.length > 0 && (
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap font-sans select-none">
          {cases.map((tc, idx) => {
            const isSelected = selectedCaseIdx === idx;
            const itemBatchResult = result.batchValidation?.results?.[idx];
            const isPassed = itemBatchResult?.passed;

            return (
              <button
                key={tc.id ?? idx}
                type="button"
                onClick={() => handleCaseClick(idx)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 sm:px-3 sm:py-1 text-xs font-medium transition-all active:scale-95 cursor-pointer border ${
                  isSelected
                    ? 'bg-[#323232] text-foreground border-border shadow-xs'
                    : 'text-muted border-transparent hover:text-foreground hover:bg-panel-hover'
                }`}
              >
                <span>{tc.name ?? `Case ${idx + 1}`}</span>
                {itemBatchResult !== undefined && (
                  <span
                    className={`inline-flex h-2 w-2 rounded-full ${
                      isPassed ? 'bg-emerald-400' : 'bg-rose-500'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Error Callout (D-07, D-08) */}
      {result.error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 sm:p-4 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-semibold text-rose-300 font-mono">
                  {result.error.type}
                </span>
                {result.error.line !== undefined && (
                  <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-mono text-rose-300 border border-rose-500/30">
                    Line {result.error.line}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-rose-200/90 whitespace-pre-wrap font-mono">
                {result.error.message}
              </p>
              {result.error.hint && (
                <p className="mt-2 text-[11px] sm:text-xs text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded p-2 font-sans">
                  💡 <span className="font-semibold">Tip:</span> {result.error.hint}
                </p>
              )}
            </div>
          </div>

          {/* Collapsible Raw Stack Trace Drawer */}
          <div className="pt-2 border-t border-rose-500/20">
            <button
              type="button"
              onClick={() => setShowStack((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-[11px] text-rose-300/80 hover:text-rose-200 transition-colors cursor-pointer select-none"
            >
              <ChevronRight
                className={`h-3 w-3 transition-transform duration-150 ${showStack ? 'rotate-90' : ''}`}
              />
              <span>Raw Stack Trace</span>
            </button>
            {showStack && (
              <pre className="mt-2 max-h-48 overflow-auto rounded bg-black/50 p-2.5 text-[11px] font-mono text-muted/90 border border-border/40 whitespace-pre-wrap select-text">
                {result.error.stack || result.error.message}
              </pre>
            )}
          </div>
        </div>
      )}

      {/* Comparison Section (Input / Output / Expected) */}
      {currentCase && (
        <div className="space-y-3 max-w-2xl">
          {/* Input */}
          <div className="space-y-1">
            <div className="text-[11px] font-mono text-muted uppercase tracking-wider">
              Input
            </div>
            <div className="rounded-lg bg-black/25 dark:bg-[#1A1A1A] border border-border/60 p-2.5 font-mono text-xs sm:text-sm text-foreground select-text whitespace-pre-wrap break-all">
              {formatInput(currentCase.input)}
            </div>
          </div>

          {/* Output */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono text-muted uppercase tracking-wider">
              <span>Output</span>
              {batchResult !== undefined && (
                <span
                  className={`inline-flex items-center gap-1 text-[10px] lowercase font-sans font-medium ${
                    batchResult.passed ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {batchResult.passed ? (
                    <>
                      <Check className="h-3 w-3" /> passed
                    </>
                  ) : (
                    <>
                      <X className="h-3 w-3" /> failed
                    </>
                  )}
                </span>
              )}
            </div>
            <div
              className={`rounded-lg bg-black/25 dark:bg-[#1A1A1A] border p-2.5 font-mono text-xs sm:text-sm select-text whitespace-pre-wrap break-all ${
                result.error
                  ? 'border-rose-500/40 text-rose-300'
                  : batchResult?.passed === false
                    ? 'border-rose-500/40 text-rose-300'
                    : 'border-border/60 text-foreground'
              }`}
            >
              {isExecutedCase
                ? result.error
                  ? result.error.message
                  : formatValue(result.output)
                : batchResult?.passed
                  ? formatValue(currentCase.expected)
                  : batchResult?.message ?? 'Test failed'}
            </div>
          </div>

          {/* Expected */}
          <div className="space-y-1">
            <div className="text-[11px] font-mono text-muted uppercase tracking-wider">
              Expected
            </div>
            <div className="rounded-lg bg-black/25 dark:bg-[#1A1A1A] border border-border/60 p-2.5 font-mono text-xs sm:text-sm text-foreground select-text whitespace-pre-wrap break-all">
              {formatValue(currentCase.expected)}
            </div>
          </div>
        </div>
      )}

      {/* DevTools Console Notice */}
      <div className="text-[11px] text-muted flex items-center gap-1.5 select-none pt-2 border-t border-border/40">
        <Terminal className="h-3.5 w-3.5 text-muted/70 shrink-0" />
        <span>Detailed Frame[] trajectory logged to browser DevTools console (F12).</span>
      </div>
    </div>
  );
}
