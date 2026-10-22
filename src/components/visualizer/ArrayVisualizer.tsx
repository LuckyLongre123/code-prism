'use client';

import React, { useMemo } from 'react';
import { ProblemDef } from '@/types';
import { useExecutionStore } from '@/lib/store/execution-store';
import { useWorkspacePanels } from '@/components/workspace/WorkspacePanelContext';
import { useKeyboardShortcuts } from '@/components/player/useKeyboardShortcuts';
import { FloatingCodePanel } from './FloatingCodePanel';
import { TimeTravelPlayer } from '@/components/player/TimeTravelPlayer';
import { ExecutionResultCard } from './ExecutionResultCard';
import {
  Code,
  Sliders,
  Play,
  Maximize2,
  Minimize2,
  ChevronDown,
  ChevronUp,
  Plus,
  HelpCircle,
  Eye,
} from 'lucide-react';

export interface ArrayVisualizerProps {
  problem: ProblemDef;
}

export function ArrayVisualizer({ problem }: ArrayVisualizerProps) {
  useKeyboardShortcuts();

  const activeTab = useExecutionStore((state) => state.activeTab);
  const setActiveTab = useExecutionStore((state) => state.setActiveTab);
  const activeCaseIndex = useExecutionStore((state) => state.activeTestCaseIndex);
  const setActiveCaseIndex = useExecutionStore((state) => state.setActiveTestCaseIndex);
  const executionResult = useExecutionStore((state) => state.executionResult);
  const isDebugMode = useExecutionStore((state) => state.isDebugMode);
  const isTrackerOpen = useExecutionStore((state) => state.isTrackerOpen);
  const isPlayerOpen = useExecutionStore((state) => state.isPlayerOpen);
  const setIsTrackerOpen = useExecutionStore((state) => state.setIsTrackerOpen);
  const frames = useExecutionStore((state) => state.frames);
  const currentStep = useExecutionStore((state) => state.currentStep);
  const isFullscreen = useExecutionStore((state) => state.visualizerFullscreen);

  const {
    isVisualizerCollapsed,
    toggleVisualizerCollapse,
    isVisualizerMaximized,
    toggleVisualizerMaximize,
  } = useWorkspacePanels();

  const allTestCases = problem.testCases || [];
  const activeTestCase = allTestCases[activeCaseIndex] || allTestCases[0];

  const currentFrame = frames && frames.length > 0 ? frames[currentStep] : null;

  // Extract array data to render from current frame variables or testcase input
  const arrayData = useMemo(() => {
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
    if (typeof input === 'object' && input !== null) {
      for (const [k, v] of Object.entries(input)) {
        if (Array.isArray(v)) {
          return { name: k, values: v };
        }
      }
    }

    return { name: 'nums', values: [1, 2, 3, 4, 5] };
  }, [currentFrame, activeTestCase]);

  // Extract pointer variables that point to array indices (e.g. left: 0, right: 3, mid: 1)
  const pointersOnIndices = useMemo(() => {
    const map = new Map<number, string[]>();
    if (!currentFrame?.variables) return map;

    for (const [k, v] of Object.entries(currentFrame.variables)) {
      if (typeof v === 'number' && v >= 0 && v < arrayData.values.length) {
        // Exclude common non-pointer scalars
        if (!['len', 'length', 'count', 'size', 'sum'].includes(k.toLowerCase())) {
          const list = map.get(v) || [];
          list.push(k);
          map.set(v, list);
        }
      }
    }
    return map;
  }, [currentFrame, arrayData.values.length]);

  return (
    <div
      className={`relative flex h-full w-full flex-col bg-panel border-t border-border overflow-hidden select-none transition-all ${
        isFullscreen ? 'fixed inset-0 z-50 h-screen w-screen bg-background' : ''
      }`}
    >
      {/* Visualizer Header Tabs */}
      <div className="flex h-10 w-full items-center justify-between border-b border-border bg-panel-header px-2 sm:px-3 text-xs">
        <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar py-1">
          <button
            type="button"
            onClick={() => setActiveTab('visualizer')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all active:scale-95 cursor-pointer ${
              activeTab === 'visualizer'
                ? 'bg-panel text-foreground shadow-xs border border-border/80 font-semibold'
                : 'text-muted hover:text-foreground hover:bg-panel/50'
            }`}
          >
            <Eye className="h-3.5 w-3.5 text-easy" />
            <span>Array Visualizer</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('testcase')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all active:scale-95 cursor-pointer ${
              activeTab === 'testcase'
                ? 'bg-panel text-foreground shadow-xs border border-border/80 font-semibold'
                : 'text-muted hover:text-foreground hover:bg-panel/50'
            }`}
          >
            <Sliders className="h-3.5 w-3.5 text-medium" />
            <span>Testcase</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('result')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all active:scale-95 cursor-pointer ${
              activeTab === 'result'
                ? 'bg-panel text-foreground shadow-xs border border-border/80 font-semibold'
                : 'text-muted hover:text-foreground hover:bg-panel/50'
            }`}
          >
            <Code className="h-3.5 w-3.5 text-hard" />
            <span>Result</span>
          </button>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1 text-muted">
          {/* Tracker recovery button */}
          {isDebugMode && !isTrackerOpen && !isPlayerOpen && (
            <button
              type="button"
              onClick={() => setIsTrackerOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md bg-easy/15 border border-easy/40 text-easy hover:bg-easy/25 transition-all cursor-pointer mr-1"
            >
              <Play className="h-3 w-3 fill-current" />
              <span>Tracker</span>
            </button>
          )}

          {/* Testcase Switcher Pills */}
          {allTestCases.length > 0 && (
            <div className="hidden sm:flex items-center gap-0.5 rounded-md border border-border/80 bg-background/50 p-0.5 mr-2">
              {allTestCases.map((tc, idx) => (
                <button
                  key={tc.id || idx}
                  type="button"
                  onClick={() => setActiveCaseIndex(idx)}
                  className={`px-2 py-0.5 rounded text-xs font-mono font-medium transition-all cursor-pointer ${
                    activeCaseIndex === idx
                      ? 'bg-easy text-background font-semibold shadow-xs'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  Case {idx + 1}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={toggleVisualizerMaximize}
            className="rounded p-1 hover:bg-panel-hover hover:text-foreground transition-all cursor-pointer"
            title={isVisualizerMaximized ? 'Restore Height' : 'Maximize Split'}
          >
            {isVisualizerMaximized ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={toggleVisualizerCollapse}
            className="rounded p-1 hover:bg-panel-hover hover:text-foreground transition-all cursor-pointer"
            title={isVisualizerCollapsed ? 'Expand' : 'Collapse'}
          >
            {isVisualizerCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Main Tab Content */}
      {!isVisualizerCollapsed && (
        <div className="flex-1 overflow-hidden relative">
          {activeTab === 'visualizer' && (
            <div className="flex h-full w-full flex-col items-center justify-center p-6 overflow-auto">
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
                  {arrayData.values.map((val: any, idx: number) => {
                    const pointers = pointersOnIndices.get(idx) || [];
                    const isPointed = pointers.length > 0;

                    return (
                      <div key={idx} className="flex flex-col items-center gap-1.5 min-w-[48px] sm:min-w-[56px]">
                        {/* Pointers Stack */}
                        <div className="h-6 flex items-center justify-center">
                          {isPointed && (
                            <div className="flex items-center gap-1">
                              {pointers.map((p) => (
                                <span
                                  key={p}
                                  className="rounded px-1.5 py-0.5 text-[10px] font-mono font-bold bg-amber-500 text-black shadow-xs animate-bounce"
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
                </div>
              </div>

              {/* Step info footer */}
              {frames.length > 0 && (
                <div className="absolute bottom-4 left-6 text-xs font-mono text-muted">
                  Step {currentStep} / {Math.max(0, frames.length - 1)}
                </div>
              )}
            </div>
          )}

          {activeTab === 'testcase' && (
            <div className="p-6 font-mono text-xs sm:text-sm text-foreground overflow-auto">
              <div className="space-y-4 max-w-xl">
                <div>
                  <span className="text-muted block mb-1">Input:</span>
                  <pre className="p-3 rounded-lg border border-border bg-background">
                    {JSON.stringify(activeTestCase?.input, null, 2)}
                  </pre>
                </div>
                <div>
                  <span className="text-muted block mb-1">Expected Output:</span>
                  <pre className="p-3 rounded-lg border border-border bg-background text-easy">
                    {JSON.stringify(activeTestCase?.expected, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'result' && (
            <div className="p-6 overflow-auto">
              {executionResult ? (
                <ExecutionResultCard
                  result={executionResult}
                  problemDef={problem}
                  activeTestCaseIndex={activeCaseIndex}
                  testCases={allTestCases}
                  onSelectTestCase={setActiveCaseIndex}
                />
              ) : (
                <div className="flex h-32 items-center justify-center text-xs text-muted font-mono">
                  Click &apos;Run&apos; or &apos;Debug&apos; to view execution results.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Floating Code Panel & Time Travel Dock */}
      <FloatingCodePanel problem={problem} />
      {(isTrackerOpen || isPlayerOpen) && (isDebugMode || frames.length > 0) && <TimeTravelPlayer />}
    </div>
  );
}
