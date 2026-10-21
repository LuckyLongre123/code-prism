import { describe, it, expect } from 'bun:test';
import { areFramesVariablesEqual } from '../LocalVariablesPanel';
import { Frame } from '@/types';

describe('LocalVariablesPanel Memoization & Variable Inspection (D-29)', () => {
  it('detects identical variables and pointers as equal to avoid unnecessary re-renders', () => {
    const frameA: Frame = {
      step: 1,
      line: 5,
      event: 'pointer',
      nodes: {},
      pointers: { slow: 'node_1', fast: 'node_2' },
      variables: { count: 10, isValid: true, label: 'test' },
    };

    const frameB: Frame = {
      step: 2,
      line: 6,
      event: 'pointer',
      nodes: {},
      pointers: { slow: 'node_1', fast: 'node_2' },
      variables: { count: 10, isValid: true, label: 'test' },
    };

    expect(areFramesVariablesEqual(frameA, frameB)).toBe(true);
  });

  it('detects changes in scalar variables', () => {
    const frameA: Frame = {
      step: 1,
      line: 5,
      event: 'pointer',
      nodes: {},
      pointers: { slow: 'node_1' },
      variables: { count: 10 },
    };

    const frameB: Frame = {
      step: 2,
      line: 6,
      event: 'pointer',
      nodes: {},
      pointers: { slow: 'node_1' },
      variables: { count: 11 },
    };

    expect(areFramesVariablesEqual(frameA, frameB)).toBe(false);
  });

  it('detects changes in pointers', () => {
    const frameA: Frame = {
      step: 1,
      line: 5,
      event: 'pointer',
      nodes: {},
      pointers: { slow: 'node_1' },
      variables: { count: 10 },
    };

    const frameB: Frame = {
      step: 2,
      line: 6,
      event: 'pointer',
      nodes: {},
      pointers: { slow: 'node_2' },
      variables: { count: 10 },
    };

    expect(areFramesVariablesEqual(frameA, frameB)).toBe(false);
  });

  it('handles empty or undefined frames gracefully', () => {
    expect(areFramesVariablesEqual(undefined, undefined)).toBe(true);

    const frameA: Frame = {
      step: 1,
      line: 5,
      event: 'pointer',
      nodes: {},
      pointers: {},
      variables: {},
    };
    expect(areFramesVariablesEqual(frameA, undefined)).toBe(false);
    expect(areFramesVariablesEqual(undefined, frameA)).toBe(false);
  });
});
