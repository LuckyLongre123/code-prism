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
import {
  Eye,
  Terminal,
  CheckSquare,
  Plus,
  Trash2,
  Code2,
  Code,
  HelpCircle,
  Maximize2,
  ChevronUp,
} from 'lucide-react';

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
  const [isSourceMode, setIsSourceMode] = useState<boolean>(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);

  // Overrides for editing inputs
  const [testCaseInputOverrides, setTestCaseInputOverrides] = useState<Record<string, unknown>>({});
  const [variableTextOverrides, setVariableTextOverrides] = useState<Record<string, Record<string, string>>>({});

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

  const activeTestCase = useMemo(() => {
    const baseCase = allTestCases[activeCaseIndex] ?? allTestCases[0];
    if (!baseCase) return undefined;
    if (testCaseInputOverrides[baseCase.id]) {
      return {
        ...baseCase,
        input: testCaseInputOverrides[baseCase.id],
      };
    }
    return baseCase;
  }, [allTestCases, activeCaseIndex, testCaseInputOverrides]);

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

    try {
      let parsedVal: unknown;
      const trimmed = val.trim();
      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        parsedVal = JSON.parse(trimmed);
      } else if (!isNaN(Number(trimmed)) && trimmed !== '') {
        parsedVal = Number(trimmed);
      } else {
        parsedVal = val;
      }

      const currentBaseInput = activeTestCase?.input;
      const currentObj =
        typeof currentBaseInput === 'object' && currentBaseInput !== null
          ? { ...(currentBaseInput as Record<string, unknown>) }
          : {};
      currentObj[key] = parsedVal;

      setTestCaseInputOverrides((prev) => ({
        ...prev,
        [caseId]: currentObj,
      }));
    } catch {
      // In-progress typing, wait for valid format
    }
  };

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
      setActiveCaseIndex(allTestCases.length);
      setIsCustomMode(false);
      setActiveTab('visualizer');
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
      {/* Top Header Tabs matching LeetCode Panel Tabs */}
      <div className="flex h-10 items-center justify-between border-b border-border bg-panel px-3 select-none">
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
            <CheckSquare className="h-3.5 w-3.5 text-[#2cbb5d]" />
            <span>Testcase</span>
          </button>

          <button
            type="button"
            disabled
            className="flex cursor-not-allowed items-center gap-1.5 border-b-2 border-transparent px-3 py-2 text-xs font-medium text-muted/50"
            title="Execution results active in Phase 3"
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>Test Result</span>
            <span className="rounded bg-panel-border px-1.5 py-0.2 text-[9px] font-normal text-muted">v2</span>
          </button>
        </div>

        {/* Right Action Icons matching LeetCode Header */}
        <div className="flex items-center gap-2 text-muted">
          {activeTab === 'visualizer' && (
            <span className="text-[11px] text-muted hidden sm:inline-block mr-1 font-mono">
              {activeTestCase ? (activeTestCase.id.startsWith('custom-') ? activeTestCase.name : `Case ${activeCaseIndex + 1}`) : ''}
            </span>
          )}
          <button
            type="button"
            className="rounded p-1 hover:bg-panel-hover hover:text-foreground transition-colors"
            title="Maximize panel"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className="rounded p-1 hover:bg-panel-hover hover:text-foreground transition-colors"
            title="Collapse panel"
          >
            <ChevronUp className="h-4 w-4" />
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
          <div className="flex h-full flex-col overflow-y-auto p-4 text-xs font-mono text-foreground">
            {isSourceMode ? (
              /* Raw Source Text View with Line Numbers */
              <div className="flex flex-1 flex-col justify-between">
                <div className="flex-1 flex flex-col rounded-lg border border-border/80 bg-black/25 dark:bg-[#1A1A1A] p-3 font-mono text-xs overflow-hidden max-w-2xl min-h-[160px]">
                  <div className="flex-1 flex overflow-y-auto">
                    {/* Line Numbers Gutter */}
                    <div className="pr-3 pl-1 select-none text-right font-mono text-xs text-muted/50 border-r border-border/40">
                      {rawSourceLines.map((_, i) => (
                        <div key={i} className="leading-6">
                          {i + 1}
                        </div>
                      ))}
                    </div>

                    {/* Raw Content Lines */}
                    <div className="flex-1 pl-3 font-mono text-xs text-foreground select-text">
                      {rawSourceLines.map((line, i) => (
                        <div key={i} className="leading-6 whitespace-pre font-mono">
                          {line}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footer with Source button in Active State */}
                <div className="mt-8 flex items-center justify-between text-xs text-muted font-sans select-none">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsSourceMode(false)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-panel-border border border-border px-2.5 py-1 text-xs text-foreground font-semibold hover:bg-panel-hover transition-colors shadow-2xs"
                      title="Return to GUI Case view"
                    >
                      <Code className="h-3.5 w-3.5 text-easy" />
                      <span>Source</span>
                      <span className="rounded bg-easy/20 text-easy px-1 py-0.2 text-[9px] font-mono">ON</span>
                    </button>
                    <span
                      className="inline-flex cursor-help items-center text-muted/70 hover:text-foreground"
                      title="Raw plain-text format of current test cases stacked vertically."
                    >
                      <HelpCircle className="h-3 w-3" />
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              /* GUI Mode (Case Pills + Inputs) */
              <>
                {/* Case Selector Pills (Case 1, Case 2, Case 3, +) */}
                <div className="flex items-center gap-2 mb-4 font-sans select-none">
                  {allTestCases.map((tc, idx) => {
                    const isCustom = tc.id.startsWith('custom-');
                    const isActive = activeCaseIndex === idx && !isCustomMode;
                    return (
                      <div key={tc.id ?? idx} className="relative group">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCaseIndex(idx);
                            setIsCustomMode(false);
                          }}
                          className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
                            isActive
                              ? 'bg-[#323232] text-foreground shadow-xs'
                              : 'text-muted hover:text-foreground hover:bg-panel-hover'
                          }`}
                        >
                          {isCustom ? tc.name : `Case ${idx + 1}`}
                        </button>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCustomCase(tc.id);
                            }}
                            className="absolute -top-1 -right-1 hidden group-hover:flex h-4 w-4 items-center justify-center rounded-full bg-hard text-background hover:bg-hard/80 text-[10px]"
                            title="Delete custom testcase"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomMode(true);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all flex items-center justify-center ${
                      isCustomMode
                        ? 'bg-[#323232] text-foreground shadow-xs'
                        : 'text-muted hover:text-foreground hover:bg-panel-hover'
                    }`}
                    title="Add Custom Testcase"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {isCustomMode ? (
                  /* Custom Testcase Form */
                  <form onSubmit={handleAddCustomCase} className="space-y-4 font-sans max-w-xl">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Code2 className="h-4 w-4 text-lc-blue" />
                        <h3 className="text-sm font-semibold text-foreground">Add Custom Testcase</h3>
                      </div>
                      {allTestCases.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setIsCustomMode(false)}
                          className="text-xs text-muted hover:text-foreground"
                        >
                          Cancel
                        </button>
                      )}
                    </div>

                    <div className="rounded-lg border border-border/80 bg-black/25 dark:bg-[#1A1A1A] p-3.5 space-y-3 font-mono text-xs">
                      <div>
                        <label className="block text-[11px] font-semibold text-muted font-sans mb-1.5">
                          Input (Array or JSON):
                        </label>
                        <textarea
                          value={customInputJson}
                          onChange={(e) => {
                            setCustomInputJson(e.target.value);
                            setParseError(null);
                          }}
                          rows={4}
                          className="w-full rounded-md border border-border/60 bg-panel p-2.5 font-mono text-xs text-foreground focus:border-lc-blue focus:ring-1 focus:ring-lc-blue/30 focus:outline-none"
                          placeholder='[3, 2, 0, -4] or {"list": [3, 2, 0, -4], "pos": 1}'
                        />
                        <p className="mt-1 text-[11px] text-muted font-sans">
                          Tip: Enter a raw array like <code className="text-foreground">[1, 2, 3]</code> or an object like <code className="text-foreground">{`{"list": [3, 2, 0, -4], "pos": 1}`}</code>.
                        </p>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-muted font-sans mb-1.5">
                          Expected Output (optional):
                        </label>
                        <input
                          type="text"
                          value={customExpected}
                          onChange={(e) => setCustomExpected(e.target.value)}
                          placeholder='true or [1, 2, 3]'
                          className="w-full rounded-md border border-border/60 bg-panel px-2.5 py-1.5 font-mono text-xs text-foreground focus:border-lc-blue focus:ring-1 focus:ring-lc-blue/30 focus:outline-none"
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
                        className="inline-flex items-center gap-1.5 rounded-lg bg-lc-blue px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-lc-blue-hover transition-colors shadow-sm"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add &amp; Visualize</span>
                      </button>
                      {allTestCases.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setIsCustomMode(false)}
                          className="rounded-lg border border-border bg-panel px-3.5 py-1.5 text-xs font-medium text-muted hover:text-foreground transition-colors"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                ) : (
                  /* LeetCode Strict Layout: Variable Rows */
                  activeTestCase && (
                    <div className="flex flex-1 flex-col justify-between">
                      <div className="space-y-4 max-w-2xl">
                        {variables.map((variable, idx) => (
                          <div key={variable.key} className="space-y-1.5">
                            <label className="block text-xs font-mono text-muted dark:text-[#8a8a8a] select-none">
                              {variable.name}
                            </label>
                            <div
                              className={`w-full rounded-lg bg-black/25 dark:bg-[#1A1A1A] border transition-all ${
                                focusedIndex === idx
                                  ? 'border-lc-blue ring-1 ring-lc-blue/30'
                                  : 'border-border/60 hover:border-border'
                              }`}
                            >
                              <input
                                type="text"
                                value={getVariableValue(activeTestCase.id, variable.key, variable.value)}
                                onFocus={() => setFocusedIndex(idx)}
                                onChange={(e) => handleVariableChange(activeTestCase.id, variable.key, e.target.value)}
                                className="w-full bg-transparent px-3.5 py-2.5 font-mono text-xs text-foreground focus:outline-none"
                                spellCheck={false}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* LeetCode Footer: </> Source (?) */}
                      <div className="mt-8 flex items-center justify-between text-xs text-muted font-sans select-none">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setIsSourceMode(true)}
                            className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs text-muted hover:text-foreground hover:bg-panel-hover transition-colors"
                            title="Toggle raw source test cases"
                          >
                            <Code className="h-3.5 w-3.5" />
                            <span>Source</span>
                          </button>
                          <span
                            className="inline-flex cursor-help items-center text-muted/70 hover:text-foreground"
                            title="Standard problem testcase inputs and visualizer configurations."
                          >
                            <HelpCircle className="h-3 w-3" />
                          </span>
                        </div>

                        {activeTestCase.id.startsWith('custom-') && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomCase(activeTestCase.id)}
                            className="flex items-center gap-1 text-[11px] text-hard/80 hover:text-hard transition-colors"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Delete Custom Case</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
