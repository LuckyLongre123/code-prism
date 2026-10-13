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
import { LinkedListNode } from './LinkedListNode';
import { CycleEdge } from './CycleEdge';
import { Eye, Terminal, CheckCircle2, Plus, Trash2, Code2 } from 'lucide-react';

interface LinkedListVisualizerProps {
  problem: ProblemDef;
}

type TabKey = 'visualizer' | 'testcases' | 'testresult';

const NODE_TYPES: NodeTypes = {
  linkedListNode: LinkedListNode,
};

const EDGE_TYPES: EdgeTypes = {
  cycleEdge: CycleEdge,
};

function VisualizerFlowCanvas({
  problem,
  activeTestCase,
}: {
  problem: ProblemDef;
  activeTestCase?: TestCase;
}) {
  const theme = useThemeStore((state) => state.theme);
  const { fitView } = useReactFlow();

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
  }, [activeTestCase, nodes, fitView]);

  const isDark = theme === 'dark';

  return (
    <div className="h-full w-full bg-background">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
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
  const [customTestCases, setCustomTestCases] = useState<TestCase[]>([]);
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);

  // Custom Test Case Form Inputs
  const [customInputJson, setCustomInputJson] = useState<string>('');
  const [customExpected, setCustomExpected] = useState<string>('');
  const [parseError, setParseError] = useState<string | null>(null);

  // Combined list of static + dynamically added custom test cases
  const allTestCases = useMemo<TestCase[]>(() => {
    return [...(problem?.testCases ?? []), ...customTestCases];
  }, [problem?.testCases, customTestCases]);

  const hasTestCases = allTestCases.length > 0;

  // Initialize placeholder for custom testcase form based on the problem's first testcase
  useEffect(() => {
    if (problem?.testCases?.[0]) {
      setCustomInputJson(JSON.stringify(problem.testCases[0].input, null, 2));
    } else {
      setCustomInputJson('{\n  "list": [1, 2, 3, 4],\n  "pos": -1\n}');
    }
  }, [problem]);

  if (!hasTestCases && !isCustomMode) {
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
          <button
            type="button"
            onClick={() => {
              setIsCustomMode(true);
              setActiveTab('testcases');
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-easy px-3 py-1.5 text-xs font-semibold text-background hover:bg-easy/90 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Custom Testcase</span>
          </button>
        </div>
      </div>
    );
  }

  const activeTestCase = allTestCases[activeCaseIndex] ?? allTestCases[0];

  const handleAddCustomCase = (e: React.FormEvent) => {
    e.preventDefault();
    setParseError(null);

    try {
      let parsed: unknown;
      try {
        parsed = JSON.parse(customInputJson.trim());
      } catch {
        throw new Error('Invalid JSON format. Please check your syntax (quotes, brackets).');
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let normalizedInput: any = parsed;

      // Convenience: if user entered a raw array e.g. [1, 2, 3] for a linked list problem expecting { list, pos }
      if (Array.isArray(parsed)) {
        if (problem.id === 'linked-list-cycle') {
          normalizedInput = { list: parsed, pos: -1 };
        } else {
          normalizedInput = { list: parsed };
        }
      }

      const caseNumber = customTestCases.length + 1;
      const newCase: TestCase = {
        id: `custom-${Date.now()}`,
        name: `Custom ${caseNumber}`,
        input: normalizedInput,
        expected: customExpected.trim() || 'Custom',
        explanation: 'User-provided custom test case',
      };

      const updated = [...customTestCases, newCase];
      setCustomTestCases(updated);
      setActiveCaseIndex(allTestCases.length); // point to new case
      setIsCustomMode(false);
      setActiveTab('visualizer'); // immediately show on canvas
    } catch (err: unknown) {
      if (err instanceof Error) {
        setParseError(err.message);
      } else {
        setParseError('Failed to parse input.');
      }
    }
  };

  const handleDeleteCustomCase = (caseId: string) => {
    const updated = customTestCases.filter((c) => c.id !== caseId);
    setCustomTestCases(updated);
    setActiveCaseIndex(0);
  };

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

        {/* Test Case Pill Selector & Custom Button */}
        <div className="flex items-center gap-1.5">
          {allTestCases.map((tc, idx) => {
            const isCustom = tc.id.startsWith('custom-');
            return (
              <button
                key={tc.id ?? idx}
                type="button"
                onClick={() => {
                  setActiveCaseIndex(idx);
                  setIsCustomMode(false);
                }}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition-all ${
                  activeCaseIndex === idx && !isCustomMode
                    ? 'bg-easy/20 text-easy border border-easy/40 font-semibold shadow-xs'
                    : 'bg-background border border-border text-muted hover:text-foreground hover:bg-panel-hover'
                }`}
              >
                {isCustom ? tc.name : `Case ${idx + 1}`}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setIsCustomMode(true);
              setActiveTab('testcases');
            }}
            className={`flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium transition-all ${
              isCustomMode
                ? 'bg-easy/20 text-easy border border-easy/40 font-semibold shadow-xs'
                : 'bg-background border border-dashed border-border text-muted hover:text-foreground hover:bg-panel-hover'
            }`}
            title="Create Custom Testcase"
          >
            <Plus className="h-3 w-3" />
            <span>Custom</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'visualizer' && (
          <ReactFlowProvider>
            <VisualizerFlowCanvas
              problem={problem}
              activeTestCase={activeTestCase}
            />
          </ReactFlowProvider>
        )}

        {activeTab === 'testcases' && (
          <div className="h-full overflow-y-auto p-4 text-xs font-mono text-foreground space-y-4">
            {isCustomMode ? (
              /* Custom Testcase Form */
              <form onSubmit={handleAddCustomCase} className="space-y-4 font-sans">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Code2 className="h-4 w-4 text-easy" />
                    <h3 className="text-sm font-semibold text-foreground">Add Custom Testcase</h3>
                  </div>
                  {allTestCases.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setIsCustomMode(false)}
                      className="text-xs text-muted hover:text-foreground"
                    >
                      Back to Cases
                    </button>
                  )}
                </div>

                <div className="rounded-md border border-border bg-background p-3 space-y-3 font-mono text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-muted font-sans mb-1">
                      Input JSON:
                    </label>
                    <textarea
                      value={customInputJson}
                      onChange={(e) => {
                        setCustomInputJson(e.target.value);
                        setParseError(null);
                      }}
                      rows={6}
                      className="w-full rounded border border-border bg-panel p-2.5 font-mono text-xs text-foreground focus:border-easy focus:outline-none"
                      placeholder='{\n  "list": [1, 2, 3, 4],\n  "pos": 1\n}'
                    />
                    <p className="mt-1 text-[11px] text-muted font-sans">
                      Tip: For linked lists, you can enter an object like{' '}
                      <code className="text-foreground">{`{"list": [3, 2, 0, -4], "pos": 1}`}</code> or a raw array like <code className="text-foreground">[1, 2, 3]</code>.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-muted font-sans mb-1">
                      Expected Output (optional):
                    </label>
                    <input
                      type="text"
                      value={customExpected}
                      onChange={(e) => setCustomExpected(e.target.value)}
                      placeholder='true or [1, 2, 3]'
                      className="w-full rounded border border-border bg-panel px-2.5 py-1.5 font-mono text-xs text-foreground focus:border-easy focus:outline-none"
                    />
                  </div>

                  {parseError && (
                    <div className="rounded border border-hard/30 bg-hard/10 p-2 text-xs text-hard font-sans">
                      {parseError}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-md bg-easy px-3 py-1.5 text-xs font-semibold text-background hover:bg-easy/90 transition-colors shadow-sm"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add &amp; Visualize</span>
                  </button>
                  {allTestCases.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setIsCustomMode(false)}
                      className="rounded-md border border-border bg-panel px-3 py-1.5 text-xs font-medium text-muted hover:text-foreground transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            ) : (
              /* Viewing Active Testcase */
              activeTestCase && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between font-sans">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {activeTestCase.name}
                      </span>
                      {activeTestCase.id.startsWith('custom-') && (
                        <span className="rounded bg-easy/20 px-1.5 py-0.5 text-[10px] font-semibold text-easy">
                          Custom
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {activeTestCase.id.startsWith('custom-') && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomCase(activeTestCase.id)}
                          className="flex items-center gap-1 rounded border border-hard/30 bg-hard/10 px-2 py-1 text-[11px] font-medium text-hard hover:bg-hard/20 transition-colors"
                          title="Delete this custom testcase"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsCustomMode(true)}
                        className="flex items-center gap-1 rounded border border-border bg-panel-border px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-panel-hover transition-colors"
                      >
                        <Plus className="h-3 w-3" />
                        <span>New Custom Case</span>
                      </button>
                    </div>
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
                    Switch cases using the pills in the toolbar above to immediately inspect that case&apos;s linked list on the canvas.
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
