import { describe, it, expect } from 'bun:test';
import { problemsList, getProblemById } from '../registry';

describe('8-Problem Pedagogical Library Contract (PROB-04, CFG-02, D-18)', () => {
  it('registers all 8 curated problems in exact pedagogical progression order', () => {
    expect(problemsList.length).toBe(8);

    const expectedOrder = [
      'reverse-linked-list',
      'middle-of-the-linked-list',
      'palindrome-linked-list',
      'linked-list-cycle',
      'linked-list-cycle-ii',
      'reorder-list',
      'happy-number',
      'find-the-duplicate-number',
    ];

    const actualOrder = problemsList.map((p) => p.id);
    expect(actualOrder).toEqual(expectedOrder);
  });

  it('guarantees each problem defines complete multi-language starter codes and constraints', () => {
    for (const problem of problemsList) {
      expect(problem.id).toBeDefined();
      expect(problem.title).toBeDefined();
      expect(problem.description.length).toBeGreaterThan(10);
      expect(['Easy', 'Medium', 'Hard']).toContain(problem.difficulty);
      expect(problem.constraints.length).toBeGreaterThan(0);

      // Multi-language starter code templates (D-15)
      expect(problem.starterCode.length).toBeGreaterThan(0);
      expect(problem.starterCodes).toBeDefined();
      const starterCodes = problem.starterCodes!;
      expect(starterCodes.typescript!.length).toBeGreaterThan(0);
      expect(starterCodes.javascript!.length).toBeGreaterThan(0);
      expect(starterCodes.cpp!.length).toBeGreaterThan(0);

      // validateInput constraint handler (D-26)
      expect(typeof problem.validateInput).toBe('function');

      // Testcases (D-20: at least 4 test cases per problem)
      expect(problem.testCases.length).toBeGreaterThanOrEqual(4);
      for (const tc of problem.testCases) {
        expect(tc.id).toBeDefined();
        expect(tc.name).toBeDefined();
        expect(tc.input).toBeDefined();
      }
    }
  });

  it('retrieves problems by id via getProblemById', () => {
    const cycleII = getProblemById('linked-list-cycle-ii');
    expect(cycleII).toBeDefined();
    expect(cycleII?.title).toBe('Start of LinkedList Cycle');

    const palindrome = getProblemById('palindrome-linked-list');
    expect(palindrome).toBeDefined();
    expect(palindrome?.title).toBe('Palindrome LinkedList');

    const reverse = getProblemById('reverse-linked-list');
    expect(reverse).toBeDefined();
    expect(reverse?.title).toBe('Reverse a LinkedList');
  });
});
