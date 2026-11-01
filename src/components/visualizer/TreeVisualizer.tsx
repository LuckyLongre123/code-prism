'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  ReactFlowProvider,
  Node,
  Edge,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ProblemDef } from '@/types';
import { useExecutionStore } from '@/lib/store/execution-store';
import { useWorkspacePanels } from '@/components/workspace/WorkspacePanelContext';
import { useKeyboardShortcuts } from '@/components/player/useKeyboardShortcuts';
import { FloatingCodePanel } from './FloatingCodePanel';
import { CallStackPanel } from '@/components/workspace/CallStackPanel';
import { FullScreenTestCaseSelector } from './FullScreenTestCaseSelector';
import { TimeTravelPlayer } from '@/components/player/TimeTravelPlayer';
import { EmptyState } from '../workspace/EmptyState';
import { ExecutionResultCard } from './ExecutionResultCard';
import {
  Code,
  Code2,
  Layers,
  Sliders,
  Play,
  Maximize,
  Minimize,
  Maximize2,
  Minimize2,
  ChevronDown,
  ChevronUp,
  Network,
} from 'lucide-react';

export interface TreeVisualizerProps {
  problem: ProblemDef;
}

export function TreeVisualizer({ problem }: TreeVisualizerProps) {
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
  const setVisualizerFullscreen = useExecutionStore((state) => state.setVisualizerFullscreen);
  const isFloatingCodeOpen = useExecutionStore((state) => state.isFloatingCodeOpen);
  const toggleFloatingCode = useExecutionStore((state) => state.toggleFloatingCode);
  const isCallStackOpen = useExecutionStore((state) => state.isCallStackOpen);
  const toggleCallStack = useExecutionStore((state) => state.toggleCallStack);
  const isFullScreen = isFullscreen;

  // Auto-trigger and lock full screen on mobile/tablet (< 1024px) when entering debug mode
  useEffect(() => {
    if (isDebugMode && typeof window !== 'undefined' && window.innerWidth < 1024) {
      setVisualizerFullscreen(true);
    }
  }, [isDebugMode, setVisualizerFullscreen]);

  // Escape key handler to exit canvas full screen (desktop only during debug mode)
  useEffect(() => {
    if (!isFullScreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isDebugMode && typeof window !== 'undefined' && window.innerWidth < 1024) {
          return;
        }
        setVisualizerFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullScreen, isDebugMode, setVisualizerFullscreen]);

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

  // Build tree nodes and edges for React Flow
  // Build tree nodes and edges for React Flow
  const { flowNodes, flowEdges } = useMemo(() => {
    const nodes: Node[] = [];
    const edges: Edge[] = [];

    // 1. If frame.nodes contains live TreeNodes, render dynamically from live heap
    if (currentFrame?.nodes && Object.keys(currentFrame.nodes).length > 0) {
      const nodeMap = currentFrame.nodes;
      const isTreeNodeMap = Object.values(nodeMap).some(
        (n) => n.leftId !== undefined || n.rightId !== undefined
      );

      if (isTreeNodeMap) {
        const rootId =
          (currentFrame.pointers?.root as string) || Object.keys(nodeMap)[0];
        const visited = new Set<string>();

        // BFS traversal for reachable tree
        const queue: { id: string; x: number; y: number; offset: number }[] = [
          { id: rootId, x: 300, y: 50, offset: 120 },
        ];

        while (queue.length > 0) {
          const { id, x, y, offset } = queue.shift()!;
          if (!id || !nodeMap[id] || visited.has(id)) continue;
          visited.add(id);

          const node = nodeMap[id];
          const isOrphaned = Boolean(node.isOrphaned);

          nodes.push({
            id: node.id,
            position: { x, y },
            data: { label: String(node.value) },
            style: {
              width: 44,
              height: 44,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              fontSize: '13px',
              fontFamily: 'monospace',
              background: isOrphaned ? '#451a03' : '#0ea5e9',
              color: isOrphaned ? '#fde68a' : '#ffffff',
              border: isOrphaned ? '2px dashed #f59e0b' : '2px solid #38bdf8',
              boxShadow: isOrphaned
                ? '0 4px 12px rgba(245, 158, 11, 0.3)'
                : '0 4px 12px rgba(14, 165, 233, 0.3)',
            },
          });

          if (node.leftId && nodeMap[node.leftId as string]) {
            const leftId = node.leftId as string;
            queue.push({
              id: leftId,
              x: x - offset,
              y: y + 80,
              offset: Math.max(30, offset / 2),
            });
            edges.push({
              id: `e-${node.id}-${leftId}`,
              source: node.id,
              target: leftId,
              style: { stroke: isOrphaned ? '#f59e0b' : '#38bdf8', strokeWidth: 2 },
              markerEnd: {
                type: MarkerType.ArrowClosed,
                color: isOrphaned ? '#f59e0b' : '#38bdf8',
              },
            });
          }

          if (node.rightId && nodeMap[node.rightId as string]) {
            const rightId = node.rightId as string;
            queue.push({
              id: rightId,
              x: x + offset,
              y: y + 80,
              offset: Math.max(30, offset / 2),
            });
            edges.push({
              id: `e-${node.id}-${rightId}`,
              source: node.id,
              target: rightId,
              style: { stroke: isOrphaned ? '#f59e0b' : '#38bdf8', strokeWidth: 2 },
              markerEnd: {
                type: MarkerType.ArrowClosed,
                color: isOrphaned ? '#f59e0b' : '#38bdf8',
              },
            });
          }
        }

        // Render remaining disconnected/orphaned tree nodes
        let orphanedX = 50;
        for (const [id, node] of Object.entries(nodeMap)) {
          if (!visited.has(id)) {
            nodes.push({
              id: node.id,
              position: { x: orphanedX, y: 320 },
              data: { label: String(node.value) },
              style: {
                width: 44,
                height: 44,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                fontSize: '13px',
                fontFamily: 'monospace',
                background: '#451a03',
                color: '#fde68a',
                border: '2px dashed #f59e0b',
                boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)',
              },
            });
            orphanedX += 80;
          }
        }

        return { flowNodes: nodes, flowEdges: edges };
      }
    }

    // 2. Parse array representation from testcase fallback
    let treeArray: (number | null)[] = [];
    const input = activeTestCase?.input;
    if (Array.isArray(input)) {
      treeArray = input;
    } else if (typeof input === 'object' && input !== null && 'root' in input) {
      treeArray = Array.isArray((input as any).root) ? (input as any).root : [];
    } else {
      treeArray = [3, 9, 20, null, null, 15, 7];
    }

    if (treeArray.length === 0 || treeArray[0] === null) {
      return { flowNodes: nodes, flowEdges: edges };
    }

    // Level-order positioning
    const queue: { idx: number; x: number; y: number; offset: number }[] = [
      { idx: 0, x: 300, y: 50, offset: 120 },
    ];

    while (queue.length > 0) {
      const { idx, x, y, offset } = queue.shift()!;
      if (idx >= treeArray.length || treeArray[idx] === null) continue;

      const val = treeArray[idx];
      const nodeId = `tree-node-${idx}`;

      nodes.push({
        id: nodeId,
        position: { x, y },
        data: { label: String(val) },
        style: {
          width: 44,
          height: 44,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 'bold',
          fontSize: '13px',
          fontFamily: 'monospace',
          background: '#0ea5e9',
          color: '#ffffff',
          border: '2px solid #38bdf8',
          boxShadow: '0 4px 12px rgba(14, 165, 233, 0.3)',
        },
      });

      // Left child
      const leftIdx = 2 * idx + 1;
      if (leftIdx < treeArray.length && treeArray[leftIdx] !== null) {
        const leftId = `tree-node-${leftIdx}`;
        queue.push({
          idx: leftIdx,
          x: x - offset,
          y: y + 80,
          offset: Math.max(30, offset / 2),
        });
        edges.push({
          id: `e-${nodeId}-${leftId}`,
          source: nodeId,
          target: leftId,
          style: { stroke: '#38bdf8', strokeWidth: 2 },
          markerEnd: { type: MarkerType.ArrowClosed, color: '#38bdf8' },
        });
      }

      // Right child
      const rightIdx = 2 * idx + 2;
      if (rightIdx < treeArray.length && treeArray[rightIdx] !== null) {
        const rightId = `tree-node-${rightIdx}`;
        queue.push({
          idx: rightIdx,
          x: x + offset,
          y: y + 80,
          offset: Math.max(30, offset / 2),
        });
        edges.push({
          id: `e-${nodeId}-${rightId}`,
          source: nodeId,
          target: rightId,
          style: { stroke: '#38bdf8', strokeWidth: 2 },
          markerEnd: { type: MarkerType.ArrowClosed, color: '#38bdf8' },
        });
      }
    }

    return { flowNodes: nodes, flowEdges: edges };
  }, [currentFrame, activeTestCase]);

  return (
    <div
      ref={containerRef}
      className={`relative flex w-full flex-col bg-panel border-t border-border overflow-hidden select-none transition-all ${
        isVisualizerCollapsed ? 'h-10 max-h-10' : 'h-full'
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
            <Network className="h-3.5 w-3.5 text-sky-400" />
            <span>Tree Visualizer</span>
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
            <div
              className={`${
                isFullScreen
                  ? 'fixed top-12 left-0 right-0 bottom-0 z-[100] bg-background shadow-2xl flex flex-col'
                  : 'relative flex-1 min-h-0 h-full w-full flex flex-col'
              } overflow-hidden`}
            >
              {/* Corner Controls */}
              <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-3">
                {/* Full-Screen Test Case Selector */}
                {isFullScreen && allTestCases && allTestCases.length > 0 && (
                  <FullScreenTestCaseSelector testCases={allTestCases} />
                )}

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
                    isFullScreen
                      ? 'bg-easy/20 border-easy/50 text-easy font-semibold shadow-xs'
                      : 'border-border/80 bg-panel/90 text-muted hover:bg-panel hover:text-foreground'
                  }`}
                  title={isFullScreen ? 'Exit Full Screen (Esc)' : 'Full Screen'}
                  aria-label={isFullScreen ? 'Exit Full Screen' : 'Full Screen'}
                >
                  {isFullScreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
                  <span className="hidden sm:inline">{isFullScreen ? 'Exit' : 'Full Screen'}</span>
                </button>
              </div>

              <div
                aria-hidden={!isDebugMode}
                className={
                  !isDebugMode
                    ? 'invisible pointer-events-none opacity-0 transition-opacity duration-150 absolute inset-0'
                    : 'h-full w-full'
                }
              >
                <ReactFlowProvider>
                  <div className="h-full w-full">
                    <ReactFlow
                      nodes={flowNodes}
                      edges={flowEdges}
                      fitView
                      minZoom={0.2}
                      maxZoom={2}
                      proOptions={{ hideAttribution: true }}
                    >
                      <Background gap={16} size={1} />
                      <Controls
                        showInteractive={false}
                        position="bottom-right"
                        className="!bg-panel !border-border !fill-foreground"
                      />
                    </ReactFlow>
                  </div>
                </ReactFlowProvider>
              </div>
              {!isDebugMode && <EmptyState />}
            </div>
          )}

          {activeTab === 'testcase' && (
            <div className="p-6 font-mono text-xs sm:text-sm text-foreground overflow-auto">
              <div className="space-y-4 max-w-xl">
                <div>
                  <span className="text-muted block mb-1">Tree Input (Level-Order):</span>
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
      {isDebugMode && <CallStackPanel problem={problem} containerRef={containerRef} />}
      {(frames.length > 0 || isDebugMode || isTrackerOpen || isPlayerOpen) && (
        <TimeTravelPlayer containerRef={containerRef} />
      )}
    </div>
  );
}
