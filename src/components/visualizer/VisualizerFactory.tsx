'use client';

import React from 'react';
import { ProblemDef, Frame } from '@/types';
import { LinkedListVisualizer } from './LinkedListVisualizer';
import { ImplicitGraphVisualizer } from './ImplicitGraphVisualizer';
import { ArrayVisualizer } from './ArrayVisualizer';
import { TreeVisualizer } from './TreeVisualizer';
import { CodeOnlyVisualizer } from './CodeOnlyVisualizer';
import { useExecutionStore } from '@/lib/store/execution-store';

export interface VisualizerFactoryProps {
  problem: ProblemDef;
  frame?: Frame;
}

/**
 * Universal Visualizer Factory
 * Decouples problem visualization from hardcoded data structure components.
 * Dynamically mounts the appropriate canvas engine based on DB visualizerInstructions.type.
 */
export function VisualizerFactory({ problem }: VisualizerFactoryProps) {
  // Read instructions from engineConfig, visualizerConfig, or problemDef fallback
  const instructions =
    (problem as any).visualizerConfig ??
    (problem as any).engineConfig?.visualizerInstructions ??
    (problem as any).visualizerInstructions;

  const visualizerType: string =
    instructions?.type ??
    problem.visualizerType ??
    'linked-list';

  switch (visualizerType) {
    case 'implicit-graph':
      return <ImplicitGraphVisualizer problem={problem} />;

    case 'linked-list':
    case 'mutation':
    case 'implicit-array':
      return <LinkedListVisualizer problem={problem} />;

    case 'array-1d':
    case '1d-array':
    case 'array':
      return <ArrayVisualizer problem={problem} />;

    case 'tree-hierarchy':
    case 'binary-tree':
    case 'tree':
      return <TreeVisualizer problem={problem} />;

    case 'matrix-2d':
    case 'graph-network':
    case 'stack-recursion':
    case 'code-only':
    default:
      return <CodeOnlyVisualizer problem={problem} />;
  }
}
