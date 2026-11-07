import {
  ProblemDef,
  ProblemInput,
  LinkedListTestCaseInput,
  ValidationContext,
  ValidationResult,
  InputValidationResult,
} from "@/types";
import { createLinkedList } from "@/lib/data-structures/linked-list";

export const palindromeLinkedList: ProblemDef<
  LinkedListTestCaseInput,
  boolean
> = {
  id: "palindrome-linked-list",
  title: "Palindrome LinkedList",
  dataStructureCategory: "LinkedList",
  category: "Pointer Tracking",
  difficulty: "Easy",
  visualizerType: "linked-list",
  isImplemented: true,
  description:
    "Given the `head` of a singly linked list, return `true` if it is a **palindrome** or `false` otherwise.\n\n" +
    "An optimal `O(1)` space solution finds the middle of the linked list using slow and fast pointers, reverses the second half in-place, and compares the two halves node by node.",
  examples: [
    {
      input: "head = [1,2,2,1]",
      output: "true",
      explanation: "The list reads the same forward and backward.",
    },
    {
      input: "head = [1,2]",
      output: "false",
      explanation: "The list does not read the same forward and backward.",
    },
    {
      input: "head = [1,2,3,2,1]",
      output: "true",
      explanation: "Odd-length list reads the same forward and backward.",
    },
  ],
  constraints: [
    "The number of nodes in the list is in the range [1, 10^5].",
    "0 <= Node.val <= 9",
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

function isPalindrome(head: ListNode | null): boolean {
    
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

function isPalindrome(head: ListNode | null): boolean {
    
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
 * @return {boolean}
 */
var isPalindrome = function(head) {
    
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
    bool isPalindrome(ListNode* head) {
        
    }
};`,
  },
  testCases: [
    {
      id: "palin-1",
      name: "Example 1: Even length palindrome [1,2,2,1]",
      input: { list: [1, 2, 2, 1] },
      expected: true,
      explanation: "[1,2,2,1] is symmetric.",
    },
    {
      id: "palin-2",
      name: "Example 2: Non-palindrome [1,2]",
      input: { list: [1, 2] },
      expected: false,
      explanation: "[1,2] is not symmetric.",
    },
    {
      id: "palin-3",
      name: "Edge Case: Single element [1]",
      input: { list: [1] },
      expected: true,
      explanation: "A single element list is trivially a palindrome.",
    },
    {
      id: "palin-4",
      name: "Odd Length: Palindrome [1,2,3,2,1]",
      input: { list: [1, 2, 3, 2, 1] },
      expected: true,
      explanation: "[1,2,3,2,1] is symmetric around center node 3.",
    },
  ],
  paramTypes: ["ListNode"],
  returnType: "boolean",
  oracle: (input: LinkedListTestCaseInput): boolean => {
    if (!Array.isArray(input.list)) return false;
    const a = input.list;
    for (let i = 0, j = a.length - 1; i < j; i++, j--) {
      if (a[i] !== a[j]) return false;
    }
    return true;
  },
  buildInput: (input: LinkedListTestCaseInput): ProblemInput => ({
    type: "explicit",
    head: createLinkedList(input.list),
  }),
  validate: (
    result: unknown,
    context: ValidationContext<LinkedListTestCaseInput, boolean>,
  ): ValidationResult => {
    const expected = context.testCase.expected;
    // Strict boolean equality (D-16)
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
    if (input.list.length < 1 || input.list.length > 20) {
      return {
        isValid: false,
        error: "List length must be between 1 and 20 for visualization",
      };
    }
    return { isValid: true };
  },
};
