'use client';

import React from 'react';
import { ProblemDef } from '@/types';
import { Code2, GitFork, Network, Layers, Table2 } from 'lucide-react';

interface VisualizerMountProps {
  problem: ProblemDef;
}

/**
 * Generic Visualizer Mounting Abstraction.
 * Decouples the workspace shell from specific data structures (LinkedList, Tree, Graph, DP, etc.).
 * In Phase 2, this dynamically mounts the React Flow canvas for linked lists or future data structure visualizers.
 */
export function VisualizerMount({ problem }: VisualizerMountProps) {
  const { visualizerType } = problem;

  switch (visualizerType) {
    case 'linked-list':
    case 'mutation':
    case 'implicit-array':
      return <LinkedListVisualizerStub problem={problem} />;

    case 'tree':
      return <TreeVisualizerStub problem={problem} />;

    case 'graph':
      return <GraphVisualizerStub problem={problem} />;

    case 'array':
    case 'dp-table':
      return <TabularVisualizerStub problem={problem} />;

    default:
      return <GenericVisualizerStub problem={problem} />;
  }
}

function LinkedListVisualizerStub({ problem }: { problem: ProblemDef }) {
  return (
    <div className="overflow-hidden rounded-lg bg-panel border border-border">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border bg-panel px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-medium text-muted">
          <Code2 className="h-4 w-4 text-easy" />
          <span>Code Template Preview</span>
        </div>
        <span className="rounded bg-panel-border px-2 py-0.5 text-[10px] font-medium text-muted">
          TypeScript
        </span>
      </div>

      {/* Code display */}
      <pre className="overflow-x-auto bg-background p-4 font-mono text-xs leading-relaxed text-foreground">
        <code>{problem.starterCode}</code>
      </pre>

      {/* Phase 2 mounting banner */}
      <div className="border-t border-border bg-panel p-4 text-center">
        <p className="text-xs font-medium text-easy">
          ⚡ Phase 2 Foundation Ready ({problem.dataStructureCategory})
        </p>
        <p className="mt-1 text-[11px] text-muted">
          The Monaco Editor and React Flow Canvas visualizer will mount here in Phase 2.
        </p>
      </div>
    </div>
  );
}

function TreeVisualizerStub({ problem }: { problem: ProblemDef }) {
  return (
    <div className="overflow-hidden rounded-lg bg-panel border border-border p-8 text-center">
      <Network className="mx-auto h-8 w-8 text-medium" />
      <h3 className="mt-3 text-sm font-semibold text-foreground">Tree Visualizer Mount</h3>
      <p className="mt-1 text-xs text-muted">
        Dynamic binary tree visualizer adapter for {problem.title}
      </p>
    </div>
  );
}

function GraphVisualizerStub({ problem }: { problem: ProblemDef }) {
  return (
    <div className="overflow-hidden rounded-lg bg-panel border border-border p-8 text-center">
      <GitFork className="mx-auto h-8 w-8 text-[#0A84FF]" />
      <h3 className="mt-3 text-sm font-semibold text-foreground">Graph Visualizer Mount</h3>
      <p className="mt-1 text-xs text-muted">
        Node & edge graph visualizer adapter for {problem.title}
      </p>
    </div>
  );
}

function TabularVisualizerStub({ problem }: { problem: ProblemDef }) {
  return (
    <div className="overflow-hidden rounded-lg bg-panel border border-border p-8 text-center">
      <Table2 className="mx-auto h-8 w-8 text-easy" />
      <h3 className="mt-3 text-sm font-semibold text-foreground">Array / DP Table Mount</h3>
      <p className="mt-1 text-xs text-muted">
        Linear / tabular state visualizer adapter for {problem.title}
      </p>
    </div>
  );
}

function GenericVisualizerStub({ problem }: { problem: ProblemDef }) {
  return (
    <div className="overflow-hidden rounded-lg bg-panel border border-border p-8 text-center">
      <Layers className="mx-auto h-8 w-8 text-muted" />
      <h3 className="mt-3 text-sm font-semibold text-foreground">Generic Visualizer Mount</h3>
      <p className="mt-1 text-xs text-muted">{problem.title}</p>
    </div>
  );
}
