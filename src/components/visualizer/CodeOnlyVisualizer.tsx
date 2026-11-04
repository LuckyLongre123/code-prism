'use client';

import React from 'react';
import { ProblemDef } from '@/types';
import { useExecutionStore } from '@/lib/store/execution-store';
import { StandardExecutionPanel } from './StandardExecutionPanel';
import { EmptyState } from '../workspace/EmptyState';
import { Terminal } from 'lucide-react';

export interface CodeOnlyVisualizerProps {
  problem: ProblemDef;
}

export function CodeOnlyVisualizer({ problem }: CodeOnlyVisualizerProps) {
  const isDebugMode = useExecutionStore((state) => state.isDebugMode);
  const frames = useExecutionStore((state) => state.frames);
  const currentStep = useExecutionStore((state) => state.currentStep);

  const currentFrame = frames && frames.length > 0 ? frames[currentStep] : null;

  return (
    <StandardExecutionPanel problem={problem} visualizerTabTitle="Visualizer">
      {() => (
        <div className="relative flex-1 min-h-0 h-full w-full overflow-hidden flex flex-col">
          <div
            aria-hidden={!isDebugMode}
            className={
              !isDebugMode
                ? 'invisible pointer-events-none opacity-0 transition-opacity duration-150 absolute inset-0'
                : 'flex flex-1 min-h-0 h-full w-full flex-col p-6 overflow-auto font-mono text-xs'
            }
          >
            <div className="flex items-center justify-between pb-3 border-b border-border/60 mb-4">
              <span className="text-muted flex items-center gap-2">
                <Terminal className="h-4 w-4 text-easy" />
                Code Execution Sandbox (Standard Output & Variables)
              </span>
              {frames.length > 0 && (
                <span className="text-easy font-bold">
                  Step {currentStep} / {Math.max(0, frames.length - 1)}
                </span>
              )}
            </div>

            {currentFrame?.message && (
              <div className="mb-4 rounded-lg border border-easy/40 bg-easy/10 p-3 text-easy font-semibold">
                {currentFrame.message}
              </div>
            )}

            {/* Variables inspection in terminal */}
            {currentFrame?.variables && Object.keys(currentFrame.variables).length > 0 ? (
              <div className="space-y-2">
                <span className="text-muted text-[11px] uppercase tracking-wider font-semibold">
                  Live Scope Variables at line {currentFrame.line}:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.entries(currentFrame.variables).map(([k, v]) => (
                    <div
                      key={k}
                      className="flex items-center justify-between rounded border border-border/60 bg-background/80 px-3 py-2"
                    >
                      <span className="text-foreground font-semibold">{k}:</span>
                      <span className="text-amber-400 font-mono">
                        {typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex h-40 items-center justify-center text-muted">
                Run or Debug this problem to inspect live execution output and step variables.
              </div>
            )}
          </div>
          {!isDebugMode && <EmptyState />}
        </div>
      )}
    </StandardExecutionPanel>
  );
}
