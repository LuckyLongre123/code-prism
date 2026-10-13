'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  ReactFlowProvider,
  useReactFlow,
  NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { ProblemDef } from '@/types';
import { useThemeStore } from '@/lib/store/theme-store';
import { computeInitialGraph } from '@/lib/graph/layout';
import { LinkedListNode } from './LinkedListNode';
import { Eye, Terminal, CheckCircle2 } from 'lucide-react';

interface LinkedListVisualizerProps {
  problem: ProblemDef;
}

type TabKey = 'visualizer' | 'testcases' | 'testresult';

const NODE_TYPES: NodeTypes = {
  linkedListNode: LinkedListNode,
};

function VisualizerFlowCanvas({
  problem,
  activeCaseIndex,
}: {
  problem: ProblemDef;
  activeCaseIndex: number;
}) {
  const theme = useThemeStore((state) => state.theme);
  const { fitView } = useReactFlow();

  const activeTestCase = problem.testCases?.[activeCaseIndex] ?? problem.testCases?.[0];

  const { nodes, edges } = useMemo(() => {
    if (!activeTestCase) {
      return { nodes: [], edges: [] };
    }
    return computeInitialGraph(problem, activeTestCase);
  }, [problem, activeTestCase]);

  // Re-fit view smoothly whenever test case or graph changes
  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: 0.2, duration: 250 });
    }, 50);
    return () => clearTimeout(timer);
  }, [activeCaseIndex, nodes, fitView]);

  const isDark = theme === 'dark';

  return (
    <div className="h-full w-full bg-background">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        fitView
        minZoom={0.2}
        maxZoom={2}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={true}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          color={isDark ? '#303030' : '#E5E5E5'}
          gap={16}
          size={1}
        />
        <Controls
          showInteractive={false}
          className="!bg-panel !border-border !fill-foreground !shadow-md [&>button]:!bg-panel [&>button]:!border-border [&>button]:!fill-foreground [&>button:hover]:!bg-panel-hover"
        />
      </ReactFlow>
    </div>
  );
}

export function LinkedListVisualizer({ problem }: LinkedListVisualizerProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('visualizer');
  const [activeCaseIndex, setActiveCaseIndex] = useState<number>(0);

  const hasTestCases = Boolean(problem?.testCases && problem.testCases.length > 0);

  if (!hasTestCases) {
    return (
      <div className="flex h-full flex-col bg-panel">
        <div className="flex h-10 items-center border-b border-border bg-panel px-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Eye className="h-3.5 w-3.5 text-muted" />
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
        </div>
      </div>
    );
  }

  const activeTestCase = problem.testCases[activeCaseIndex] ?? problem.testCases[0];

  return (
    <div className="flex h-full flex-col bg-panel">
      {/* Top Header Tabs */}
      <div className="flex h-10 items-center justify-between border-b border-border bg-panel px-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('visualizer')}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
              activeTab === 'visualizer'
                ? 'border-easy text-foreground font-semibold'
                : 'border-transparent text-muted hover:text-foreground'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Visualizer</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('testcases')}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
              activeTab === 'testcases'
                ? 'border-easy text-foreground font-semibold'
                : 'border-transparent text-muted hover:text-foreground'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>Testcases</span>
          </button>

          <button
            type="button"
            disabled
            className="flex cursor-not-allowed items-center gap-1.5 border-b-2 border-transparent px-3 py-2 text-xs font-medium text-muted/50"
            title="Execution results active in Phase 3"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Test Result</span>
            <span className="rounded bg-panel-border px-1.5 py-0.2 text-[9px] font-normal text-muted">v2</span>
          </button>
        </div>

        {/* Test Case Pill Selector (Visible when test cases are available) */}
        {problem.testCases && problem.testCases.length > 0 && (
          <div className="flex items-center gap-1.5">
            {problem.testCases.map((tc, idx) => (
              <button
                key={tc.id ?? idx}
                type="button"
                onClick={() => setActiveCaseIndex(idx)}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition-all ${
                  activeCaseIndex === idx
                    ? 'bg-easy/20 text-easy border border-easy/40 font-semibold shadow-xs'
                    : 'bg-background border border-border text-muted hover:text-foreground hover:bg-panel-hover'
                }`}
              >
                Case {idx + 1}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'visualizer' && (
          <ReactFlowProvider>
            <VisualizerFlowCanvas
              problem={problem}
              activeCaseIndex={activeCaseIndex}
            />
          </ReactFlowProvider>
        )}

        {activeTab === 'testcases' && activeTestCase && (
          <div className="h-full overflow-y-auto p-4 text-xs font-mono text-foreground space-y-4">
            <div className="text-sm font-semibold text-foreground font-sans">
              {activeTestCase.name}
            </div>

            <div className="rounded-md border border-border bg-background p-3.5 space-y-2">
              <div>
                <span className="text-muted">Input: </span>
                <span className="text-foreground">
                  {JSON.stringify(activeTestCase.input)}
                </span>
              </div>
              <div>
                <span className="text-muted">Expected: </span>
                <span className="text-foreground">
                  {JSON.stringify(activeTestCase.expected)}
                </span>
              </div>
              {activeTestCase.explanation && (
                <div className="text-muted pt-1">
                  <span className="text-muted-fg font-sans font-semibold">Explanation: </span>
                  <span className="font-sans">{activeTestCase.explanation}</span>
                </div>
              )}
            </div>

            <div className="text-muted text-[11px] font-sans">
              Switch cases using the pills in the toolbar above to immediately inspect that case&apos;s initial linked list.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
