import { describe, it, expect } from 'bun:test';
import { isProblemReadyToRun, getAllProblems, getProblemById } from '@/problems/registry';
import { ProblemDef } from '@/types';

describe('Ready to Run Problem Filter & Criteria Contract', () => {
  it('returns true when problem has valid executionConfig with entryFunction and non-empty testCases', () => {
    const validProblem: Partial<ProblemDef> = {
      id: 'two-sum',
      title: 'Two Sum',
      executionConfig: {
        entryFunction: 'twoSum',
      },
      testCases: [
        {
          id: 'case-1',
          name: 'Case 1',
          input: { nums: [2, 7, 11, 15], target: 9 },
          expected: [0, 1],
        },
      ],
    };

    expect(isProblemReadyToRun(validProblem)).toBe(true);
  });

  it('strictly returns false when executionConfig or entryFunction is missing or empty', () => {
    const noConfig: Partial<ProblemDef> = {
      id: 'dummy',
      title: 'Dummy',
      testCases: [
        {
          id: 'case-1',
          name: 'Case 1',
          input: [1, 2],
          expected: 3,
        },
      ],
    };
    expect(isProblemReadyToRun(noConfig)).toBe(false);

    const emptyEntryFn: Partial<ProblemDef> = {
      id: 'dummy',
      title: 'Dummy',
      executionConfig: {
        entryFunction: '   ',
      },
      testCases: [
        {
          id: 'case-1',
          name: 'Case 1',
          input: [1, 2],
          expected: 3,
        },
      ],
    };
    expect(isProblemReadyToRun(emptyEntryFn)).toBe(false);
  });

  it('strictly returns false when testCases array is empty or undefined', () => {
    const emptyTestCases: Partial<ProblemDef> = {
      id: 'dummy',
      title: 'Dummy',
      executionConfig: {
        entryFunction: 'solve',
      },
      testCases: [],
    };
    expect(isProblemReadyToRun(emptyTestCases)).toBe(false);

    const undefinedTestCases: Partial<ProblemDef> = {
      id: 'dummy',
      title: 'Dummy',
      executionConfig: {
        entryFunction: 'solve',
      },
    };
    expect(isProblemReadyToRun(undefinedTestCases)).toBe(false);
  });

  it('handles null or undefined problem object gracefully', () => {
    expect(isProblemReadyToRun(null)).toBe(false);
    expect(isProblemReadyToRun(undefined)).toBe(false);
  });

  it('verifies that curated LinkedList problems are Ready to Run with valid entryFunctions', () => {
    const curatedIds = [
      'reverse-linked-list',
      'middle-of-linked-list',
      'palindrome-linked-list',
      'linked-list-cycle',
      'linked-list-cycle-ii',
      'reorder-list',
      'happy-number',
      'find-the-duplicate-number',
    ];

    for (const id of curatedIds) {
      const problem = getProblemById(id);
      expect(problem).toBeDefined();
      expect(isProblemReadyToRun(problem!)).toBe(true);
      expect(problem?.executionConfig?.entryFunction).toBeDefined();
      expect(problem?.executionConfig?.entryFunction?.length).toBeGreaterThan(0);
      expect(problem?.testCases.length).toBeGreaterThan(0);
    }
  });

  it('verifies catalogue problems in getAllProblems() have executionConfig and testCases', () => {
    const all = getAllProblems();
    expect(all.length).toBe(303);
    const readyCount = all.filter(isProblemReadyToRun).length;
    // All 303 synced catalogue entries have entryFunction and testCases
    expect(readyCount).toBe(303);
  });
});

