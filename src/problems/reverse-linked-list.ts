import {
  ListNode,
  ProblemDef,
  ProblemInput,
  LinkedListTestCaseInput,
  ValidationContext,
  ValidationResult,
  InputValidationResult,
} from "@/types";
import {
  createLinkedList,
  linkedListToArray,
} from "@/lib/data-structures/linked-list";

export const reverseLinkedList: ProblemDef<LinkedListTestCaseInput, number[]> =
  {
    id: "reverse-linked-list",
    title: "Reverse a LinkedList",
    dataStructureCategory: "LinkedList",
    category: "Mutation/Reordering",
    difficulty: "Easy",
    visualizerType: "mutation",
    isImplemented: false,
    description:
      "Given the `head` of a singly linked list, reverse the list, and return *the reversed list*.\n\n" +
      "The standard iterative solution traverses the list with `prev`, `curr`, and `nextTemp` pointers, reversing each link in-place.",
    examples: [
      {
        input: "head = [1,2,3,4,5]",
        output: "[5,4,3,2,1]",
        explanation: "All pointer directions reversed.",
      },
      {
        input: "head = [1,2]",
        output: "[2,1]",
        explanation: "Two-node list reversed.",
      },
      {
        input: "head = []",
        output: "[]",
        explanation: "Empty list reversed remains empty.",
      },
    ],
    constraints: [
      "The number of nodes in the list is the range [0, 5000].",
      "-5000 <= Node.val <= 5000",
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

function reverseList(head: ListNode | null): ListNode | null {
    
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

function reverseList(head: ListNode | null): ListNode | null {
    
}`,
      javascript: `/**
 * Definition for singly-linked list.
 * function ListNode(val, next) {
 *     this.val = (val===undefined ? 0 : val);
 *     this.next = (next===undefined ? null : next);
 * }
 */
/**
 * @param {ListNode} head
 * @return {ListNode}
 */
var reverseList = function(head) {
    
};`,
      cpp: `/**
 * Definition for singly-linked list.
 * struct ListNode {
 *     int val;
 *     ListNode *next;
 *     ListNode() : val(0), next(nullptr) {}
 *     ListNode(int x) : val(x), next(nullptr) {}
 *     ListNode(int x, ListNode *next) : val(x), next(next) {}
 * };
 */
class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        
    }
};`,
    },
    testCases: [
      {
        id: "rev-1",
        name: "Example 1: Multi-node list [1,2,3,4,5]",
        input: { list: [1, 2, 3, 4, 5] },
        expected: [5, 4, 3, 2, 1],
        explanation: "Full reversal of 5 nodes.",
      },
      {
        id: "rev-2",
        name: "Example 2: Two-node list [1,2]",
        input: { list: [1, 2] },
        expected: [2, 1],
        explanation: "Reversal of 2 nodes.",
      },
      {
        id: "rev-3",
        name: "Edge Case: Empty list []",
        input: { list: [] },
        expected: [],
        explanation: "Empty list returns null.",
      },
      {
        id: "rev-4",
        name: "Edge Case: Single node [1]",
        input: { list: [1] },
        expected: [1],
        explanation: "Single node reversed is identical.",
      },
    ],
    paramTypes: ["ListNode"],
    returnType: "ListNode",
    oracle: (input: LinkedListTestCaseInput): number[] => {
      return Array.isArray(input.list) ? [...input.list].reverse() : [];
    },
    buildInput: (input: LinkedListTestCaseInput): ProblemInput => ({
      type: "explicit",
      head: createLinkedList(input.list),
    }),
    validate: (
      result: unknown,
      context: ValidationContext<LinkedListTestCaseInput, number[]>,
    ): ValidationResult => {
      const expected = context.testCase.expected;

      if (expected.length === 0) {
        const passed = result === null;
        return {
          passed,
          actual: result === null ? [] : result,
          message: passed
            ? "Test passed successfully"
            : "Expected null for empty list",
        };
      }

      if (!result || typeof result !== "object") {
        return {
          passed: false,
          actual: result === null ? "null" : String(result),
          message: `Expected reversed list [${expected.join(", ")}], but got ${result === null ? "null" : String(result)}`,
        };
      }

      const serialized = linkedListToArray(result as ListNode);
      if (serialized.hasCycle) {
        return {
          passed: false,
          actual: "Cycle detected",
          message: "Reversed list contains an infinite cycle",
        };
      }

      const passed =
        serialized.values.length === expected.length &&
        serialized.values.every((v, i) => v === expected[i]);

      return {
        passed,
        actual: serialized.values,
        message: passed
          ? "Test passed successfully"
          : `Expected [${expected.join(", ")}], but got [${serialized.values.join(", ")}]`,
      };
    },
    validateInput: (input: LinkedListTestCaseInput): InputValidationResult => {
      if (!input || !Array.isArray(input.list)) {
        return { isValid: false, error: 'Input must include a "list" array' };
      }
      if (input.list.length > 20) {
        return {
          isValid: false,
          error: "List length cannot exceed 20 nodes for visualization",
        };
      }
      return { isValid: true };
    },
  };
