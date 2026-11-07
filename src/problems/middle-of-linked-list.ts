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

export const middleOfLinkedList: ProblemDef<
  LinkedListTestCaseInput,
  number[] | number
> = {
  id: "middle-of-the-linked-list",
  title: "Middle of the Linked List",
  dataStructureCategory: "LinkedList",
  category: "Pointer Tracking",
  difficulty: "Easy",
  visualizerType: "linked-list",
  isImplemented: true,
  description:
    "Given the `head` of a singly linked list, return the middle node of the linked list.\n\n" +
    "If there are two middle nodes, return the second middle node.",
  examples: [
    {
      input: "head = [1,2,3,4,5]",
      output: "[3,4,5]",
      explanation: "The middle node of the list is node 3.",
    },
    {
      input: "head = [1,2,3,4,5,6]",
      output: "[4,5,6]",
      explanation:
        "Since the list has two middle nodes with values 3 and 4, we return the second one.",
    },
  ],
  constraints: [
    "The number of nodes in the list is in the range [1, 100].",
    "1 <= Node.val <= 100",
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

function middleNode(head: ListNode | null): ListNode | null {
    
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
var middleNode = function(head) {
    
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
    ListNode* middleNode(ListNode* head) {
        
    }
};`,
  },
  testCases: [
    {
      id: "middle-1",
      name: "Example 1: Odd number of nodes (5 nodes)",
      input: { list: [1, 2, 3, 4, 5] },
      expected: [3, 4, 5],
      explanation: "Middle is node with value 3.",
    },
    {
      id: "middle-2",
      name: "Example 2: Even number of nodes (6 nodes)",
      input: { list: [1, 2, 3, 4, 5, 6] },
      expected: [4, 5, 6],
      explanation: "Second middle is node with value 4.",
    },
    {
      id: "middle-3",
      name: "Edge Case: Single node",
      input: { list: [1] },
      expected: [1],
      explanation: "Only 1 node in the list; middle is the head node itself.",
    },
    {
      id: "middle-4",
      name: "Two Nodes: Return second node",
      input: { list: [1, 2] },
      expected: [2],
      explanation: "For two nodes [1, 2], the second middle node is 2.",
    },
  ],
  paramTypes: ["ListNode"],
  returnType: "ListNode",
  oracle: (input: LinkedListTestCaseInput): number[] => {
    if (!Array.isArray(input.list) || input.list.length === 0) return [];
    const mid = Math.floor(input.list.length / 2);
    return input.list.slice(mid);
  },
  buildInput: (input: LinkedListTestCaseInput): ProblemInput => ({
    type: "explicit",
    head: createLinkedList([...input.list]),
  }),
  validate: (
    result: unknown,
    context: ValidationContext<LinkedListTestCaseInput, number[] | number>,
  ): ValidationResult => {
    const originalHead = context.originalInput as ListNode | null;
    const inputList = context.testCase.input.list;
    const middleIndex = Math.floor(inputList.length / 2);

    const expected = context.testCase.expected;
    const expectedSuffix = Array.isArray(expected)
      ? expected
      : inputList.slice(middleIndex);

    // If result is null, undefined, or not a ListNode-like object, it must fail
    if (!result || typeof result !== "object" || !("val" in (result as any))) {
      return {
        passed: false,
        actual: result,
        message: `Expected middle node starting suffix [${expectedSuffix.join(", ")}], but got ${
          result === null
            ? "null"
            : result === undefined
              ? "undefined"
              : String(result)
        }`,
      };
    }

    const resultNode = result as ListNode;

    // Check serialized suffix from resultNode to avoid false positives on duplicates
    const actualSuffix = linkedListToArray(resultNode).values;

    const suffixMatches =
      actualSuffix.length === expectedSuffix.length &&
      actualSuffix.every((val, idx) => val === expectedSuffix[idx]);

    // Check exact node reference if result is a ListNode instance
    let expectedNode: ListNode | null = originalHead;
    for (let i = 0; i < middleIndex && expectedNode !== null; i++) {
      expectedNode = expectedNode.next;
    }
    const isExactReference =
      expectedNode !== null && resultNode === expectedNode;

    const passed =
      (suffixMatches ||
        (isExactReference && actualSuffix[0] === expectedSuffix[0])) === true;

    return {
      passed: passed === true,
      actual: actualSuffix,
      message:
        passed === true
          ? "Test passed successfully"
          : `Expected middle node starting suffix [${expectedSuffix.join(", ")}], but got [${actualSuffix.join(", ")}]`,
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
