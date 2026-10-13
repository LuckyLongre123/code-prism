'use client';

import React from 'react';
import { ProblemDef } from '@/types';
import { GitFork, Network, Layers, Table2 } from 'lucide-react';

import { LinkedListVisualizer } from './LinkedListVisualizer';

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
      return <LinkedListVisualizer problem={problem} />;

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
