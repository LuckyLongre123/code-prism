import { describe, it, expect } from 'bun:test';
import { ProblemDef, LinkedListTestCaseInput } from '@/types';
import { linkedListCycle } from '@/problems/linked-list-cycle';

describe('validateInput Contract & Constraint Enforcement', () => {
  it('linkedListCycle implements validateInput conforming to InputValidationResult', () => {
    expect(typeof linkedListCycle.validateInput).toBe('function');

    const validCase: LinkedListTestCaseInput = { list: [3, 2, 0, -4], pos: 1 };
    const validResult = linkedListCycle.validateInput!(validCase);
    expect(validResult.isValid).toBe(true);
    expect(validResult.error).toBeUndefined();
  });

  it('rejects lists exceeding 20 nodes', () => {
    const oversizedCase: LinkedListTestCaseInput = {
      list: Array.from({ length: 25 }, (_, i) => i),
      pos: -1,
    };
    const result = linkedListCycle.validateInput!(oversizedCase);
    expect(result.isValid).toBe(false);
    expect(result.error).toMatch(/20/);
  });

  it('rejects pos out of bounds (pos < -1 or pos >= list.length)', () => {
    const invalidPosNegative: LinkedListTestCaseInput = {
      list: [1, 2, 3],
      pos: -2,
    };
    const resNegative = linkedListCycle.validateInput!(invalidPosNegative);
    expect(resNegative.isValid).toBe(false);
    expect(resNegative.error).toBeDefined();

    const invalidPosOverflow: LinkedListTestCaseInput = {
      list: [1, 2, 3],
      pos: 5,
    };
    const resOverflow = linkedListCycle.validateInput!(invalidPosOverflow);
    expect(resOverflow.isValid).toBe(false);
    expect(resOverflow.error).toBeDefined();
  });

  it('accepts pos = -1 for non-cyclic lists and valid cycle pos', () => {
    const noCycleCase: LinkedListTestCaseInput = { list: [1, 2], pos: -1 };
    const resNoCycle = linkedListCycle.validateInput!(noCycleCase);
    expect(resNoCycle.isValid).toBe(true);

    const selfLoopCase: LinkedListTestCaseInput = { list: [1], pos: 0 };
    const resSelfLoop = linkedListCycle.validateInput!(selfLoopCase);
    expect(resSelfLoop.isValid).toBe(true);
  });
});
