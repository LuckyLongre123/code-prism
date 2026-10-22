import { describe, it, expect } from 'bun:test';
import React from 'react';
import { VisualizerFactory } from '../VisualizerFactory';
import { ProblemDef } from '@/types';

describe('Universal VisualizerFactory Routing', () => {
  const baseProblem: ProblemDef = {
    id: 'test-problem',
    title: 'Test Problem',
    difficulty: 'Easy',
    category: 'Array' as any,
    dataStructureCategory: 'Array',
    visualizerType: 'linked-list',
    description: 'test',
    examples: [],
    constraints: [],
    starterCode: '',
    testCases: [],
    buildInput: () => ({ type: 'explicit', head: null }),
    validate: () => ({ passed: true }),
  };

  it('routes to linked-list when type is linked-list', () => {
    const problem = {
      ...baseProblem,
      engineConfig: {
        visualizerInstructions: { type: 'linked-list' },
      },
    } as any;

    const element = VisualizerFactory({ problem });
    expect(element).toBeDefined();
    expect(element.type.name).toBe('LinkedListVisualizer');
  });

  it('routes to 1d-array when type is 1d-array', () => {
    const problem = {
      ...baseProblem,
      engineConfig: {
        visualizerInstructions: { type: '1d-array' },
      },
    } as any;

    const element = VisualizerFactory({ problem });
    expect(element).toBeDefined();
    expect(element.type.name).toBe('ArrayVisualizer');
  });

  it('routes to binary-tree when type is binary-tree', () => {
    const problem = {
      ...baseProblem,
      engineConfig: {
        visualizerInstructions: { type: 'binary-tree' },
      },
    } as any;

    const element = VisualizerFactory({ problem });
    expect(element).toBeDefined();
    expect(element.type.name).toBe('TreeVisualizer');
  });

  it('routes to CodeOnlyVisualizer for code-only or unknown types', () => {
    const problem = {
      ...baseProblem,
      engineConfig: {
        visualizerInstructions: { type: 'code-only' },
      },
    } as any;

    const element = VisualizerFactory({ problem });
    expect(element).toBeDefined();
    expect(element.type.name).toBe('CodeOnlyVisualizer');
  });
});
