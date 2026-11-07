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

export const reorderList: ProblemDef<LinkedListTestCaseInput, number[]> = {
  id: "reorder-list",
  title: "Reorder List",
  dataStructureCategory: "LinkedList",
  category: "Mutation/Reordering",
  difficulty: "Medium",
  visualizerType: "mutation",
  isImplemented: true,
  description:
    "You are given the head of a singly linked-list. The list can be represented as:\n\n" +
    "`L0 → L1 → … → Ln - 1 → Ln`\n\n" +
    "Reorder the list to be on the following form:\n\n" +
    "`L0 → Ln → L1 → Ln - 1 → L2 → Ln - 2 → …`\n\n" +
    "You may not modify the values in the list's nodes. Only nodes themselves may be changed (in-place mutation).",
  examples: [
    {
      input: "head = [1,2,3,4]",
      output: "[1,4,2,3]",
      explanation:
        "The list is reordered such that the first and last, second and second-last nodes alternate.",
    },
    {
      input: "head = [1,2,3,4,5]",
      output: "[1,5,2,4,3]",
      explanation: "For 5 nodes, the nodes alternate from the front and back.",
    },
  ],
  constraints: [
    "The number of nodes in the list is in the range [1, 5 * 10^4].",
    "1 <= Node.val <= 1000",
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

/**
 * Do not return anything, modify head in-place instead.
 */
function reorderList(head: ListNode | null): void {
    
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

/**
 * Do not return anything, modify head in-place instead.
 */
function reorderList(head: ListNode | null): void {
    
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
 * @return {void} Do not return anything, modify head in-place instead.
 */
var reorderList = function(head) {
    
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
    void reorderList(ListNode* head) {
        
    }
};`,
  },
  testCases: [
    {
      id: "reorder-1",
      name: "Example 1: Even length list [1,2,3,4]",
      input: { list: [1, 2, 3, 4] },
      expected: [1, 4, 2, 3],
      explanation: "Reordered to alternate front and back elements.",
    },
    {
      id: "reorder-2",
      name: "Example 2: Odd length list [1,2,3,4,5]",
      input: { list: [1, 2, 3, 4, 5] },
      expected: [1, 5, 2, 4, 3],
      explanation: "Reordered to alternate front and back elements.",
    },
    {
      id: "reorder-3",
      name: "Edge Case: Single node [1]",
      input: { list: [1] },
      expected: [1],
      explanation: "A single node list remains unchanged.",
    },
    {
      id: "reorder-4",
      name: "Two Nodes: [1, 2]",
      input: { list: [1, 2] },
      expected: [1, 2],
      explanation: "A two-node list [1, 2] reordered is [1, 2].",
    },
  ],
  paramTypes: ["ListNode"],
  returnType: "void-mutated-head",
  oracle: (input: LinkedListTestCaseInput): number[] => {
    if (!Array.isArray(input.list)) return [];
    const arr = [...input.list];
    const n = arr.length;
    const result: number[] = [];
    let l = 0,
      r = n - 1;
    while (l <= r) {
      if (l === r) {
        result.push(arr[l]);
        break;
      }
      result.push(arr[l]);
      result.push(arr[r]);
      l++;
      r--;
    }
    return result;
  },
  buildInput: (input: LinkedListTestCaseInput): ProblemInput => ({
    type: "explicit",
    head: createLinkedList(input.list),
  }),
  validate: (
    _result: unknown,
    context: ValidationContext<LinkedListTestCaseInput, number[]>,
  ): ValidationResult => {
    // For in-place mutation, context.originalInput holds the modified head
    const head = context.originalInput as ListNode | null;
    const serialized = linkedListToArray(head);
    const expected = context.testCase.expected;

    if (serialized.hasCycle) {
      return {
        passed: false,
        actual: serialized.values,
        message:
          "Cycle detected in reordered linked list; expected an acyclic list",
      };
    }

    if (serialized.values.length !== expected.length) {
      return {
        passed: false,
        actual: serialized.values,
        message: `Expected list of length ${expected.length}, but got length ${serialized.values.length}`,
      };
    }

    const valuesMatch =
      serialized.values.length === expected.length &&
      serialized.values.every((val, i) => val === expected[i]);
    const passed = valuesMatch === true;

    return {
      passed: passed === true,
      actual: serialized.values,
      message:
        passed === true
          ? "Test passed successfully"
          : `Expected [${expected.join(", ")}], but got [${serialized.values.join(", ")}]`,
    };
  },
  validateInput: (input: LinkedListTestCaseInput): InputValidationResult => {
    if (!input || !Array.isArray(input.list)) {
      return { isValid: false, error: 'Input must include a "list" array' };
    }
    if (input.list.length < 1 || input.list.length > 20) {
      return {
        isValid: false,
        error: "List length must be between 1 and 20 for visualization",
      };
    }
    return { isValid: true };
  },
};
