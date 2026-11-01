'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  ReactFlowProvider,
  useReactFlow,
  NodeTypes,
  EdgeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { ProblemDef, TestCase } from '@/types';
import { useThemeStore } from '@/lib/store/theme-store';
import { computeInitialGraph } from '@/lib/graph/layout';
import { computeFrameGraph } from '@/lib/graph/frame-layout';
import { TimeTravelPlayer } from '../player/TimeTravelPlayer';
import { useSmartViewport } from '../player/useSmartViewport';
import { useKeyboardShortcuts } from '../player/useKeyboardShortcuts';
import { useWorkspacePanels } from '../workspace/WorkspacePanelContext';
import { LinkedListNode } from './LinkedListNode';
import { CycleEdge } from './CycleEdge';
import { EmptyState } from '../workspace/EmptyState';
import {
  Eye,
  Terminal,
  CheckSquare,
  Plus,
  Trash2,
  Code,
  HelpCircle,
  Maximize,
  Minimize,
  Maximize2,
  Minimize2,
  ChevronUp,
  ChevronDown,
  AlertTriangle,
  AlertCircle,
  Loader2,
  Play,
  Code2,
  Layers,
} from 'lucide-react';
import { useExecutionStore } from '@/lib/store/execution-store';
import { ExecutionResultCard } from './ExecutionResultCard';
import { TestResultSkeleton } from './TestResultSkeleton';
import { FloatingCodePanel } from './FloatingCodePanel';
import { ResizableNodeInspector } from './ResizableNodeInspector';
import { PointerInspector } from './PointerInspector';
import { CallStackPanel } from '@/components/workspace/CallStackPanel';
import { FullScreenTestCaseSelector } from './FullScreenTestCaseSelector';

interface LinkedListVisualizerProps {
  problem: ProblemDef;
}

type TabKey = 'visualizer' | 'testcases' | 'testresult';

interface VariableEntry {
  name: string;
  key: string;
  value: string;
}

function getTestCaseVariables(input: unknown): VariableEntry[] {
  if (input === null || input === undefined) {
    return [{ name: 'head =', key: 'list', value: '[]' }];
  }
  if (Array.isArray(input)) {
    return [{ name: 'head =', key: 'list', value: `[${input.join(', ')}]` }];
  }
  if (typeof input !== 'object') {
    return [{ name: 'input =', key: 'input', value: String(input) }];
  }

  const obj = input as Record<string, unknown>;
  const entries: VariableEntry[] = [];

  if ('list' in obj) {
    const listVal = Array.isArray(obj.list)
      ? `[${obj.list.join(', ')}]`
      : String(obj.list ?? '[]');
    entries.push({ name: 'head =', key: 'list', value: listVal });
  }

  if ('pos' in obj && obj.pos !== undefined) {
    entries.push({ name: 'pos =', key: 'pos', value: String(obj.pos) });
  }

  for (const [key, val] of Object.entries(obj)) {
    if (key === 'list' || key === 'pos') continue;
    let formattedVal = '';
    if (Array.isArray(val)) {
      formattedVal = `[${val.join(', ')}]`;
    } else if (typeof val === 'object' && val !== null) {
      formattedVal = JSON.stringify(val);
    } else {
      formattedVal = String(val);
    }
    entries.push({ name: `${key} =`, key, value: formattedVal });
  }

  if (entries.length === 0) {
    entries.push({ name: 'input =', key: 'input', value: JSON.stringify(obj) });
  }

  return entries;
}

function getRawSourceLines(cases: TestCase[]): string[] {
  const lines: string[] = [];
  for (const tc of cases) {
    const input = tc.input;
    if (input === null || input === undefined) {
      lines.push('[]');
      continue;
    }
    if (Array.isArray(input)) {
      lines.push(`[${input.join(',')}]`);
      continue;
    }
    if (typeof input !== 'object') {
      lines.push(String(input));
      continue;
    }
    const obj = input as Record<string, unknown>;
    if ('list' in obj) {
      const listVal = Array.isArray(obj.list) ? `[${obj.list.join(',')}]` : String(obj.list ?? '[]');
      lines.push(listVal);
    }
    if ('pos' in obj && obj.pos !== undefined) {
      lines.push(String(obj.pos));
    }
    for (const [key, val] of Object.entries(obj)) {
      if (key === 'list' || key === 'pos') continue;
      if (Array.isArray(val)) {
        lines.push(`[${val.join(',')}]`);
      } else if (typeof val === 'object' && val !== null) {
        lines.push(JSON.stringify(val));
      } else {
        lines.push(String(val));
      }
    }
  }
  return lines;
}

