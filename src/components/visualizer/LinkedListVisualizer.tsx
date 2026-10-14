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
import { useWorkspacePanels } from '../workspace/WorkspacePanelContext';
import { LinkedListNode } from './LinkedListNode';
import { CycleEdge } from './CycleEdge';
import {
  Eye,
  Terminal,
  CheckSquare,
  Plus,
  Trash2,
  Code,
  HelpCircle,
  Maximize2,
  Minimize2,
  ChevronUp,
  ChevronDown,
  AlertTriangle,
  AlertCircle,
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

  const { nodes, edges, truncated } = useMemo(() => {
    if (!activeTestCase) {
      return { nodes: [], edges: [], truncated: false };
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
    <div className="relative h-full w-full bg-background">
      {/* Visualized up to 20 nodes only warning banner */}
      {truncated && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 rounded-md bg-amber-500/10 border border-amber-500/30 px-3.5 py-1.5 text-xs font-medium text-amber-500 shadow-sm backdrop-blur">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>Visualized up to 20 nodes only</span>
        </div>
      )}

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
  const [isSourceMode, setIsSourceMode] = useState<boolean>(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);

  // Overrides for editing inputs
  const [testCaseInputOverrides, setTestCaseInputOverrides] = useState<Record<string, unknown>>({});
  const [variableTextOverrides, setVariableTextOverrides] = useState<Record<string, Record<string, string>>>({});
  const [validationErrors, setValidationErrors] = useState<Record<string, Record<string, string>>>({});

  // Workspace Panel Resizing Controls
  const {
    isVisualizerMaximized,
    isVisualizerCollapsed,
    toggleVisualizerMaximize,
    toggleVisualizerCollapse,
  } = useWorkspacePanels();

  // Combined list of static + dynamically added custom test cases
  const allTestCases = useMemo<TestCase[]>(() => {
    return [...(problem?.testCases ?? []), ...customTestCases];
  }, [problem?.testCases, customTestCases]);

  const hasTestCases = allTestCases.length > 0;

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

    setTestCaseInputOverrides((prev) => ({
      ...prev,
      [caseId]: currentObj,
    }));
  };

  /**
   * Streamlined Custom Testcase Addition:
   * Duplicates active case (or default template) directly into a new Case X tab.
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
    const newCase: TestCase = {
      id: newCaseId,
      name: `Case ${newCaseIndex + 1}`,
      input: duplicatedInput,
      expected: activeTestCase?.expected ?? 'Custom',
      explanation: 'User custom test case',
    };

    setCustomTestCases((prev) => [...prev, newCase]);
    setActiveCaseIndex(newCaseIndex);
    setActiveTab('testcases');
  };

  const handleDeleteCustomCase = (caseId: string) => {
    setCustomTestCases((prev) => prev.filter((c) => c.id !== caseId));
    setVariableTextOverrides((prev) => {
      const copy = { ...prev };
      delete copy[caseId];
      return copy;
    });
    setTestCaseInputOverrides((prev) => {
      const copy = { ...prev };
      delete copy[caseId];
      return copy;
    });
    setValidationErrors((prev) => {
      const copy = { ...prev };
      delete copy[caseId];
      return copy;
    });
    setActiveCaseIndex((prev) => Math.max(0, prev - 1));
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
    <div className="flex h-full flex-col bg-panel">
      {/* Top Header Tabs matching LeetCode Panel Tabs */}
      <div className="flex h-10 items-center justify-between border-b border-border bg-panel px-3 select-none">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('visualizer')}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === 'visualizer'
                ? 'border-easy text-foreground font-semibold'
                : 'border-transparent text-muted hover:text-foreground'
            }`}
          >
            <Eye className="h-4 w-4" />
            <span>Visualizer</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('testcases')}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === 'testcases'
                ? 'border-easy text-foreground font-semibold'
                : 'border-transparent text-muted hover:text-foreground'
            }`}
          >
            <CheckSquare className="h-4 w-4 text-[#2cbb5d]" />
            <span>Testcase</span>
          </button>

          <button
            type="button"
            disabled
            className="flex cursor-not-allowed items-center gap-1.5 border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted/50"
            title="Execution results active in Phase 3"
          >
            <Terminal className="h-4 w-4" />
            <span>Test Result</span>
            <span className="rounded bg-panel-border px-1.5 py-0.2 text-[9px] font-normal text-muted">v2</span>
          </button>
        </div>

        {/* Right Action Icons matching LeetCode Header with Functional Controls */}
        <div className="flex items-center gap-2 text-muted">
          {activeTab === 'visualizer' && (
            <span className="text-xs text-muted hidden sm:inline-block mr-1 font-mono">
              {activeTestCase ? (activeTestCase.id.startsWith('custom-') ? activeTestCase.name : `Case ${activeCaseIndex + 1}`) : ''}
            </span>
          )}
          <button
            type="button"
            onClick={toggleVisualizerMaximize}
            className="rounded p-1 hover:bg-panel-hover hover:text-foreground transition-colors"
            title={isVisualizerMaximized ? 'Restore panel size' : 'Maximize panel'}
          >
            {isVisualizerMaximized ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={toggleVisualizerCollapse}
            className="rounded p-1 hover:bg-panel-hover hover:text-foreground transition-colors"
            title={isVisualizerCollapsed ? 'Expand panel' : 'Collapse panel'}
          >
            {isVisualizerCollapsed ? (
              <ChevronDown className="h-4.5 w-4.5" />
            ) : (
              <ChevronUp className="h-4.5 w-4.5" />
            )}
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
          <div className="flex h-full flex-col overflow-y-auto p-4 text-sm font-mono text-foreground">
            {isSourceMode ? (
              /* Raw Source Text View with Line Numbers */
              <div className="flex flex-1 flex-col justify-between">
                <div className="flex-1 flex flex-col rounded-lg border border-border/80 bg-black/25 dark:bg-[#1A1A1A] p-3.5 font-mono text-sm overflow-hidden max-w-2xl min-h-[160px]">
                  <div className="flex-1 flex overflow-y-auto">
                    {/* Line Numbers Gutter */}
                    <div className="pr-3 pl-1 select-none text-right font-mono text-sm text-muted/50 border-r border-border/40">
                      {rawSourceLines.map((_, i) => (
                        <div key={i} className="leading-6">
                          {i + 1}
                        </div>
                      ))}
                    </div>

                    {/* Raw Content Lines */}
                    <div className="flex-1 pl-3 font-mono text-sm text-foreground select-text">
                      {rawSourceLines.map((line, i) => (
                        <div key={i} className="leading-6 whitespace-pre font-mono">
                          {line}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footer with Source button in Active State */}
                <div className="mt-8 flex items-center justify-between text-sm text-muted font-sans select-none">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsSourceMode(false)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-panel-border border border-border px-2.5 py-1 text-sm text-foreground font-semibold hover:bg-panel-hover transition-colors shadow-2xs"
                      title="Return to GUI Case view"
                    >
                      <Code className="h-4 w-4 text-easy" />
                      <span>Source</span>
                      <span className="rounded bg-easy/20 text-easy px-1 py-0.2 text-[10px] font-mono">ON</span>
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
                <div className="flex items-center gap-2 mb-4 font-sans select-none flex-wrap">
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
                          className={`inline-flex items-center rounded-lg px-3.5 py-1.5 text-sm font-medium transition-all ${
                            isActive
                              ? 'bg-[#323232] text-foreground shadow-xs'
                              : 'text-muted hover:text-foreground hover:bg-panel-hover'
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
                              className="ml-2 inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-hard/20 hover:text-hard text-muted text-xs leading-none transition-colors"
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
                    className="rounded-lg px-3 py-1.5 text-sm font-medium transition-all flex items-center justify-center text-muted hover:text-foreground hover:bg-panel-hover"
                    title="Add Custom Testcase (Duplicates active case)"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {/* LeetCode Strict Layout: Variable Rows */}
                {activeTestCase && (
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="space-y-4 max-w-2xl">
                      {variables.map((variable, idx) => {
                        const variableError = validationErrors[activeTestCase.id]?.[variable.key];
                        return (
                          <div key={variable.key} className="space-y-1.5">
                            <label className="block text-[13px] font-mono text-muted dark:text-[#8a8a8a] select-none">
                              {variable.name}
                            </label>
                            <div
                              className={`w-full rounded-lg bg-black/25 dark:bg-[#1A1A1A] border transition-all ${
                                variableError
                                  ? 'border-hard ring-1 ring-hard/30'
                                  : focusedIndex === idx
                                    ? 'border-lc-blue ring-1 ring-lc-blue/30'
                                    : 'border-border/60 hover:border-border'
                              }`}
                            >
                              <input
                                type="text"
                                value={getVariableValue(activeTestCase.id, variable.key, variable.value)}
                                onFocus={() => setFocusedIndex(idx)}
                                onChange={(e) => handleVariableChange(activeTestCase.id, variable.key, e.target.value)}
                                className="w-full bg-transparent px-3.5 py-2.5 font-mono text-sm text-foreground focus:outline-none"
                                spellCheck={false}
                              />
                            </div>
                            {variableError && (
                              <div className="flex items-center gap-1.5 text-xs text-hard font-sans pt-0.5">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                <span>{variableError}</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* LeetCode Footer: </> Source (?) */}
                    <div className="mt-8 flex items-center justify-between text-sm text-muted font-sans select-none">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setIsSourceMode(true)}
                          className="inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-sm text-muted hover:text-foreground hover:bg-panel-hover transition-colors"
                          title="Toggle raw source test cases"
                        >
                          <Code className="h-4 w-4" />
                          <span>Source</span>
                        </button>
                        <span
                          className="inline-flex cursor-help items-center text-muted/70 hover:text-foreground"
                          title="Standard problem testcase inputs and visualizer configurations."
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                        </span>
                      </div>

                      {activeTestCase.id.startsWith('custom-') && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomCase(activeTestCase.id)}
                          className="flex items-center gap-1 text-xs text-hard/80 hover:text-hard transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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
      </div>
    </div>
  );
}
