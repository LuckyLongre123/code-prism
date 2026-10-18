import { describe, it, expect } from 'bun:test';
import { executeSandbox } from '../executor.worker';
import { linkedListCycle } from '@/problems/linked-list-cycle';
import { happyNumber } from '@/problems/happy-number';
import { middleOfLinkedList } from '@/problems/middle-of-linked-list';

describe('Strict Equality Validation (No False Positives)', () => {
  it('strictly fails when function returns null but expected is false (Linked List Cycle)', async () => {
    // Deliberately return null instead of false
    const code = `
      function hasCycle(head) {
        return null;
      }
    `;

    // Case 3 in linked-list-cycle is [1, 2] with pos = -1 (expected: false)
    const falseCase = linkedListCycle.testCases[2];
    expect(falseCase.expected).toBe(false);

    const response = await executeSandbox({
      type: 'EXECUTE',
      code,
      problemDef: linkedListCycle,
      activeTestCase: falseCase,
      allTestCases: linkedListCycle.testCases,
    });

    expect(response.type).toBe('EXECUTION_RESULT');
    expect(response.error).toBeNull();
    expect(response.output).toBeNull();
    // Must strictly fail! null !== false
    expect(response.validation?.passed).toBe(false);
    expect(response.validation?.message).toContain('Expected boolean false');

    // Batch validation must also fail the false cases
    const falseCaseBatch = response.batchValidation?.results?.find(
      (r) => r.testCaseId === falseCase.id
    );
    expect(falseCaseBatch?.passed).toBe(false);
  });

  it('strictly fails when function returns null or undefined for Happy Number', async () => {
    const code = `
      function isHappy(n) {
        // Return null/undefined instead of boolean
        return null;
      }
    `;

    // Case 2 in happyNumber is n = 2 (expected: false)
    const falseCase = happyNumber.testCases[1];
    expect(falseCase.expected).toBe(false);

    const response = await executeSandbox({
      type: 'EXECUTE',
      code,
      problemDef: happyNumber,
      activeTestCase: falseCase,
    });

    expect(response.output).toBeNull();
    expect(response.validation?.passed).toBe(false);
    expect(response.validation?.message).toContain('Expected boolean false');
  });

  it('strictly fails when function returns 0 or empty string instead of boolean', async () => {
    const code = `
      function hasCycle(head) {
        return 0;
      }
    `;

    const falseCase = linkedListCycle.testCases[2];
    const response = await executeSandbox({
      type: 'EXECUTE',
      code,
      problemDef: linkedListCycle,
      activeTestCase: falseCase,
    });

    expect(response.output).toBe(0);
    expect(response.validation?.passed).toBe(false);
  });

  it('passes when function returns exact boolean value', async () => {
    const code = `
      function hasCycle(head) {
        return false;
      }
    `;

    const falseCase = linkedListCycle.testCases[2]; // expected: false
    const response = await executeSandbox({
      type: 'EXECUTE',
      code,
      problemDef: linkedListCycle,
      activeTestCase: falseCase,
    });

    expect(response.output).toBe(false);
    expect(response.validation?.passed).toBe(true);
  });

  it('strictly fails when middleOfLinkedList returns null instead of a ListNode', async () => {
    const code = `
      function middleNode(head) {
        return null;
      }
    `;

    const activeCase = middleOfLinkedList.testCases[0]; // [1,2,3,4,5] -> expects node with val 3
    const response = await executeSandbox({
      type: 'EXECUTE',
      code,
      problemDef: middleOfLinkedList,
      activeTestCase: activeCase,
    });

    expect(response.output).toBeNull();
    expect(response.validation?.passed).toBe(false);
    expect(response.validation?.message).toContain('Expected');
  });
});