const NODE_TYPES: NodeTypes = {
  linkedListNode: LinkedListNode,
};

const EDGE_TYPES: EdgeTypes = {
  cycleEdge: CycleEdge,
};

function VisualizerFlowCanvas({
  problem,
  activeTestCase,
  allTestCases,
}: {
  problem: ProblemDef;
  activeTestCase?: TestCase;
  allTestCases?: TestCase[];
}) {
  const isFullscreen = useExecutionStore((state) => state.visualizerFullscreen);
  const setVisualizerFullscreen = useExecutionStore((state) => state.setVisualizerFullscreen);
  const activeCaseIndex = useExecutionStore((state) => state.activeTestCaseIndex);
  const setActiveCaseIndex = useExecutionStore((state) => state.setActiveTestCaseIndex);

  const theme = useThemeStore((state) => state.theme);
  const { fitView, getNode, setCenter } = useReactFlow();
  const containerRef = React.useRef<HTMLDivElement>(null);

  const isTrackerOpen = useExecutionStore((state) => state.isTrackerOpen);
  const isPlayerOpen = useExecutionStore((state) => state.isPlayerOpen);
  const isDebugMode = useExecutionStore((state) => state.isDebugMode);
  const setIsTrackerOpen = useExecutionStore((state) => state.setIsTrackerOpen);
  const setIsPlayerOpen = useExecutionStore((state) => state.setIsPlayerOpen);
  const isFloatingCodeOpen = useExecutionStore((state) => state.isFloatingCodeOpen);
  const toggleFloatingCode = useExecutionStore((state) => state.toggleFloatingCode);
  const isCallStackOpen = useExecutionStore((state) => state.isCallStackOpen);
  const toggleCallStack = useExecutionStore((state) => state.toggleCallStack);
  const frames = useExecutionStore((state) => state.frames);
  const currentStep = useExecutionStore((state) => state.currentStep);
  const focusedNodeId = useExecutionStore((state) => state.focusedNodeId);
  const executionResult = useExecutionStore((state) => state.executionResult);
  const jumpToCrashFrame = useExecutionStore((state) => state.jumpToCrashFrame);

  // Focus and center canvas when a pointer row is clicked in Left Variables Panel (VARS-01, D-03)
  useEffect(() => {
    if (!focusedNodeId) return;
    const targetNode = getNode(focusedNodeId);
    if (targetNode) {
      setCenter(targetNode.position.x + 32, targetNode.position.y + 24, {
        zoom: 1.15,
        duration: 350,
      });
    }
  }, [focusedNodeId, getNode, setCenter]);

  // Smart Viewport camera tracking (PLAY-07, D-12, D-13)
  const { onMoveStart } = useSmartViewport(containerRef);

  const toggleFullscreen = () => {
    const next = !isFullscreen;
    setVisualizerFullscreen(next);
    setTimeout(() => {
      fitView({ padding: 0.25, minZoom: 0.75, maxZoom: 1.2, duration: 200 });
    }, 50);
  };

  // Escape key handler to exit fullscreen
  useEffect(() => {
    if (!isFullscreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setVisualizerFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, setVisualizerFullscreen]);

  const activeCaseError = useMemo(() => {
    if (executionResult?.error) {
      return executionResult.error.message || 'A runtime error occurred during execution.';
    }
    const batchItem = executionResult?.batchValidation?.results?.[activeCaseIndex];
    if ((batchItem as any)?.error) {
      return (batchItem as any).error as string;
    }
    const errFrame = frames?.find((f) => f.event === 'error' || Boolean(f.error));
    if (errFrame?.error) {
      return typeof errFrame.error === 'string' ? errFrame.error : errFrame.error.message;
    }
    return null;
  }, [executionResult, activeCaseIndex, frames]);

  const { nodes, edges, truncated } = useMemo(() => {
    if (frames && frames.length > 0) {
      const frame = frames[currentStep] || frames[0];
      const prevFrame = currentStep > 0 ? frames[currentStep - 1] : undefined;
      const result = computeFrameGraph(frame, problem, prevFrame);
      return { nodes: result.nodes, edges: result.edges, truncated: false };
    }
    if (!activeTestCase) {
      return { nodes: [], edges: [], truncated: false };
    }
    return computeInitialGraph(problem, activeTestCase);
  }, [frames, currentStep, problem, activeTestCase]);

  // Re-fit view smoothly whenever test case changes, active index changes, frames update, or player opens/closes
  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: 0.25, minZoom: 0.75, maxZoom: 1.2, duration: 250 });
    }, 50);
    return () => clearTimeout(timer);
  }, [activeTestCase?.id, activeCaseIndex, frames, isPlayerOpen, fitView]);

  // Canvas Auto-Layout: When node count changes in the current frame (e.g. dynamic nodes discovered in implicit lists),
  // recalculate viewport and invoke fitView so new nodes do not render off-screen or at (0,0)
  const prevNodeCountRef = React.useRef(nodes.length);
  useEffect(() => {
    if (nodes.length !== prevNodeCountRef.current) {
      prevNodeCountRef.current = nodes.length;
      fitView({ padding: 0.25, minZoom: 0.75, maxZoom: 1.2, duration: 200 });
    }
  }, [nodes.length, fitView]);

  // On isDebugMode flip to true, call fitView on the next tick so the graph frames correctly after leaving visibility:hidden
  const isDebugModeCanvas = useExecutionStore((state) => state.isDebugMode);
  const prevDebugModeCanvasRef = React.useRef(isDebugModeCanvas);
  useEffect(() => {
    if (!prevDebugModeCanvasRef.current && isDebugModeCanvas) {
      const timer = setTimeout(() => {
        fitView({ padding: 0.25, minZoom: 0.75, maxZoom: 1.2, duration: 200 });
      }, 50);
      return () => clearTimeout(timer);
    }
    prevDebugModeCanvasRef.current = isDebugModeCanvas;
  }, [isDebugModeCanvas, fitView]);

  // Dynamically call fitView on container / window resize so graph never renders off-screen
  useEffect(() => {
    let rafId: number;
    const handleResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        fitView({ padding: 0.25, minZoom: 0.75, maxZoom: 1.2, duration: 150 });
      });
    };

    window.addEventListener('resize', handleResize);

    const observer = new ResizeObserver(() => {
      handleResize();
    });

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      observer.disconnect();
    };
  }, [fitView]);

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
        // Prevent exiting full-screen on mobile/tablet during active debug mode
        if (isDebugMode && typeof window !== 'undefined' && window.innerWidth < 1024) {
          return;
        }
        setVisualizerFullscreen(false);
        setTimeout(() => {
          fitView({ padding: 0.25, minZoom: 0.75, maxZoom: 1.2, duration: 200 });
        }, 50);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullScreen, isDebugMode, setVisualizerFullscreen, fitView]);

  const isDark = theme === 'dark';

  return (
    <div
      ref={containerRef}
      id="visualizer-canvas-container"
      className={`${
        isFullScreen
          ? 'fixed top-12 left-0 right-0 bottom-0 z-[100] bg-background shadow-2xl flex flex-col'
          : 'relative flex-1 min-h-0 h-full w-full flex flex-col'
      } overflow-hidden bg-background`}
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
          onClick={() => {
            const next = !isFullScreen;
            setVisualizerFullscreen(next);
            setTimeout(() => {
              fitView({ padding: 0.25, minZoom: 0.75, maxZoom: 1.2, duration: 200 });
            }, 50);
          }}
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

      {/* Visualized up to 20 nodes only warning banner */}
      {truncated && (
        <div className="absolute top-2 sm:top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 sm:gap-2 rounded-md bg-amber-500/10 border border-amber-500/30 px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-medium text-amber-500 shadow-sm backdrop-blur">
          <AlertTriangle className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
          <span>Visualized up to 20 nodes only</span>
        </div>
      )}

      {/* Pinned Runtime Error Banner with Jump to Crash Frame Button (ERR-03, ERR-04, D-05, D-06) */}
      {activeCaseError && (
        <div className="absolute top-2 sm:top-3 left-3 right-12 sm:left-1/2 sm:-translate-x-1/2 sm:w-auto sm:max-w-xl z-20 flex items-center justify-between gap-3 rounded-lg border border-red-500/60 bg-red-950/90 px-3 py-2 text-xs font-medium text-red-200 shadow-xl backdrop-blur-md animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2 overflow-hidden min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            <span className="truncate">{activeCaseError}</span>
          </div>
          <button
            type="button"
            onClick={jumpToCrashFrame}
            className="shrink-0 rounded-md bg-red-600 hover:bg-red-500 px-2.5 py-1 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer active:scale-95 whitespace-nowrap"
          >
            Jump to Crash Frame
          </button>
        </div>
      )}

      <ReactFlow
        key={`flow-canvas-${activeTestCase?.id ?? activeCaseIndex}`}
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        className="flex-1 min-h-0 h-full w-full"
        style={{ width: '100%', height: '100%' }}
        defaultEdgeOptions={{
          type: 'smoothstep',
          zIndex: 1,
        }}
        fitView
        fitViewOptions={{ padding: 0.25, minZoom: 0.75, maxZoom: 1.2 }}
        minZoom={0.65}
        maxZoom={2}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={true}
        panOnDrag={true}
        onMoveStart={onMoveStart}
        zoomOnPinch={true}
        zoomOnDoubleClick={true}
        preventScrolling={false}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          color={isDark ? '#303030' : '#E5E5E5'}
          gap={16}
          size={1}
        />
        <Controls
          showInteractive={false}
          position="bottom-right"
          className="!absolute !bottom-2 !right-2 !left-auto !top-auto !m-0 !bg-panel !border-border !fill-foreground !shadow-md [&>button]:!bg-panel [&>button]:!border-border [&>button]:!fill-foreground [&>button:hover]:!bg-panel-hover scale-90 sm:scale-100 origin-bottom-right"
        />
      </ReactFlow>

      {/* Draggable & Resizable Floating Code Panel (Debug Only) */}
      {isDebugMode && <FloatingCodePanel problem={problem} containerRef={containerRef} />}

      {/* Draggable & Resizable Node Inspector (Debug Only) */}
      {isDebugMode && <ResizableNodeInspector containerRef={containerRef} />}

      {/* Draggable & Resizable Dedicated Pointer Inspector (Debug Only) */}
      {isDebugMode && <PointerInspector containerRef={containerRef} />}

      {/* Draggable & Resizable Call Stack Visualizer (Debug Only) */}
      {isDebugMode && <CallStackPanel problem={problem} containerRef={containerRef} />}

      {/* Time-Travel Player Dock: Always visible at bottom of canvas when frames exist or debug is active */}
      {(frames.length > 0 || isDebugMode || isTrackerOpen || isPlayerOpen) && (
        <TimeTravelPlayer containerRef={containerRef} />
      )}

      {/* Floating "Show Tracker" button when debugging is active or frames exist but dock is closed */}
      {(frames.length > 0 || isDebugMode) && !isTrackerOpen && !isPlayerOpen && (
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
                {currentStep + 1}/{frames.length}
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

export function LinkedListVisualizer({ problem }: LinkedListVisualizerProps) {
  // Global context-aware hotkeys: Space (play/pause), Arrows (step), Ctrl+Shift+Enter (debug)
  useKeyboardShortcuts();

  const activeTab = useExecutionStore((state) => state.activeTab);
  const setActiveTab = useExecutionStore((state) => state.setActiveTab);
  const activeCaseIndex = useExecutionStore((state) => state.activeTestCaseIndex);
  const setActiveCaseIndex = useExecutionStore((state) => state.setActiveTestCaseIndex);
  const executionResult = useExecutionStore((state) => state.executionResult);
  const isRunning = useExecutionStore((state) => state.isRunning);

  const customTestCases = useExecutionStore((state) => state.customTestCases);
  const setCustomTestCases = useExecutionStore((state) => state.setCustomTestCases);
  const testCaseInputOverrides = useExecutionStore((state) => state.testCaseInputOverrides);
  const setTestCaseInputOverride = useExecutionStore((state) => state.setTestCaseInputOverride);
  const removeCustomTestCase = useExecutionStore((state) => state.removeCustomTestCase);
  const isVisualizerFullscreen = useExecutionStore((state) => state.visualizerFullscreen);
  const toggleVisualizerFullscreen = useExecutionStore((state) => state.toggleVisualizerFullscreen);
  const isTrackerOpen = useExecutionStore((state) => state.isTrackerOpen);
  const isPlayerOpen = useExecutionStore((state) => state.isPlayerOpen);
  const setIsTrackerOpen = useExecutionStore((state) => state.setIsTrackerOpen);
  const setIsPlayerOpen = useExecutionStore((state) => state.setIsPlayerOpen);
  const isDebugMode = useExecutionStore((state) => state.isDebugMode);
  const frames = useExecutionStore((state) => state.frames);
  const hasActiveSession = isDebugMode || (frames && frames.length > 0);

  const [isSourceMode, setIsSourceMode] = useState<boolean>(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);

  const [variableTextOverrides, setVariableTextOverrides] = useState<Record<string, Record<string, string>>>({});
  const [validationErrors, setValidationErrors] = useState<Record<string, Record<string, string>>>({});
  const [constraintErrors, setConstraintErrors] = useState<Record<string, string | null>>({});

  // Workspace Panel Resizing Controls
  const {
    isVisualizerCollapsed,
    toggleVisualizerCollapse,
    isVisualizerMaximized,
    toggleVisualizerMaximize,
  } = useWorkspacePanels();

  // Escape key listener to exit visualizer fullscreen (desktop only during debug mode)
  useEffect(() => {
    if (!isVisualizerFullscreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Prevent exiting full-screen on mobile/tablet during active debug mode
        if (isDebugMode && typeof window !== 'undefined' && window.innerWidth < 1024) {
          return;
        }
        useExecutionStore.getState().setVisualizerFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisualizerFullscreen, isDebugMode]);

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

  const activeTestCase = useMemo(() => {
    return allTestCases[activeCaseIndex] ?? allTestCases[0];
  }, [allTestCases, activeCaseIndex]);

  const activeConstraintError = useMemo(() => {
    if (activeTestCase && constraintErrors[activeTestCase.id] !== undefined) {
      return constraintErrors[activeTestCase.id];
    }
    if (problem?.validateInput && activeTestCase?.input) {
      const res = problem.validateInput(activeTestCase.input as any);
      return res.isValid ? null : (res.error ?? 'Invalid testcase input');
    }
    return null;
  }, [activeTestCase, constraintErrors, problem]);

  const variables = useMemo(() => {
    return getTestCaseVariables(activeTestCase?.input);
  }, [activeTestCase?.input]);

  const rawSourceLines = useMemo(() => {
    return getRawSourceLines(allTestCases);
  }, [allTestCases]);

  const getVariableValue = (caseId: string, key: string, fallback: string) => {
    return variableTextOverrides[caseId]?.[key] ?? fallback;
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

    if (trimmed.startsWith('[') || trimmed.endsWith(']')) {
      if (!trimmed.startsWith('[') || !trimmed.endsWith(']')) {
        errorMsg = 'Invalid array syntax: Missing opening or closing bracket "[" / "]"';
      } else {
        try {
          parsedVal = JSON.parse(trimmed);
          if (!Array.isArray(parsedVal)) {
            errorMsg = 'Expected an array format, e.g. [1, 2, 3]';
          }
        } catch (e: unknown) {
          const message = e instanceof Error ? e.message : 'Syntax error';
          errorMsg = `Invalid JSON array: ${message}`;
        }
      }
    } else if (trimmed === 'true' || trimmed === 'false') {
      parsedVal = trimmed === 'true';
    } else if (!isNaN(Number(trimmed)) && trimmed !== '') {
      parsedVal = Number(trimmed);
    } else if (trimmed.startsWith('{') || trimmed.endsWith('}')) {
      if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) {
        errorMsg = 'Invalid JSON object: Missing opening or closing brace "{" / "}"';
      } else {
        try {
          parsedVal = JSON.parse(trimmed);
        } catch (e: unknown) {
          const message = e instanceof Error ? e.message : 'Syntax error';
          errorMsg = `Invalid JSON object: ${message}`;
        }
      }
    } else {
      // General string value
      parsedVal = val;
    }

    if (errorMsg) {
      setValidationErrors((prev) => ({
        ...prev,
        [caseId]: {
          ...(prev[caseId] ?? {}),
          [key]: errorMsg!,
        },
      }));
      // Do not corrupt input overrides with invalid data
      return;
    }

    // Clear validation error if valid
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
    const currentObj =
      typeof currentBaseInput === 'object' && currentBaseInput !== null
        ? { ...(currentBaseInput as Record<string, unknown>) }
        : {};
    currentObj[key] = parsedVal;

    setTestCaseInputOverride(caseId, currentObj);

    // Validate input against problem schema constraints
    if (problem?.validateInput) {
      const valResult = problem.validateInput(currentObj as any);
      setConstraintErrors((prev) => ({
        ...prev,
        [caseId]: valResult.isValid ? null : (valResult.error ?? 'Invalid input'),
      }));
    }

    // If this is a custom testcase, update expected output using problem.oracle:
    if (caseId.startsWith('custom-')) {
      if (problem?.oracle) {
        try {
          const updatedExpected = problem.oracle(currentObj as any);
          setCustomTestCases((prev) =>
            prev.map((c) => (c.id === caseId ? { ...c, expected: updatedExpected } : c))
          );
        } catch {
          // Incomplete input while typing, preserve previous expected
        }
      } else if (problem?.id === 'linked-list-cycle') {
        const posVal = key === 'pos' ? parsedVal : currentObj.pos;
        const expectedBool = posVal !== undefined && posVal !== -1 && posVal !== '-1';
        setCustomTestCases((prev) =>
          prev.map((c) => (c.id === caseId ? { ...c, expected: expectedBool } : c))
        );
      }
    }
  };

  /**
   * Streamlined Custom Testcase Addition:
   * Duplicates active case (or default template) directly into a new Case X tab,
   * computing the true expected output using the problem's reference oracle.
   */
  const handleAddCase = () => {
    const currentInput = activeTestCase?.input;
    const duplicatedInput = currentInput
      ? JSON.parse(JSON.stringify(currentInput))
      : problem?.testCases?.[0]?.input
        ? JSON.parse(JSON.stringify(problem.testCases[0].input))
        : { list: [1, 2, 3, 4], pos: -1 };

    const newCaseId = `custom-${Date.now()}`;
    const newCaseIndex = allTestCases.length;

    let computedExpected: unknown = activeTestCase?.expected ?? false;
    if (problem?.oracle) {
      try {
        computedExpected = problem.oracle(duplicatedInput);
      } catch {
        computedExpected = activeTestCase?.expected ?? false;
      }
    } else if (problem?.id === 'linked-list-cycle') {
      computedExpected = duplicatedInput?.pos !== undefined && duplicatedInput.pos !== -1 && duplicatedInput.pos !== '-1';
    }

    const newCase: TestCase = {
      id: newCaseId,
      name: `Case ${newCaseIndex + 1}`,
      input: duplicatedInput,
      expected: computedExpected,
      explanation: 'User custom test case',
    };

    setCustomTestCases((prev) => [...prev, newCase]);
    setActiveCaseIndex(newCaseIndex);
    setActiveTab('testcase');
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
            <span>Visualizer</span>
          </div>
        </div>
        <div className="flex h-full flex-1 flex-col items-center justify-center p-6 text-center">
          <div className="mb-3 rounded-full border border-border bg-background p-3 text-muted">
            <Terminal className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">No Test Cases Available</h3>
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
      className={`flex flex-col bg-panel transition-all ${
        isVisualizerCollapsed ? 'h-10 max-h-10 overflow-hidden' : 'h-full'
      }`}
    >
      {/* Top Header Tabs matching LeetCode Panel Tabs */}
      <div className="flex h-10 items-center justify-between border-b border-border bg-panel px-2 sm:px-3 select-none shrink-0 overflow-x-auto whitespace-nowrap scrollbar-hide gap-2 min-w-0">
        <div className="flex items-center gap-1 sm:gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('visualizer')}
            className={`flex items-center gap-1.5 sm:gap-1.5 border-b-2 px-2.5 sm:px-3 py-2 sm:py-2 text-sm sm:text-sm font-medium transition-colors cursor-pointer ${
              activeTab === 'visualizer'
                ? 'border-easy text-foreground font-semibold'
                : 'border-transparent text-muted hover:text-foreground'
            }`}
          >
            <Eye className="h-4 w-4 sm:h-4 sm:w-4" />
            <span>Visualizer</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('testcase')}
            className={`flex items-center gap-1.5 sm:gap-1.5 border-b-2 px-2.5 sm:px-3 py-2 sm:py-2 text-sm sm:text-sm font-medium transition-colors cursor-pointer ${
              activeTab === 'testcase' || activeTab === ('testcases' as any)
                ? 'border-easy text-foreground font-semibold'
                : 'border-transparent text-muted hover:text-foreground'
            }`}
          >
            <CheckSquare className="h-4 w-4 sm:h-4 sm:w-4 text-[#2cbb5d]" />
            <span>Testcase</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('result')}
            className={`flex items-center gap-1.5 sm:gap-1.5 border-b-2 px-2.5 sm:px-3 py-2 sm:py-2 text-sm sm:text-sm font-medium transition-colors cursor-pointer ${
              activeTab === 'result' || activeTab === ('testresult' as any)
                ? 'border-easy text-foreground font-semibold'
                : 'border-transparent text-muted hover:text-foreground'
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

        {/* Right Action Icons matching LeetCode Header with Functional Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 text-muted shrink-0">
          {activeTab === 'visualizer' && isDebugMode && (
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
                  {/* Mobile Compact Dropdown (flex md:hidden) */}
                  <div className="flex md:hidden relative items-center">
                    <select
                      value={activeCaseIndex}
                      onChange={(e) => setActiveCaseIndex(Number(e.target.value))}
                      className="h-7 appearance-none rounded-md border border-border/80 bg-background dark:bg-black/40 pl-2 pr-6 text-xs font-mono font-medium text-foreground cursor-pointer focus:outline-none focus:border-easy"
                      aria-label="Select test case"
                    >
                      {allTestCases.map((tc, idx) => {
                        const label = tc.id.startsWith('custom-') ? tc.name : `Case ${idx + 1}`;
                        return (
                          <option key={tc.id ?? idx} value={idx} className="bg-panel text-foreground">
                            {label}
                          </option>
                        );
                      })}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-muted" />
                  </div>

                  {/* Desktop / Tablet View (hidden md:flex) */}
                  <div className="hidden md:flex items-center">
                    {allTestCases.length <= 4 ? (
                      <div className="flex items-center gap-0.5 rounded-md border border-border/80 bg-panel-border/50 dark:bg-black/40 p-0.5 select-none">
                        {allTestCases.map((tc, idx) => {
                          const isActive = activeCaseIndex === idx;
                          const label = tc.id.startsWith('custom-') ? tc.name : `Case ${idx + 1}`;
                          return (
                            <button
                              key={tc.id ?? idx}
                              type="button"
                              onClick={() => setActiveCaseIndex(idx)}
                              className={`px-2 py-0.5 rounded text-xs font-mono font-medium transition-all active:scale-95 cursor-pointer ${
                                isActive
                                  ? 'bg-easy text-background font-semibold shadow-xs'
                                  : 'text-muted hover:text-foreground hover:bg-panel'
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
                          onChange={(e) => setActiveCaseIndex(Number(e.target.value))}
                          className="h-7 appearance-none rounded-md border border-border/80 bg-background dark:bg-black/40 pl-2 pr-6 text-xs font-mono font-medium text-foreground cursor-pointer focus:outline-none focus:border-easy"
                          aria-label="Select test case"
                        >
                          {allTestCases.map((tc, idx) => {
                            const label = tc.id.startsWith('custom-') ? tc.name : `Case ${idx + 1}`;
                            return (
                              <option key={tc.id ?? idx} value={idx} className="bg-panel text-foreground">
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

          {/* Universal Panel Maximize within Split-Pane Layout across ALL tabs */}
          <button
            id="visualizer-maximize-btn"
            type="button"
            onClick={toggleVisualizerMaximize}
            className="rounded p-1.5 sm:p-1 hover:bg-panel-hover hover:text-foreground transition-all active:scale-95 cursor-pointer"
            title={isVisualizerMaximized ? 'Restore Panel Height' : 'Maximize Panel'}
            aria-label={isVisualizerMaximized ? 'Restore Panel Height' : 'Maximize Panel'}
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
            title={isVisualizerCollapsed ? 'Expand panel' : 'Collapse panel'}
            aria-label={isVisualizerCollapsed ? 'Expand panel' : 'Collapse panel'}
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
        <div className="flex-1 min-h-0 h-full w-full overflow-hidden relative flex flex-col">
          {activeTab === 'visualizer' && (
            <div className="relative flex-1 min-h-0 h-full w-full overflow-hidden flex flex-col">
              <div
                aria-hidden={!isDebugMode}
                className={
                  !isDebugMode
                    ? 'invisible pointer-events-none opacity-0 transition-opacity duration-150 absolute inset-0'
                    : 'relative flex-1 min-h-0 h-full w-full flex flex-col'
                }
              >
                <ReactFlowProvider>
                  <VisualizerFlowCanvas
                    problem={problem}
                    activeTestCase={activeTestCase}
                    allTestCases={allTestCases}
                  />
                </ReactFlowProvider>
              </div>
              {!isDebugMode && <EmptyState />}
            </div>
          )}

        {(activeTab === 'testcase' || activeTab === ('testcases' as any)) && (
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
                        <div key={i} className="leading-6 whitespace-pre font-mono">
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
                      <span className="rounded bg-easy/20 text-easy px-1 py-0.2 text-[9px] font-mono">ON</span>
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
                    const isCustom = tc.id.startsWith('custom-');
                    const isActive = activeCaseIndex === idx;
                    return (
                      <div key={tc.id ?? idx} className="relative group inline-flex items-center">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCaseIndex(idx);
                          }}
                          className={`inline-flex items-center rounded-lg px-3 py-1.5 sm:px-3.5 sm:py-1.5 text-sm sm:text-sm font-medium transition-all active:scale-95 cursor-pointer ${
                            isActive
                              ? 'bg-panel-border/90 dark:bg-[#323232] border border-border/80 dark:border-transparent text-foreground font-semibold shadow-xs'
                              : 'text-muted hover:text-foreground hover:bg-panel-hover border border-transparent'
                          }`}
                        >
                          <span>{isCustom ? tc.name : `Case ${idx + 1}`}</span>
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
                        const variableError = validationErrors[activeTestCase.id]?.[variable.key];
                        return (
                          <div key={variable.key} className="flex flex-col space-y-1 sm:space-y-1.5 w-full">
                            <label className="block text-xs sm:text-xs md:text-[13px] font-mono text-muted dark:text-[#8a8a8a] select-none break-all font-medium">
                              {variable.name}
                            </label>
                            <div
                              className={`w-full min-w-0 rounded-lg bg-background dark:bg-[#1A1A1A] border transition-all ${
                                variableError
                                  ? 'border-hard ring-1 ring-hard/30'
                                  : focusedIndex === idx
                                    ? 'border-lc-blue ring-1 ring-lc-blue/30'
                                    : 'border-border/80 dark:border-border/60 hover:border-border'
                              }`}
                            >
                              <input
                                type="text"
                                value={getVariableValue(activeTestCase.id, variable.key, variable.value)}
                                onFocus={() => setFocusedIndex(idx)}
                                onChange={(e) => handleVariableChange(activeTestCase.id, variable.key, e.target.value)}
                                className="w-full min-w-0 bg-transparent px-3 py-2 sm:px-3.5 sm:py-2.5 font-mono text-sm sm:text-sm text-foreground focus:outline-none"
                                spellCheck={false}
                              />
                            </div>
                            {variableError && (
                              <div className="flex items-start gap-1.5 text-xs sm:text-xs text-hard font-sans pt-0.5 break-words">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                <span className="break-words">{variableError}</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Inline Constraint Validation Warning Banner (D-26) */}
                    {activeConstraintError && (
                      <div className="mt-3 flex items-center gap-2 rounded-lg border border-hard/30 bg-hard/10 px-3.5 py-2.5 text-xs text-hard animate-in fade-in slide-in-from-top-1 select-none">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-hard" />
                        <span className="font-sans font-medium">{activeConstraintError}</span>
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

                      {activeTestCase.id.startsWith('custom-') && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomCase(activeTestCase.id)}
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

        {(activeTab === 'result' || activeTab === ('testresult' as any)) && (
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
                <h3 className="text-sm font-semibold text-foreground">No Execution Results Yet</h3>
                <p className="mt-1 max-w-sm text-xs text-muted">
                  Click Run or press <kbd className="rounded bg-background px-1.5 py-0.5 text-[10px] font-mono border border-border text-foreground">Ctrl+↵</kbd> to execute your code against test cases.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const { currentCode, runExecution } = useExecutionStore.getState();
                    runExecution(problem, currentCode, allTestCases, activeCaseIndex);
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
  </div>
);
}
