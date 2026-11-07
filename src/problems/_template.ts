import {
  ListNode,
  ProblemDef,
  ProblemInput,
  LinkedListTestCaseInput,
  ValidationContext,
  ValidationResult,
} from "@/types";
import {
  createLinkedList,
  linkedListToArray,
} from "@/lib/data-structures/linked-list";

/**
 * ============================================================================
 * AlgoTrace Problem Definition Template
 * ============================================================================
 *
 * This template serves as the canonical blueprint for creating new linked-list
 * or custom data structure problems in AlgoTrace.
 *
 * Instructions:
 * 1. Replace placeholder IDs, titles, descriptions, examples, and constraints.
 * 2. Supply official LeetCode starter code for both TypeScript and JavaScript.
 * 3. Define at least 3 high-yield test cases (e.g., standard, even/odd, edge/empty).
 * 4. Implement `buildInput` (using `createLinkedList` for explicit lists).
 * 5. Implement `validate` (checking in-place mutations, returned nodes, or primitives).
 */

export const templateProblem: ProblemDef<
  LinkedListTestCaseInput,
  number[] | boolean | number | null
> = {
  // Unique URL slug and store identifier (e.g. 'reverse-linked-list')
  id: "template-problem",

  // Human-readable LeetCode problem title
  title: "Template Problem Title",

  // Optional ordering integer for dashboard display sequence
  order: 10,

  // Top-level category: 'LinkedList' | 'Tree' | 'Graph' | 'Array' | 'DynamicProgramming' | 'String'
  dataStructureCategory: "LinkedList",

  // Algorithmic pattern: 'Pointer Tracking' | 'Mutation/Reordering' | 'Two Pointers' | 'Implicit Linked Lists'
  category: "Pointer Tracking",

  // Difficulty badge: 'Easy' | 'Medium' | 'Hard'
  difficulty: "Easy",

  // Canvas visualizer engine: 'linked-list' | 'mutation' | 'implicit-array'
  visualizerType: "linked-list",

  // Rich markdown problem description (rendered in Description panel)
  description:
    "Given the `head` of a singly linked list, perform the requested algorithm and return the result.\n\n" +
    "Provide clear, concise algorithmic requirements with backtick-formatted variables.",

  // Problem examples matching LeetCode specifications
  examples: [
    {
      input: "head = [1,2,3,4,5]",
      output: "[5,4,3,2,1]",
      explanation: "The list is reversed from tail to head.",
    },
    {
      input: "head = [1,2]",
      output: "[2,1]",
      explanation: "Two-node list reversal demonstration.",
    },
    {
      input: "head = []",
      output: "[]",
      explanation: "Empty list edge case.",
    },
  ],

  // Constraints listed in LeetCode format
  constraints: [
    "The number of nodes in the list is the range [0, 5000].",
    "-5000 <= Node.val <= 5000",
  ],

  // Default Monaco starter code (TypeScript)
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

function solve(head: ListNode | null): ListNode | null {
    
}`,

  // Multi-language starter code templates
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

function solve(head: ListNode | null): ListNode | null {
    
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
var solve = function(head) {
    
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
    ListNode* solve(ListNode* head) {
        
    }
};`,
  },

  // Test cases rendered in Testcase panel and evaluated during Run
  testCases: [
    {
      id: "test-1",
      name: "Example 1: Standard list",
      input: { list: [1, 2, 3, 4, 5] },
      expected: [5, 4, 3, 2, 1],
      explanation: "Standard multi-node linked list.",
    },
    {
      id: "test-2",
      name: "Example 2: Two nodes",
      input: { list: [1, 2] },
      expected: [2, 1],
      explanation: "Boundary case with minimal non-trivial length.",
    },
    {
      id: "test-3",
      name: "Example 3: Empty list",
      input: { list: [] },
      expected: [],
      explanation: "Empty input edge case returning null or empty list.",
    },
  ],

  /**
   * Constructs the standardized ProblemInput object from test case inputs.
   * For explicit linked lists, use `createLinkedList(input.list, input.pos)`.
   */
  buildInput: (input: LinkedListTestCaseInput): ProblemInput => ({
    type: "explicit",
    head: createLinkedList(input.list, input.pos),
  }),

  /**
   * Validates the execution result against the test case expectation.
   * Supports:
   * 1. Returned ListNode (convert via `linkedListToArray(resultNode).values`)
   * 2. In-place mutation (read `originalInput` head via `linkedListToArray(originalHead).values`)
   * 3. Primitives / booleans (direct equality)
   */
  validate: (
    result: unknown,
    context: ValidationContext<
      LinkedListTestCaseInput,
      number[] | boolean | number | null
    >,
  ): ValidationResult => {
    // Example validation for functions returning a ListNode:
    const expected = context.testCase.expected;

    if (Array.isArray(expected)) {
      // Result is expected to be a linked list represented as an array of values
      if (
        result !== null &&
        (typeof result !== "object" || !("val" in (result as any)))
      ) {
        return {
          passed: false,
          actual: result,
          message: `Expected ListNode, but got ${result === null ? "null" : result === undefined ? "undefined" : String(result)}`,
        };
      }
      const resultNode = result as ListNode | null;
      const actualValues = resultNode
        ? linkedListToArray(resultNode).values
        : [];

      const passed =
        actualValues.length === expected.length &&
        actualValues.every((val, idx) => val === expected[idx]);

      return {
        passed: passed === true,
        actual: actualValues,
        message:
          passed === true
            ? "Test passed successfully"
            : `Expected [${expected.join(", ")}], but got [${actualValues.join(", ")}]`,
      };
    }

    // Strictly enforce boolean matching so null/undefined never passes for false
    if (typeof expected === "boolean") {
      const passed = typeof result === "boolean" && result === expected;
      return {
        passed: passed === true,
        actual: result,
        message:
          passed === true
            ? "Test passed successfully"
            : `Expected ${expected}, but got ${result === null ? "null" : result === undefined ? "undefined" : typeof result === "string" ? `"${result}"` : String(result)}`,
      };
    }

    // Strict primitive equality
    const passed = typeof result === typeof expected && result === expected;
    return {
      passed: passed === true,
      actual: result,
      message:
        passed === true
          ? "Test passed successfully"
          : `Expected ${String(expected)}, but got ${result === null ? "null" : result === undefined ? "undefined" : typeof result === "string" ? `"${result}"` : String(result)}`,
    };
  },
};
