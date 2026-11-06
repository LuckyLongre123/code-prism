'use client';

import React, { useMemo, useRef, useEffect } from 'react';
import { ProblemDef, TestCase } from '@/types';
import { useExecutionStore } from '@/lib/store/execution-store';
import { useThemeStore } from '@/lib/store/theme-store';
import { StandardExecutionPanel } from './StandardExecutionPanel';
import { EmptyState } from '../workspace/EmptyState';
import {
  ArrowRight,
  Repeat,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Zap,
} from 'lucide-react';

export interface ImplicitGraphVisualizerProps {
  problem: ProblemDef;
  activeTestCase?: TestCase;
  allTestCases?: TestCase[];
}

interface SequenceItem {
  id: string;
  value: number;
  index: number;
  isHappy: boolean;
  isCycle: boolean;
}

export function ImplicitGraphVisualizer({ problem }: ImplicitGraphVisualizerProps) {
  const isDebugMode = useExecutionStore((state) => state.isDebugMode);
  const frames = useExecutionStore((state) => state.frames);
  const currentStep = useExecutionStore((state) => state.currentStep);
  const executionResult = useExecutionStore((state) => state.executionResult);
  const jumpToCrashFrame = useExecutionStore((state) => state.jumpToCrashFrame);
  const theme = useThemeStore((state) => state.theme);
  const isDark = theme === 'dark';

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Current frame variable snapshot
  const currentFrame = frames && frames.length > 0 && currentStep < frames.length ? frames[currentStep] : null;
  const currentVars = (currentFrame?.variables as Record<string, any>) || {};

  // Extract raw primitive variables
  const currentSlow = typeof currentVars.slow === 'number' ? currentVars.slow : undefined;
  const currentFast = typeof currentVars.fast === 'number' ? currentVars.fast : undefined;
  const inputN = typeof currentVars.n === 'number' ? currentVars.n : undefined;

  // Build the chronological sequence of discovered values up to currentStep
  const { sequenceItems, cycleRepeats, isConverged } = useMemo(() => {
    if (!frames || frames.length === 0) {
      return { sequenceItems: [], cycleRepeats: new Set<number>(), isConverged: false };
    }

    const seenMap = new Map<number, number>(); // value -> first seen index
    const items: SequenceItem[] = [];
    const cycleSet = new Set<number>();
    let converged = false;

    // We scan frames up to currentStep to discover values
    const maxScanStep = Math.min(currentStep, frames.length - 1);

    for (let i = 0; i <= maxScanStep; i++) {
      const f = frames[i];
      if (!f || !f.variables) continue;

      const vars = f.variables as Record<string, any>;
      const candidates: number[] = [];

      if (typeof vars.n === 'number') candidates.push(vars.n);
      if (typeof vars.slow === 'number') candidates.push(vars.slow);
      if (typeof vars.fast === 'number') candidates.push(vars.fast);

      for (const val of candidates) {
        if (!seenMap.has(val)) {
          const idx = items.length;
          seenMap.set(val, idx);
          const isHappy = val === 1;
          if (isHappy) converged = true;
          items.push({
            id: `seq-${val}-${idx}`,
            value: val,
            index: idx,
            isHappy,
            isCycle: false,
          });
        }
      }
    }

    // Check if fast or slow repeats an existing value (cycle detection)
    if (currentSlow !== undefined && currentFast !== undefined && currentSlow === currentFast && currentSlow !== 1) {
      cycleSet.add(currentSlow);
    }

    return {
      sequenceItems: items,
      cycleRepeats: cycleSet,
      isConverged: converged,
    };
  }, [frames, currentStep, currentSlow, currentFast]);

  // Auto-scroll to keep the active pointer cards in view
  useEffect(() => {
    if (!scrollContainerRef.current) return;
    const activeEl = scrollContainerRef.current.querySelector('[data-active="true"]');
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [currentStep, currentSlow, currentFast]);

  return (
    <StandardExecutionPanel problem={problem} visualizerTabTitle="Sequence Visualizer">
      {() => (
        <div className="relative flex-1 min-h-0 h-full w-full overflow-hidden flex flex-col bg-background">
          {isDebugMode ? (
            <div className="relative flex-1 min-h-0 h-full w-full flex flex-col p-4 sm:p-6 select-none overflow-y-auto">
              {/* Top Banner: Error or Execution Status */}
              {executionResult?.error && (
                <div className="mb-4 flex items-center justify-between rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-500 shadow-xs">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
                    <span>Error at step {currentStep}: {executionResult.error.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={jumpToCrashFrame}
                    className="rounded bg-red-600 px-2.5 py-1 text-xs font-semibold text-white shadow-xs hover:bg-red-500 cursor-pointer"
                  >
                    Jump to Crash
                  </button>
                </div>
              )}

              {/* Status Header Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                <div className="rounded-xl border border-border bg-panel p-3 shadow-xs">
                  <div className="text-[11px] font-medium text-muted uppercase tracking-wider">Starting Number</div>
                  <div className="text-xl font-bold font-mono text-foreground mt-0.5">
                    {inputN ?? '-'}
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-panel p-3 shadow-xs">
                  <div className="flex items-center justify-between text-[11px] font-medium text-emerald-400 uppercase tracking-wider">
                    <span>Slow Pointer</span>
                    <span className="text-[10px] rounded bg-emerald-500/15 px-1.5 py-0.2">1x Speed</span>
                  </div>
                  <div className="text-xl font-bold font-mono text-emerald-400 mt-0.5">
                    {currentSlow !== undefined ? currentSlow : '-'}
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-panel p-3 shadow-xs">
                  <div className="flex items-center justify-between text-[11px] font-medium text-purple-400 uppercase tracking-wider">
                    <span>Fast Pointer</span>
                    <span className="text-[10px] rounded bg-purple-500/15 px-1.5 py-0.2">2x Speed</span>
                  </div>
                  <div className="text-xl font-bold font-mono text-purple-400 mt-0.5">
                    {currentFast !== undefined ? currentFast : '-'}
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-panel p-3 shadow-xs">
                  <div className="text-[11px] font-medium text-muted uppercase tracking-wider">Status</div>
                  <div className="flex items-center gap-1.5 mt-0.5 text-xs font-semibold">
                    {currentFast === 1 ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Happy (Converged)</span>
                      </span>
                    ) : currentSlow !== undefined && currentSlow === currentFast && currentStep > 1 ? (
                      <span className="inline-flex items-center gap-1 text-amber-400">
                        <Repeat className="h-4 w-4" />
                        <span>Cycle Encountered</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-sky-400">
                        <Zap className="h-4 w-4" />
                        <span>Traversing...</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Main Sequence Visualization Track */}
              <div className="flex-1 min-h-[220px] flex flex-col justify-center rounded-2xl border border-border/80 bg-panel/50 p-6 relative overflow-hidden">
                <div className="absolute top-3 left-4 flex items-center gap-2 text-xs font-semibold text-muted">
                  <Sparkles className="h-3.5 w-3.5 text-accent" />
                  <span>Implicit Value Transition Sequence</span>
                </div>

                {sequenceItems.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center text-muted">
                    <p className="text-xs">Step through the code to trace number transitions.</p>
                  </div>
                ) : (
                  <div
                    ref={scrollContainerRef}
                    className="flex items-center gap-3 overflow-x-auto py-10 px-2 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent"
                  >
                    {sequenceItems.map((item, idx) => {
                      const isSlowHere = currentSlow === item.value;
                      const isFastHere = currentFast === item.value;
                      const isBothHere = isSlowHere && isFastHere;
                      const hasCycle = cycleRepeats.has(item.value);

                      return (
                        <React.Fragment key={item.id}>
                          {/* Sequence Card Bubble */}
                          <div
                            data-active={isSlowHere || isFastHere}
                            className={`relative flex flex-col items-center justify-center shrink-0 w-24 h-24 rounded-2xl border transition-all duration-200 select-none ${
                              item.isHappy
                                ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.25)]'
                                : hasCycle
                                ? 'border-amber-500 bg-amber-500/10 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.25)]'
                                : isBothHere
                                ? 'border-accent bg-accent/15 text-foreground shadow-[0_0_20px_rgba(59,130,246,0.3)] scale-105'
                                : isSlowHere
                                ? 'border-emerald-500/80 bg-emerald-500/10 text-foreground scale-105 shadow-md'
                                : isFastHere
                                ? 'border-purple-500/80 bg-purple-500/10 text-foreground scale-105 shadow-md'
                                : 'border-border bg-panel text-foreground/80'
                            }`}
                          >
                            {/* Floating Top Pointer Badges */}
                            <div className="absolute -top-7 flex items-center gap-1">
                              {isBothHere ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-md animate-bounce">
                                  <span>slow & fast</span>
                                </span>
                              ) : (
                                <>
                                  {isSlowHere && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-md">
                                      <span>slow</span>
                                    </span>
                                  )}
                                  {isFastHere && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-purple-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-md">
                                      <span>fast</span>
                                    </span>
                                  )}
                                </>
                              )}
                            </div>

                            {/* Value Number */}
                            <span className="text-2xl font-black font-mono tracking-tight">
                              {item.value}
                            </span>

                            {/* Sub-label */}
                            <span className="text-[10px] font-medium text-muted mt-1">
                              {item.isHappy ? '★ Target (1)' : `Step #${item.index}`}
                            </span>

                            {/* Bottom Cycle Indicator */}
                            {hasCycle && (
                              <div className="absolute -bottom-6 flex items-center gap-1 text-[10px] text-amber-400 font-semibold">
                                <Repeat className="h-3 w-3" />
                                <span>Cycle Loop</span>
                              </div>
                            )}
                          </div>

                          {/* Arrow Between Sequence Items */}
                          {idx < sequenceItems.length - 1 && (
                            <div className="flex flex-col items-center justify-center shrink-0 text-muted/60 px-1">
                              <span className="text-[10px] font-mono text-muted/70 mb-0.5">getNext()</span>
                              <ArrowRight className="h-5 w-5 text-muted/80" />
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <EmptyState />
          )}
        </div>
      )}
    </StandardExecutionPanel>
  );
}

