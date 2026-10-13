import {
  ListNode,
  ProblemDef,
  ProblemInput,
  LinkedListTestCaseInput,
  ValidationContext,
  ValidationResult,
} from '@/types';
import { createLinkedList } from '@/lib/data-structures/linked-list';

export const middleOfLinkedList: ProblemDef<LinkedListTestCaseInput, number> = {
  id: 'middle-of-the-linked-list',
  title: 'Middle of the Linked List',
  dataStructureCategory: 'LinkedList',
  category: 'Pointer Tracking',
  difficulty: 'Easy',
  visualizerType: 'linked-list',
  description:
    'Given the `head` of a singly linked list, return the middle node of the linked list.\n\n' +
    'If there are two middle nodes, return the second middle node.',
  examples: [
    {
      input: 'head = [1,2,3,4,5]',
      output: '[3,4,5]',
      explanation: 'The middle node of the list is node 3.',
    },
    {
      input: 'head = [1,2,3,4,5,6]',
      output: '[4,5,6]',
      explanation:
        'Since the list has two middle nodes with values 3 and 4, we return the second one.',
    },
  ],
  constraints: [
    'The number of nodes in the list is in the range [1, 100].',
    '1 <= Node.val <= 100',
  ],
  starterCode: `/**
 * Definition for singly-linked list.
 * class ListNode {
 *     val: number;
 *     next: ListNode | null;
 *     constructor(val?: number, next?: ListNode | null) {
 *         this.val = (val===undefined ? 0 : val);
 *         this.next = (next===undefined ? null : next);
 *     }
 * }
 */

function middleNode(head: ListNode | null): ListNode | null {
    // Write your solution here
    let slow = head;
    let fast = head;
    
    while (fast !== null && fast.next !== null) {
        slow = slow!.next;
        fast = fast.next.next;
    }
    
    return slow;
}`,
  testCases: [
    {
      id: 'middle-1',
      name: 'Example 1: Odd number of nodes (5 nodes)',
      input: { list: [1, 2, 3, 4, 5] },
      expected: 3,
      explanation: 'Middle is node with value 3.',
    },
    {
      id: 'middle-2',
      name: 'Example 2: Even number of nodes (6 nodes)',
      input: { list: [1, 2, 3, 4, 5, 6] },
      expected: 4,
      explanation: 'Second middle is node with value 4.',
    },
    {
      id: 'middle-3',
      name: 'Edge Case: Single node',
      input: { list: [1] },
      expected: 1,
      explanation: 'Only 1 node in the list; middle is the head node itself.',
    },
  ],
  buildInput: (input: LinkedListTestCaseInput): ProblemInput => ({
    type: 'explicit',
    head: createLinkedList(input.list),
  }),
  validate: (result: unknown, context: ValidationContext<LinkedListTestCaseInput, number>): ValidationResult => {
    let actualVal: unknown = null;
    if (result instanceof ListNode) {
      actualVal = result.val;
    } else if (result && typeof result === 'object' && 'val' in result) {
      actualVal = (result as { val: unknown }).val;
    } else {
      actualVal = result;
    }

    const passed = actualVal === context.testCase.expected;
    return {
      passed,
      actual: actualVal,
      message: passed
        ? 'Test passed successfully'
        : `Expected middle node with value ${context.testCase.expected}, but got ${actualVal}`,
    };
  },
};
