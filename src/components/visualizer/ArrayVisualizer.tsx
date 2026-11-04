'use client';

import React from 'react';
import { ProblemDef } from '@/types';
import { useExecutionStore } from '@/lib/store/execution-store';
import { StandardExecutionPanel } from './StandardExecutionPanel';
import { EmptyState } from '../workspace/EmptyState';
import {
  Code2,
  Layers,
  Maximize,
  Minimize,
} from 'lucide-react';

export interface ArrayVisualizerProps {
  problem: ProblemDef;
}

export function ArrayVisualizer({ problem }: ArrayVisualizerProps) {
  const isDebugMode = useExecutionStore((state) => state.isDebugMode);
  const frames = useExecutionStore((state) => state.frames);
  const currentStep = useExecutionStore((state) => state.currentStep);
  const isFullscreen = useExecutionStore((state) => state.visualizerFullscreen);
  const setVisualizerFullscreen = useExecutionStore((state) => state.setVisualizerFullscreen);
  const isFloatingCodeOpen = useExecutionStore((state) => state.isFloatingCodeOpen);
  const toggleFloatingCode = useExecutionStore((state) => state.toggleFloatingCode);
  const isCallStackOpen = useExecutionStore((state) => state.isCallStackOpen);
  const toggleCallStack = useExecutionStore((state) => state.toggleCallStack);

  const currentFrame = frames && frames.length > 0 ? frames[currentStep] : null;

  return (
    <StandardExecutionPanel problem={problem} visualizerTabTitle="Visualizer">
      {({ activeTestCase }) => {
        // Extract array data to render from current frame variables or testcase input
        const arrayData = (() => {
          if (currentFrame?.variables) {
            for (const [key, val] of Object.entries(currentFrame.variables)) {
              if (Array.isArray(val) && val.length > 0) {
                return { name: key, values: val };
              }
            }
          }

          // Fallback to activeTestCase input
          const input = activeTestCase?.input;
          if (Array.isArray(input)) {
            return { name: 'nums', values: input };
          }
          if (input && typeof input === 'object') {
            for (const [key, val] of Object.entries(input)) {
              if (Array.isArray(val)) {
                return { name: key, values: val };
              }
            }
          }

          return { name: 'nums', values: [1, 2, 3, 4, 5] };
        })();

        // Extract pointer variables that point to array indices (e.g. left: 0, right: 3, mid: 1)
        const pointersOnIndices = new Map<number, string[]>();
        const overflowOobPointers: { name: string; val: number }[] = [];
        const negativeOobPointers: { name: string; val: number }[] = [];
        let windowRange: [number, number] | null = null;

        if (currentFrame?.variables) {
          for (const [varName, varVal] of Object.entries(currentFrame.variables)) {
            if (typeof varVal === 'number' && Number.isInteger(varVal)) {
              if (varVal >= 0 && varVal < arrayData.values.length) {
                const list = pointersOnIndices.get(varVal) || [];
                list.push(varName);
                pointersOnIndices.set(varVal, list);
              } else if (varVal >= arrayData.values.length) {
                overflowOobPointers.push({ name: varName, val: varVal });
              } else if (varVal < 0) {
                negativeOobPointers.push({ name: varName, val: varVal });
              }
            }
          }

          const left = currentFrame.variables.left ?? currentFrame.variables.windowStart ?? currentFrame.variables.l;
          const right = currentFrame.variables.right ?? currentFrame.variables.windowEnd ?? currentFrame.variables.r;
          if (typeof left === 'number' && typeof right === 'number' && left <= right) {
            windowRange = [left, right];
          }
        }

        const getBadgeColor = (name: string) => {
          const lower = name.toLowerCase();
          if (lower.includes('left') || lower === 'l' || lower === 'i')
            return 'bg-amber-400 text-black border border-amber-500';
          if (lower.includes('right') || lower === 'r' || lower === 'j')
            return 'bg-emerald-400 text-black border border-emerald-500';
          if (lower.includes('mid') || lower === 'm' || lower === 'k')
            return 'bg-purple-400 text-black border border-purple-500';
          return 'bg-sky-400 text-black border border-sky-500';
        };

        return (
          <div
            className={`${
              isFullscreen
                ? 'fixed top-12 left-0 right-0 bottom-0 z-[100] bg-background shadow-2xl flex flex-col'
                : 'relative flex-1 min-h-0 h-full w-full flex flex-col'
            } overflow-hidden`}
          >
            {/* Corner Controls */}
            <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-3">
              <button
                type="button"
                onClick={toggleFloatingCode}
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium shadow-xs backdrop-blur transition-all active:scale-95 cursor-pointer ${
                  isFloatingCodeOpen
                    ? 'bg-easy/20 border-easy/50 text-easy font-semibold shadow-xs'
                    : 'border-border/80 bg-panel/90 text-muted hover:bg-panel hover:text-foreground'
                }`}
                title={isFloatingCodeOpen ? 'Hide Execution Code Panel (C)' : 'Show Execution Code Panel (C)'}
                aria-label={isFloatingCodeOpen ? 'Hide Execution Code Panel' : 'Show Execution Code Panel'}
              >
                <Code2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Code</span>
              </button>

              <button
                type="button"
                onClick={toggleCallStack}
                className={`hidden md:flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium shadow-xs backdrop-blur transition-all active:scale-95 cursor-pointer ${
                  isCallStackOpen
                    ? 'bg-easy/20 border-easy/50 text-easy font-semibold shadow-xs'
                    : 'border-border/80 bg-panel/90 text-muted hover:bg-panel hover:text-foreground'
                }`}
                title={isCallStackOpen ? 'Hide Call Stack (S)' : 'Show Call Stack (S)'}
                aria-label={isCallStackOpen ? 'Hide Call Stack' : 'Show Call Stack'}
              >
                <Layers className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Stack</span>
              </button>

              <button
                type="button"
                onClick={() => setVisualizerFullscreen(!isFullscreen)}
                className={`hidden lg:flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium shadow-xs backdrop-blur transition-all active:scale-95 cursor-pointer ${
                  isFullscreen
                    ? 'bg-easy/20 border-easy/50 text-easy font-semibold shadow-xs'
                    : 'border-border/80 bg-panel/90 text-muted hover:bg-panel hover:text-foreground'
                }`}
                title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Full Screen'}
                aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
              >
                {isFullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Full Screen'}</span>
              </button>
            </div>

            <div
              aria-hidden={!isDebugMode}
              className={
                !isDebugMode
                  ? 'invisible pointer-events-none opacity-0 transition-opacity duration-150 absolute inset-0'
                  : 'flex h-full w-full flex-col items-center justify-center p-6 overflow-auto'
              }
            >
              {/* Narrative Step Banner */}
              {currentFrame?.message && (
                <div className="mb-8 rounded-full border border-easy/40 bg-easy/10 px-4 py-1.5 text-xs font-mono text-easy font-semibold shadow-xs animate-in fade-in">
                  {currentFrame.message}
                </div>
              )}

              {/* 1D Array Cells Grid */}
              <div className="flex flex-col items-center gap-3">
                <span className="text-xs font-mono text-muted uppercase tracking-wider font-semibold">
                  Array: {arrayData.name} (length: {arrayData.values.length})
                </span>

                <div className="flex items-end gap-1.5 sm:gap-2 p-4 rounded-xl border border-border/80 bg-background/60 shadow-inner overflow-x-auto max-w-full">
                  {/* Out of Bounds Left Ghost Cell */}
                  {negativeOobPointers.length > 0 && (
                    <div className="flex flex-col items-center gap-1.5 min-w-[48px] sm:min-w-[56px] opacity-90 animate-pulse">
                      <div className="h-6 flex items-center justify-center">
                        <div className="flex items-center gap-1">
                          {negativeOobPointers.map((p) => (
                            <span
                              key={p.name}
                              className="rounded px-1.5 py-0.5 text-[10px] font-mono font-bold bg-red-500 text-white shadow-xs"
                            >
                              {p.name}={p.val}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex h-12 sm:h-14 w-12 sm:w-14 items-center justify-center rounded-lg border-2 border-dashed border-red-500/80 bg-red-950/30 text-red-400 text-xs font-mono font-bold">
                        OOB
                      </div>
                      <span className="text-[10px] font-mono text-red-400 font-medium">[-1]</span>
                    </div>
                  )}

                  {/* Regular Array Cells */}
                  {arrayData.values.map((val: any, idx: number) => {
                    const pointers = pointersOnIndices.get(idx) || [];
                    const isPointed = pointers.length > 0;
                    const inWindow =
                      windowRange !== null &&
                      idx >= windowRange[0] &&
                      idx <= windowRange[1];

                    return (
                      <div key={idx} className="flex flex-col items-center gap-1.5 min-w-[48px] sm:min-w-[56px]">
                        {/* Pointers Stack */}
                        <div className="h-6 flex items-center justify-center">
                          {isPointed && (
                            <div className="flex items-center gap-1">
                              {pointers.map((p) => (
                                <span
                                  key={p}
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-mono font-bold shadow-xs animate-bounce ${getBadgeColor(
                                    p
                                  )}`}
                                >
                                  {p}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Cell Box */}
                        <div
                          className={`flex h-12 sm:h-14 w-12 sm:w-14 items-center justify-center rounded-lg border text-sm sm:text-base font-mono font-bold transition-all ${
                            isPointed
                              ? 'border-amber-400 bg-amber-400/20 text-amber-300 ring-2 ring-amber-400/40 shadow-md scale-105'
                              : inWindow
                              ? 'border-sky-400/90 bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/50'
                              : 'border-border/80 bg-panel text-foreground hover:border-easy'
                          }`}
                        >
                          {val !== null && val !== undefined ? String(val) : 'null'}
                        </div>

                        {/* Index Number */}
                        <span className="text-[10px] font-mono text-muted/70 font-medium">
                          [{idx}]
                        </span>
                      </div>
                    );
                  })}

                  {/* Out of Bounds Right Ghost Cell */}
                  {overflowOobPointers.length > 0 && (
                    <div className="flex flex-col items-center gap-1.5 min-w-[48px] sm:min-w-[56px] opacity-90 animate-pulse">
                      <div className="h-6 flex items-center justify-center">
                        <div className="flex items-center gap-1">
                          {overflowOobPointers.map((p) => (
                            <span
                              key={p.name}
                              className="rounded px-1.5 py-0.5 text-[10px] font-mono font-bold bg-red-500 text-white shadow-xs"
                            >
                              {p.name}={p.val}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex h-12 sm:h-14 w-12 sm:w-14 items-center justify-center rounded-lg border-2 border-dashed border-red-500/80 bg-red-950/30 text-red-400 text-xs font-mono font-bold">
                        OOB
                      </div>
                      <span className="text-[10px] font-mono text-red-400 font-medium">
                        [{arrayData.values.length}]
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Step info footer */}
              {frames.length > 0 && (
                <div className="absolute bottom-4 left-6 text-xs font-mono text-muted">
                  Step {currentStep} / {Math.max(0, frames.length - 1)}
                </div>
              )}
            </div>
            {!isDebugMode && <EmptyState />}
          </div>
        );
      }}
    </StandardExecutionPanel>
  );
}
