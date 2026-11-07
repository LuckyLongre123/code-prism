import {
  ProblemDef,
  ProblemInput,
  LinkedListTestCaseInput,
  ValidationContext,
  ValidationResult,
  InputValidationResult,
} from "@/types";
import { createLinkedList } from "@/lib/data-structures/linked-list";

export const linkedListCycle: ProblemDef<LinkedListTestCaseInput, boolean> = {
  id: "linked-list-cycle",
  title: "Linked List Cycle",
  dataStructureCategory: "LinkedList",
  category: "Pointer Tracking",
  difficulty: "Easy",
  visualizerType: "linked-list",
  isImplemented: true,
  description:
    "Given `head`, the head of a linked list, determine if the linked list has a cycle in it.\n\n" +
    "There is a cycle in a linked list if there is some node in the list that can be reached again by continuously following the `next` pointer. Internally, `pos` is used to denote the index of the node that tail's `next` pointer is connected to (0-indexed). It is `-1` if there is no cycle. Note that `pos` is not passed as a parameter.\n\n" +
    "Return `true` if there is a cycle in the linked list. Otherwise, return `false`.",
  examples: [
    {
      input: "head = [3,2,0,-4], pos = 1",
      output: "true",
      explanation:
        "There is a cycle in the linked list, where the tail connects to the 1st node (0-indexed).",
    },
    {
      input: "head = [1,2], pos = 0",
      output: "true",
      explanation:
        "There is a cycle in the linked list, where the tail connects to the 0th node.",
    },
    {
      input: "head = [1], pos = -1",
      output: "false",
      explanation: "There is no cycle in the linked list.",
    },
  ],
  constraints: [
    "The number of the nodes in the list is in the range [0, 10^4].",
    "-10^5 <= Node.val <= 10^5",
    "pos is -1 or a valid index in the linked-list.",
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

function hasCycle(head: ListNode | null): boolean {
    
}`,
  starterCodes: {
    typescript: `/**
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

function hasCycle(head: ListNode | null): boolean {
    
}`,
    javascript: `/**
 * Definition for singly-linked list.
 * function ListNode(val) {
 *     this.val = val;
 *     this.next = null;
 * }
 */

/**
 * @param {ListNode} head
 * @return {boolean}
 */
var hasCycle = function(head) {
    
};`,
    cpp: `/**
 * Definition for singly-linked list.
 * struct ListNode {
 *     int val;
 *     ListNode *next;
 *     ListNode(int x) : val(x), next(NULL) {}
 * };
 */
class Solution {
public:
    bool hasCycle(ListNode *head) {
        
    }
};`,
  },
  testCases: [
    {
      id: "cycle-1",
      name: "Example 1: Multi-node cycle",
      input: { list: [3, 2, 0, -4], pos: 1 },
      expected: true,
      explanation: "Cycle connects tail back to node at index 1 (value 2).",
    },
    {
      id: "cycle-2",
      name: "Example 2: Two-node cycle",
      input: { list: [1, 2], pos: 0 },
      expected: true,
      explanation: "Cycle connects tail back to head node at index 0.",
    },
    {
      id: "cycle-3",
      name: "Example 3: Single node without cycle",
      input: { list: [1], pos: -1 },
      expected: false,
      explanation: "Single node pointing to null has no cycle.",
    },
    {
      id: "cycle-4",
      name: "Edge Case: Empty list",
      input: { list: [], pos: -1 },
      expected: false,
      explanation: "An empty list has no nodes and no cycle.",
    },
    {
      id: "cycle-5",
      name: "No Cycle: Multi-node linear list",
      input: { list: [1, 2, 3], pos: -1 },
      expected: false,
      explanation:
        "Linear list with multiple nodes pointing to null has no cycle.",
    },
  ],
  paramTypes: ["CyclicListNode"],
  returnType: "boolean",
  oracle: (input: LinkedListTestCaseInput): boolean => {
    if (!Array.isArray(input.list) || input.list.length === 0) return false;
    return (
      typeof input.pos === "number" &&
      input.pos >= 0 &&
      input.pos < input.list.length
    );
  },
  buildInput: (input: LinkedListTestCaseInput): ProblemInput => ({
    type: "explicit",
    head: createLinkedList(input.list, input.pos),
  }),
  validate: (
    result: unknown,
    context: ValidationContext<LinkedListTestCaseInput, boolean>,
  ): ValidationResult => {
    const expected = context.testCase.expected;
    // Strict equality: ensure result is an actual boolean matching expected; null/undefined/falsy/strings never pass for false
    const passed = typeof result === "boolean" && result === expected;
    const formattedActual =
      result === null
        ? "null"
        : result === undefined
          ? "undefined"
          : typeof result === "string"
            ? `"${result}"`
            : String(result);

    return {
      passed: passed === true,
      actual: result,
      message:
        passed === true
          ? "Test passed successfully"
          : `Expected ${expected}, but got ${formattedActual}`,
    };
  },
  validateInput: (input: LinkedListTestCaseInput): InputValidationResult => {
    if (!input || !Array.isArray(input.list)) {
      return { isValid: false, error: 'Input must include a "list" array' };
    }
    if (input.list.length > 20) {
      return {
        isValid: false,
        error: "List size exceeds maximum visualization limit of 20 nodes",
      };
    }
    const pos = input.pos !== undefined ? Number(input.pos) : -1;
    if (isNaN(pos) || pos < -1 || pos >= input.list.length) {
      return {
        isValid: false,
        error: `pos must be between -1 and ${Math.max(-1, input.list.length - 1)}`,
      };
    }
    return { isValid: true };
  },
};
