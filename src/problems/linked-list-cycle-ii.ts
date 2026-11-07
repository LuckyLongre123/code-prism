import {
  ListNode,
  ProblemDef,
  ProblemInput,
  LinkedListTestCaseInput,
  ValidationContext,
  ValidationResult,
  InputValidationResult,
} from "@/types";
import { createLinkedList } from "@/lib/data-structures/linked-list";
import { getNodeId } from "@/lib/tracker/proxy-node";

export const linkedListCycleII: ProblemDef<
  LinkedListTestCaseInput,
  ListNode | string | null
> = {
  id: "linked-list-cycle-ii",
  title: "Start of LinkedList Cycle",
  dataStructureCategory: "LinkedList",
  category: "Pointer Tracking",
  difficulty: "Medium",
  visualizerType: "linked-list",
  isImplemented: true,
  description:
    "Given the `head` of a linked list, return the node where the cycle begins. If there is no cycle, return `null`.\n\n" +
    "There is a cycle in a linked list if there is some node in the list that can be reached again by continuously following the `next` pointer.\n\n" +
    "Internally, `pos` is used to denote the index of the node that tail's `next` pointer is connected to (0-indexed). It is `-1` if there is no cycle. **Note that `pos` is not passed as a parameter.**\n\n" +
    "**Do not modify** the linked list.",
  examples: [
    {
      input: "head = [3,2,0,-4], pos = 1",
      output: "tail connects to node index 1 (val: 2)",
      explanation:
        "There is a cycle in the linked list, where tail connects to the second node.",
    },
    {
      input: "head = [1,2], pos = 0",
      output: "tail connects to node index 0 (val: 1)",
      explanation:
        "There is a cycle in the linked list, where tail connects to the first node.",
    },
    {
      input: "head = [1], pos = -1",
      output: "no cycle",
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

function detectCycle(head: ListNode | null): ListNode | null {
    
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

function detectCycle(head: ListNode | null): ListNode | null {
    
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
 * @return {ListNode}
 */
var detectCycle = function(head) {
    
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
    ListNode *detectCycle(ListNode *head) {
        
    }
};`,
  },
  testCases: [
    {
      id: "cycle-ii-1",
      name: "Example 1: Cycle at index 1",
      input: { list: [3, 2, 0, -4], pos: 1 },
      expected: "tail connects to node index 1",
      explanation: "Cycle starts at node index 1 with value 2.",
    },
    {
      id: "cycle-ii-2",
      name: "Example 2: Cycle at head (index 0)",
      input: { list: [1, 2], pos: 0 },
      expected: "tail connects to node index 0",
      explanation: "Cycle starts at head node index 0 with value 1.",
    },
    {
      id: "cycle-ii-3",
      name: "Example 3: Single node without cycle",
      input: { list: [1], pos: -1 },
      expected: "no cycle",
      explanation: "No cycle present in single-node list.",
    },
    {
      id: "cycle-ii-4",
      name: "Edge Case: Self loop on single node",
      input: { list: [1], pos: 0 },
      expected: "tail connects to node index 0",
      explanation: "Single node points directly to itself (cycle at index 0).",
    },
  ],
  paramTypes: ["CyclicListNode"],
  returnType: "ListNodeRef",
  oracle: (input: LinkedListTestCaseInput): string => {
    if (!Array.isArray(input.list) || input.list.length === 0)
      return "no cycle";
    const pos = typeof input.pos === "number" ? input.pos : -1;
    return pos >= 0 && pos < input.list.length
      ? `tail connects to node index ${pos}`
      : "no cycle";
  },
  buildInput: (input: LinkedListTestCaseInput): ProblemInput => ({
    type: "explicit",
    head: createLinkedList(input.list, input.pos),
  }),
  validate: (
    result: unknown,
    context: ValidationContext<
      LinkedListTestCaseInput,
      ListNode | string | null
    >,
  ): ValidationResult => {
    const originalHead = context.originalInput as ListNode | null;
    const pos =
      typeof context.testCase.input.pos === "number"
        ? context.testCase.input.pos
        : -1;

    // Determine expected node from original input linked list
    let expectedNode: ListNode | null = null;
    if (pos >= 0 && originalHead) {
      let curr: ListNode | null = originalHead;
      for (let i = 0; i < pos && curr; i++) {
        curr = curr.next;
      }
      expectedNode = curr;
    }

    if (expectedNode === null) {
      const passed = result === null;
      return {
        passed,
        actual: result === null ? "no cycle" : result,
        message: passed
          ? "Test passed successfully"
          : `Expected null (no cycle), but got ${result !== null && typeof result === "object" && "val" in (result as any) ? `node with value ${(result as any).val}` : String(result)}`,
      };
    }

    // Strict node identity check (D-13)
    if (!result || typeof result !== "object") {
      return {
        passed: false,
        actual: result === null ? "null" : String(result),
        message: `Expected cycle entry node at index ${pos} with value ${expectedNode.val}, but got ${result === null ? "null" : String(result)}`,
      };
    }

    const expectedNodeId = getNodeId(expectedNode);
    const resultNodeId = getNodeId(result);

    const isMatch =
      result === expectedNode ||
      (expectedNodeId !== null &&
        resultNodeId !== null &&
        expectedNodeId === resultNodeId);

    const actualVal =
      "val" in (result as any) ? (result as any).val : "unknown";

    return {
      passed: isMatch,
      actual: isMatch
        ? `tail connects to node index ${pos}`
        : resultNodeId === null
          ? `cloned node (val: ${actualVal})`
          : `node index ${pos} (val: ${actualVal})`,
      message: isMatch
        ? "Test passed successfully"
        : resultNodeId === null
          ? `Returned a newly created or cloned node with val ${actualVal}. You must return the exact reference to the original list node where cycle begins.`
          : `Expected cycle entry node at index ${pos} (val: ${expectedNode.val}), but returned node (val: ${actualVal})`,
    };
  },
  validateInput: (input: LinkedListTestCaseInput): InputValidationResult => {
    if (!input || !Array.isArray(input.list)) {
      return { isValid: false, error: 'Input must include a "list" array' };
    }
    if (input.list.length > 20) {
      return {
        isValid: false,
        error: "Linked list length cannot exceed 20 nodes for visualization",
      };
    }
    if (
      typeof input.pos !== "number" ||
      input.pos < -1 ||
      input.pos >= input.list.length
    ) {
      return {
        isValid: false,
        error: `pos must be -1 or a valid 0-based index between 0 and ${Math.max(0, input.list.length - 1)}`,
      };
    }
    return { isValid: true };
  },
};
