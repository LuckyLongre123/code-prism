import { describe, it, expect } from 'bun:test';
import { executeSandbox } from '../executor.worker';
import { middleOfLinkedList } from '@/problems/middle-of-linked-list';

describe('Batch Execution Isolation & State Leak Prevention', () => {
  it('correctly executes middleNode on all test cases without state leak or mutation interference', async () => {
    const code = `
      function middleNode(head) {
        let slow = head;
        let fast = head;
        while (fast && fast.next) {
          slow = slow.next;
          fast = fast.next.next;
        }
        return slow;
      }
    `;

    const allCases = middleOfLinkedList.testCases;
    const response = await executeSandbox({
      type: 'EXECUTE',
      code,
      problemDef: middleOfLinkedList,
      activeTestCase: allCases[0],
      allTestCases: allCases,
    });

    expect(response.type).toBe('EXECUTION_RESULT');
    expect(response.error).toBeNull();
    expect(response.validation?.passed).toBe(true);

    // Active testcase output (Case 1: [1,2,3,4,5]) must be middle node starting at 3 -> [3, 4, 5]
    expect(response.output).toEqual({
      __type: 'ListNode',
      values: [3, 4, 5],
      hasCycle: false,
    });

    // Batch validation must have all 3 test cases passed with isolated inputs
    expect(response.batchValidation).toBeDefined();
    expect(response.batchValidation?.totalCount).toBe(3);
    expect(response.batchValidation?.passedCount).toBe(3);

    const results = response.batchValidation?.results ?? [];
    expect(results).toHaveLength(3);
    expect(results.every((r) => r.passed === true)).toBe(true);

    // Case 1 actual
    expect(results[0].actual).toEqual({
      __type: 'ListNode',
      values: [3, 4, 5],
      hasCycle: false,
    });
    // Case 2 actual ([1,2,3,4,5,6] -> [4, 5, 6])
    expect(results[1].actual).toEqual({
      __type: 'ListNode',
      values: [4, 5, 6],
      hasCycle: false,
    });
    // Case 3 actual ([1] -> [1])
    expect(results[2].actual).toEqual({
      __type: 'ListNode',
      values: [1],
      hasCycle: false,
    });
  });

  it('guarantees batch loop testcases receive fresh ListNode instances even if code mutates the head', async () => {
    // Deliberately sever the list in the user code: head.next = null
    const code = `
      function middleNode(head) {
        if (!head) return null;
        const res = head;
        head.next = null; // destructive in-place mutation
        return res;
      }
    `;

    const allCases = middleOfLinkedList.testCases;
    const response = await executeSandbox({
      type: 'EXECUTE',
      code,
      problemDef: middleOfLinkedList,
      activeTestCase: allCases[0],
      allTestCases: allCases,
    });

    // Case 1 should fail because it severed head (expected [3,4,5] but got [1])
    expect(response.validation?.passed).toBe(false);

    // But Case 3 ([1]) should pass because single node middle is indeed [1]
    const results = response.batchValidation?.results ?? [];
    expect(results[0].passed).toBe(false);
    expect(results[2].passed).toBe(true);

    // Verify Case 2 was executed on its own fresh list [1,2,3,4,5,6], not corrupted by Case 1
    expect(results[1].passed).toBe(false); // returned [1] instead of [4,5,6]
  });

  it('marks overall batch validation as failed if any testcase fails', async () => {
    // Flawed code: only handles odd lengths
    const code = `
      function middleNode(head) {
        // Incorrect logic that only passes for 5 nodes
        if (head && head.val === 1 && head.next && head.next.val === 2 && head.next.next && head.next.next.val === 3 && head.next.next.next?.val === 4 && head.next.next.next.next?.val === 5 && !head.next.next.next.next.next) {
          return head.next.next;
        }
        return head;
      }
    `;

    const allCases = middleOfLinkedList.testCases;
    const response = await executeSandbox({
      type: 'EXECUTE',
      code,
      problemDef: middleOfLinkedList,
      activeTestCase: allCases[0],
      allTestCases: allCases,
    });

    // Case 1 passed
    expect(response.validation?.passed).toBe(true);

    // But Case 2 failed
    const results = response.batchValidation?.results ?? [];
    expect(results[0].passed).toBe(true);
    expect(results[1].passed).toBe(false);
    expect(results.every((r) => r.passed === true)).toBe(false);
  });
});
