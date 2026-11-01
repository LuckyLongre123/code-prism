'use client';

import React, { useEffect, useRef } from 'react';
import { ProblemDef } from '@/types';
import { useExecutionStore } from '@/lib/store/execution-store';
import { useWorkspacePanels } from '@/components/workspace/WorkspacePanelContext';
import { EmptyState } from '../workspace/EmptyState';
import { useKeyboardShortcuts } from '@/components/player/useKeyboardShortcuts';
import { FloatingCodePanel } from './FloatingCodePanel';
import { TimeTravelPlayer } from '@/components/player/TimeTravelPlayer';
import { ExecutionResultCard } from './ExecutionResultCard';
import {
  Code,
  Sliders,
  Play,
  Terminal,
  Maximize2,
  Minimize2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export interface CodeOnlyVisualizerProps {
  problem: ProblemDef;
}

export function CodeOnlyVisualizer({ problem }: CodeOnlyVisualizerProps) {
  useKeyboardShortcuts();
  const containerRef = useRef<HTMLDivElement>(null);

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
  const hasActiveSession = isDebugMode || (frames && frames.length > 0);

  const {
    isVisualizerCollapsed,
    toggleVisualizerCollapse,
    isVisualizerMaximized,
    toggleVisualizerMaximize,
  } = useWorkspacePanels();

  // Escape key listener to exit visualizer fullscreen (desktop only during debug mode)
  useEffect(() => {
    if (!isFullscreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isDebugMode && typeof window !== 'undefined' && window.innerWidth < 1024) {
          return;
        }
        useExecutionStore.getState().setVisualizerFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, isDebugMode]);

  const allTestCases = problem.testCases || [];
  const activeTestCase = allTestCases[activeCaseIndex] || allTestCases[0];

  const currentFrame = frames && frames.length > 0 ? frames[currentStep] : null;

  return (
    <div
      ref={containerRef}
      className={`relative flex w-full flex-col bg-panel border-t border-border overflow-hidden select-none transition-all ${
        isVisualizerCollapsed ? 'h-10 max-h-10' : 'h-full'
      }`}
    >
      {/* Header Tabs */}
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
            <Terminal className="h-3.5 w-3.5 text-medium" />
            <span>Execution Terminal</span>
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
            <Sliders className="h-3.5 w-3.5 text-easy" />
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
          {activeTab === 'visualizer' && isDebugMode && (
            <>
              {!isTrackerOpen && !isPlayerOpen && (
                <button
                  type="button"
                  onClick={() => setIsTrackerOpen(true)}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md bg-easy/15 border border-easy/40 text-easy hover:bg-easy/25 transition-all cursor-pointer mr-1"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>Tracker</span>
                </button>
              )}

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
            </>
          )}

          <button
            id="visualizer-maximize-btn"
            type="button"
            onClick={toggleVisualizerMaximize}
            className="rounded p-1 hover:bg-panel-hover hover:text-foreground transition-all cursor-pointer"
            title={isVisualizerMaximized ? 'Restore Height' : 'Maximize Split'}
          >
            {isVisualizerMaximized ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>

          <button
            id="visualizer-collapse-btn"
            type="button"
            onClick={toggleVisualizerCollapse}
            className="rounded p-1 hover:bg-panel-hover hover:text-foreground transition-all cursor-pointer"
            title={isVisualizerCollapsed ? 'Expand panel' : 'Collapse panel'}
            aria-label={isVisualizerCollapsed ? 'Expand panel' : 'Collapse panel'}
          >
            {isVisualizerCollapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Main Tab Content */}
      {!isVisualizerCollapsed && (
        <div className="flex-1 min-h-0 h-full w-full overflow-hidden relative flex flex-col" id="visualizer-canvas-container">
          {activeTab === 'visualizer' && (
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
                            {typeof v === 'object' ? JSON.stringify(v) : String(v)}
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

      {/* Floating Code Panel & Time Travel Dock (Debug Only) */}
      {isDebugMode && <FloatingCodePanel problem={problem} containerRef={containerRef} />}
      {(frames.length > 0 || isDebugMode || isTrackerOpen || isPlayerOpen) && (
        <TimeTravelPlayer containerRef={containerRef} />
      )}
    </div>
  );
}
