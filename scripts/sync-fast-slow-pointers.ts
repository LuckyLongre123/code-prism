import * as fs from "fs";
import * as path from "path";

// 1. Manually parse .env.local before any other imports
const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const [key, ...vals] = trimmed.split("=");
    if (key && vals.length > 0) {
      process.env[key.trim()] = vals
        .join("=")
        .trim()
        .replace(/^["']|["']$/g, "");
    }
  }
}

// 2. Import polyfill for Bun v8 snapshot
import "../src/lib/db/polyfill-v8.js";

import mongoose from "mongoose";
import { connectToDatabase } from "../src/lib/db/connect";
import { ProblemModel } from "../src/lib/db/models/Problem";

export const PROBLEMS_UPDATE = [
  // 1. linked-list-cycle
  {
    slug: "linked-list-cycle",
    category: "Fast & Slow Pointers",
    subTopic: "Fast & Slow Pointers",
    engineConfig: {
      fnName: "hasCycle",
      entryFunction: "hasCycle",
      executionMode: "function",
      params: [
        {
          name: "head",
          type: "ListNode",
          hiddenFromUserFn: false,
        },
      ],
      returnContract: {
        type: "boolean",
        comparator: "strict-boolean",
        resultFormatter: "standard",
      },
      oracleSolverCode: `function solve(head) {
  if (!head || !head.next) return false;
  let slow = head, fast = head.next;
  while (slow !== fast) {
    if (!fast || !fast.next) return false;
    slow = slow.next;
    fast = fast.next.next;
  }
  return true;
}`,
      paramTypes: ["ListNode"],
      returnType: "boolean",
    },
    executionConfig: {
      fnName: "hasCycle",
      entryFunction: "hasCycle",
      executionMode: "function",
      paramTypes: ["ListNode"],
      returnType: "boolean",
    },
    starterCode: {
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
        label: "Example 1: Multi-node cycle with pos = 1",
        name: "Example 1: Multi-node cycle with pos = 1",
        input: {
          list: [3, 2, 0, -4],
          pos: 1,
        },
        inputs: [[3, 2, 0, -4]],
        expected: true,
        isHidden: false,
        explanation:
          "There is a cycle in the linked list, where tail connects to the 1st node (0-indexed).",
      },
      {
        id: "cycle-2",
        label: "Example 2: Two-node cycle with pos = 0",
        name: "Example 2: Two-node cycle with pos = 0",
        input: {
          list: [1, 2],
          pos: 0,
        },
        inputs: [[1, 2]],
        expected: true,
        isHidden: false,
        explanation:
          "There is a cycle in the linked list, where tail connects to the 0th node.",
      },
      {
        id: "cycle-3",
        label: "Example 3: Single node without cycle with pos = -1",
        name: "Example 3: Single node without cycle with pos = -1",
        input: {
          list: [1],
          pos: -1,
        },
        inputs: [[1]],
        expected: false,
        isHidden: false,
        explanation: "There is no cycle in the linked list.",
      },
      {
        id: "cycle-4",
        label: "Edge Case: Multi-node linear list with no cycle",
        name: "Edge Case: Multi-node linear list with no cycle",
        input: {
          list: [1, 2, 3, 4],
          pos: -1,
        },
        inputs: [[1, 2, 3, 4]],
        expected: false,
        isHidden: false,
        explanation: "Linear list ending with null pointer has no cycle.",
      },
    ],
    trackerConfig: {
      maxFrames: 1000,
      timeoutMs: 2000,
      heapTracking: {
        trackNodeAllocations: true,
        trackOrphanedNodes: true,
        watchedNodeProps: ["val", "next"],
        proxyArrays: false,
        trackCallStack: false,
      },
      implicitGraph: {
        enabled: false,
        mode: "none",
        dualSignatureGetNext: false,
      },
      pointerHeuristics: {
        explicitNodePointers: ["head", "slow", "fast", "curr", "prev", "next"],
        arrayIndexPointers: ["slow", "fast"],
        windowRangePair: null,
      },
    },
    visualizerConfig: {
      type: "linked-list",
      maxVisualizedNodes: 20,
      layoutInstruction: {
        algorithm: "dynamic-hierarchical",
        nodeSpacingPx: 120,
        renderNullTerminals: true,
        renderOrphanedZone: true,
        renderOutOfBoundsCells: true,
      },
      edgeMappings: [
        {
          property: "next",
          label: "next",
          style: "solid-directed",
          strokeColor: "#8A8A8A",
          cycleStrokeColor: "#FFA116",
          mutationFlashColor: "#10B981",
          mutationFlashDurationMs: 300,
        },
      ],
    },
    isImplemented: true,
  },

  // 2. linked-list-cycle-ii
  {
    slug: "linked-list-cycle-ii",
    category: "Fast & Slow Pointers",
    subTopic: "Fast & Slow Pointers",
    engineConfig: {
      fnName: "detectCycle",
      entryFunction: "detectCycle",
      executionMode: "function",
      params: [
        {
          name: "head",
          type: "ListNode",
          hiddenFromUserFn: false,
        },
      ],
      returnContract: {
        type: "ListNodeRef",
        comparator: "node-reference-id",
        resultFormatter: "leetcode-cycle-node",
      },
      oracleSolverCode: `function solve(head) {
  if (!head || !head.next) return null;
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) {
      let entry = head;
      while (entry !== slow) {
        entry = entry.next;
        slow = slow.next;
      }
      return entry;
    }
  }
  return null;
}`,
      paramTypes: ["ListNode"],
      returnType: "ListNodeRef",
    },
    executionConfig: {
      fnName: "detectCycle",
      entryFunction: "detectCycle",
      executionMode: "function",
      paramTypes: ["ListNode"],
      returnType: "ListNodeRef",
    },
    starterCode: {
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
        label: "Example 1: Cycle at index 1 [3,2,0,-4]",
        name: "Example 1: Cycle at index 1 [3,2,0,-4]",
        input: {
          list: [3, 2, 0, -4],
          pos: 1,
        },
        inputs: [[3, 2, 0, -4]],
        expected: "tail connects to node index 1",
        isHidden: false,
        explanation:
          "There is a cycle in the linked list, where tail connects to the second node (index 1).",
      },
      {
        id: "cycle-ii-2",
        label: "Example 2: Cycle at head index 0 [1,2]",
        name: "Example 2: Cycle at head index 0 [1,2]",
        input: {
          list: [1, 2],
          pos: 0,
        },
        inputs: [[1, 2]],
        expected: "tail connects to node index 0",
        isHidden: false,
        explanation:
          "There is a cycle in the linked list, where tail connects to the first node (index 0).",
      },
      {
        id: "cycle-ii-3",
        label: "Example 3: Single node without cycle [1]",
        name: "Example 3: Single node without cycle [1]",
        input: {
          list: [1],
          pos: -1,
        },
        inputs: [[1]],
        expected: "no cycle",
        isHidden: false,
        explanation: "There is no cycle in the linked list.",
      },
      {
        id: "cycle-ii-4",
        label: "Edge Case: Multi-node cycle starting at index 2 (val 3)",
        name: "Edge Case: Multi-node cycle starting at index 2 (val 3)",
        input: {
          list: [1, 2, 3, 4, 5],
          pos: 2,
        },
        inputs: [[1, 2, 3, 4, 5]],
        expected: "tail connects to node index 2",
        isHidden: false,
        explanation: "Cycle begins at node with index 2 (value 3).",
      },
    ],
    trackerConfig: {
      maxFrames: 1000,
      timeoutMs: 2000,
      heapTracking: {
        trackNodeAllocations: true,
        trackOrphanedNodes: true,
        watchedNodeProps: ["val", "next"],
        proxyArrays: false,
        trackCallStack: false,
      },
      implicitGraph: {
        enabled: false,
        mode: "none",
        dualSignatureGetNext: false,
      },
      pointerHeuristics: {
        explicitNodePointers: [
          "head",
          "slow",
          "fast",
          "entry",
          "ptr1",
          "ptr2",
          "curr",
        ],
        arrayIndexPointers: ["slow", "fast"],
        windowRangePair: null,
      },
    },
    visualizerConfig: {
      type: "linked-list",
      maxVisualizedNodes: 20,
      layoutInstruction: {
        algorithm: "dynamic-hierarchical",
        nodeSpacingPx: 120,
        renderNullTerminals: true,
        renderOrphanedZone: true,
        renderOutOfBoundsCells: true,
      },
      edgeMappings: [
        {
          property: "next",
          label: "next",
          style: "solid-directed",
          strokeColor: "#8A8A8A",
          cycleStrokeColor: "#FFA116",
          mutationFlashColor: "#10B981",
          mutationFlashDurationMs: 300,
        },
      ],
    },
    isImplemented: true,
  },

  // 3. happy-number
  {
    slug: "happy-number",
    category: "Fast & Slow Pointers",
    subTopic: "Fast & Slow Pointers",
    engineConfig: {
      fnName: "isHappy",
      entryFunction: "isHappy",
      executionMode: "function",
      params: [
        {
          name: "n",
          type: "number",
          hiddenFromUserFn: false,
        },
      ],
      returnContract: {
        type: "boolean",
        comparator: "strict-boolean",
        resultFormatter: "standard",
      },
      oracleSolverCode: `function solve(n) {
  function getNext(val) {
    let sum = 0;
    while (val > 0) {
      const d = val % 10;
      sum += d * d;
      val = Math.floor(val / 10);
    }
    return sum;
  }
  let slow = n, fast = getNext(n);
  while (fast !== 1 && slow !== fast) {
    slow = getNext(slow);
    fast = getNext(getNext(fast));
  }
  return fast === 1;
}`,
      paramTypes: ["number"],
      returnType: "boolean",
    },
    executionConfig: {
      fnName: "isHappy",
      entryFunction: "isHappy",
      executionMode: "function",
      paramTypes: ["number"],
      returnType: "boolean",
    },
    starterCode: {
      typescript: `function isHappy(n: number): boolean {
    
}`,
      javascript: `/**
 * @param {number} n
 * @return {boolean}
 */
var isHappy = function(n) {
    
};`,
      cpp: `class Solution {
public:
    bool isHappy(int n) {
        
    }
};`,
    },
    testCases: [
      {
        id: "happy-1",
        label: "Example 1: Happy number 19",
        name: "Example 1: Happy number 19",
        input: { n: 19 },
        inputs: [19],
        expected: true,
        isHidden: false,
        explanation:
          "19 converges to 1 in 4 transitions: 19 -> 82 -> 68 -> 100 -> 1.",
      },
      {
        id: "happy-2",
        label: "Example 2: Unhappy number 2 (enters cycle)",
        name: "Example 2: Unhappy number 2 (enters cycle)",
        input: { n: 2 },
        inputs: [2],
        expected: false,
        isHidden: false,
        explanation:
          "2 enters the cycle [4, 16, 37, 58, 89, 145, 42, 20, 4] and never reaches 1.",
      },
      {
        id: "happy-3",
        label: "Edge Case: 1 (trivial happy)",
        name: "Edge Case: 1 (trivial happy)",
        input: { n: 1 },
        inputs: [1],
        expected: true,
        isHidden: false,
        explanation: "1 is already 1.",
      },
      {
        id: "happy-4",
        label: "Test Case: 7 (converges to 1)",
        name: "Test Case: 7 (converges to 1)",
        input: { n: 7 },
        inputs: [7],
        expected: true,
        isHidden: false,
        explanation: "7 converges to 1: 7 -> 49 -> 97 -> 130 -> 10 -> 1.",
      },
    ],
    trackerConfig: {
      maxFrames: 1000,
      timeoutMs: 2000,
      heapTracking: {
        trackNodeAllocations: false,
        trackOrphanedNodes: false,
        watchedNodeProps: [],
        proxyArrays: false,
        trackCallStack: false,
      },
      implicitGraph: {
        enabled: true,
        mode: "function-call",
        dualSignatureGetNext: false,
      },
      pointerHeuristics: {
        explicitNodePointers: ["slow", "fast"],
        arrayIndexPointers: ["slow", "fast", "val", "n"],
        windowRangePair: null,
      },
    },
    visualizerConfig: {
      type: "implicit-graph",
      maxVisualizedNodes: 20,
      layoutInstruction: {
        algorithm: "contiguous-tape",
        nodeSpacingPx: 120,
        renderNullTerminals: true,
        renderOrphanedZone: true,
        renderOutOfBoundsCells: true,
      },
      edgeMappings: [
        {
          property: "next",
          label: "next",
          style: "solid-directed",
          strokeColor: "#8A8A8A",
          cycleStrokeColor: "#FFA116",
          mutationFlashColor: "#10B981",
          mutationFlashDurationMs: 300,
        },
      ],
    },
    isImplemented: true,
  },

  // 4. find-the-duplicate-number
  {
    slug: "find-the-duplicate-number",
    category: "Fast & Slow Pointers",
    subTopic: "Fast & Slow Pointers",
    engineConfig: {
      fnName: "findDuplicate",
      entryFunction: "findDuplicate",
      executionMode: "function",
      params: [
        {
          name: "nums",
          type: "number[]",
          hiddenFromUserFn: false,
        },
      ],
      returnContract: {
        type: "number",
        comparator: "strict-deep-equal",
        resultFormatter: "standard",
      },
      oracleSolverCode: `function solve(nums) {
  let slow = nums[0], fast = nums[0];
  do {
    slow = nums[slow];
    fast = nums[nums[fast]];
  } while (slow !== fast);
  slow = nums[0];
  while (slow !== fast) {
    slow = nums[slow];
    fast = nums[fast];
  }
  return slow;
}`,
      paramTypes: ["number[]"],
      returnType: "number",
    },
    executionConfig: {
      fnName: "findDuplicate",
      entryFunction: "findDuplicate",
      executionMode: "function",
      paramTypes: ["number[]"],
      returnType: "number",
    },
    starterCode: {
      typescript: `function findDuplicate(nums: number[]): number {
    
}`,
      javascript: `/**
 * @param {number[]} nums
 * @return {number}
 */
var findDuplicate = function(nums) {
    
};`,
      cpp: `class Solution {
public:
    int findDuplicate(vector<int>& nums) {
        
    }
};`,
    },
    testCases: [
      {
        id: "dup-1",
        label: "Example 1: Standard duplicate [1,3,4,2,2]",
        name: "Example 1: Standard duplicate [1,3,4,2,2]",
        input: { nums: [1, 3, 4, 2, 2] },
        inputs: [[1, 3, 4, 2, 2]],
        expected: 2,
        isHidden: false,
        explanation: "2 is repeated at indices 3 and 4.",
      },
      {
        id: "dup-2",
        label: "Example 2: Duplicate 3 in [3,1,3,4,2]",
        name: "Example 2: Duplicate 3 in [3,1,3,4,2]",
        input: { nums: [3, 1, 3, 4, 2] },
        inputs: [[3, 1, 3, 4, 2]],
        expected: 3,
        isHidden: false,
        explanation: "3 is repeated at indices 0 and 2.",
      },
      {
        id: "dup-3",
        label: "Edge Case: All identical elements [3,3,3,3,3]",
        name: "Edge Case: All identical elements [3,3,3,3,3]",
        input: { nums: [3, 3, 3, 3, 3] },
        inputs: [[3, 3, 3, 3, 3]],
        expected: 3,
        isHidden: false,
        explanation: "3 is the repeated number across all positions.",
      },
      {
        id: "dup-4",
        label: "Minimal Case: Two elements [1,1]",
        name: "Minimal Case: Two elements [1,1]",
        input: { nums: [1, 1] },
        inputs: [[1, 1]],
        expected: 1,
        isHidden: false,
        explanation: "1 is the duplicate.",
      },
    ],
    trackerConfig: {
      maxFrames: 1000,
      timeoutMs: 2000,
      heapTracking: {
        trackNodeAllocations: false,
        trackOrphanedNodes: false,
        watchedNodeProps: [],
        proxyArrays: true,
        trackCallStack: false,
      },
      implicitGraph: {
        enabled: true,
        mode: "array-index-hop",
        dualSignatureGetNext: false,
      },
      pointerHeuristics: {
        explicitNodePointers: ["slow", "fast"],
        arrayIndexPointers: ["slow", "fast", "i", "j", "ptr1", "ptr2"],
        windowRangePair: null,
      },
    },
    visualizerConfig: {
      type: "array-1d",
      maxVisualizedNodes: 20,
      layoutInstruction: {
        algorithm: "contiguous-tape",
        nodeSpacingPx: 120,
        renderNullTerminals: true,
        renderOrphanedZone: true,
        renderOutOfBoundsCells: true,
      },
      edgeMappings: [],
    },
    isImplemented: true,
  },

  // 5. middle-of-the-linked-list
  {
    slug: "middle-of-the-linked-list",
    category: "Fast & Slow Pointers",
    subTopic: "Fast & Slow Pointers",
    engineConfig: {
      fnName: "middleNode",
      entryFunction: "middleNode",
      executionMode: "function",
      params: [
        {
          name: "head",
          type: "ListNode",
          hiddenFromUserFn: false,
        },
      ],
      returnContract: {
        type: "ListNode",
        comparator: "strict-deep-equal",
        resultFormatter: "standard",
      },
      oracleSolverCode: `function solve(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  return slow;
}`,
      paramTypes: ["ListNode"],
      returnType: "ListNode",
    },
    executionConfig: {
      fnName: "middleNode",
      entryFunction: "middleNode",
      executionMode: "function",
      paramTypes: ["ListNode"],
      returnType: "ListNode",
    },
    starterCode: {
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
 *     ListNode() : val(0), next(nullptr) {}
 *     ListNode(int x) : val(x), next(nullptr) {}
 *     ListNode(int x, ListNode *next) : val(x), next(next) {}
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
        label: "Example 1: Odd length [1,2,3,4,5] (middle is 3)",
        name: "Example 1: Odd length [1,2,3,4,5] (middle is 3)",
        input: { list: [1, 2, 3, 4, 5] },
        inputs: [[1, 2, 3, 4, 5]],
        expected: [3, 4, 5],
        isHidden: false,
        explanation:
          "The middle node of the list is node 3, returning nodes [3,4,5].",
      },
      {
        id: "middle-2",
        label: "Example 2: Even length [1,2,3,4,5,6] (second middle is 4)",
        name: "Example 2: Even length [1,2,3,4,5,6] (second middle is 4)",
        input: { list: [1, 2, 3, 4, 5, 6] },
        inputs: [[1, 2, 3, 4, 5, 6]],
        expected: [4, 5, 6],
        isHidden: false,
        explanation:
          "Since the list has two middle nodes with values 3 and 4, return the second one: [4,5,6].",
      },
      {
        id: "middle-3",
        label: "Edge Case: Single element [1]",
        name: "Edge Case: Single element [1]",
        input: { list: [1] },
        inputs: [[1]],
        expected: [1],
        isHidden: false,
        explanation: "Only 1 node in the list; middle is the head node itself.",
      },
      {
        id: "middle-4",
        label: "Two elements: [1,2] (second middle is 2)",
        name: "Two elements: [1,2] (second middle is 2)",
        input: { list: [1, 2] },
        inputs: [[1, 2]],
        expected: [2],
        isHidden: false,
        explanation: "For two nodes [1, 2], the second middle node is 2.",
      },
    ],
    trackerConfig: {
      maxFrames: 1000,
      timeoutMs: 2000,
      heapTracking: {
        trackNodeAllocations: true,
        trackOrphanedNodes: true,
        watchedNodeProps: ["val", "next"],
        proxyArrays: false,
        trackCallStack: false,
      },
      implicitGraph: {
        enabled: false,
        mode: "none",
        dualSignatureGetNext: false,
      },
      pointerHeuristics: {
        explicitNodePointers: ["head", "slow", "fast", "curr", "prev", "next"],
        arrayIndexPointers: ["slow", "fast"],
        windowRangePair: null,
      },
    },
    visualizerConfig: {
      type: "linked-list",
      maxVisualizedNodes: 20,
      layoutInstruction: {
        algorithm: "dynamic-hierarchical",
        nodeSpacingPx: 120,
        renderNullTerminals: true,
        renderOrphanedZone: true,
        renderOutOfBoundsCells: true,
      },
      edgeMappings: [
        {
          property: "next",
          label: "next",
          style: "solid-directed",
          strokeColor: "#8A8A8A",
          cycleStrokeColor: "#FFA116",
          mutationFlashColor: "#10B981",
          mutationFlashDurationMs: 300,
        },
      ],
    },
    isImplemented: true,
  },

  // 6. reorder-list
  {
    slug: "reorder-list",
    category: "Fast & Slow Pointers",
    subTopic: "Fast & Slow Pointers",
    engineConfig: {
      fnName: "reorderList",
      entryFunction: "reorderList",
      executionMode: "function",
      params: [
        {
          name: "head",
          type: "ListNode",
          hiddenFromUserFn: false,
        },
      ],
      returnContract: {
        type: "void-mutated-head",
        comparator: "strict-deep-equal",
        resultFormatter: "standard",
        mutatedParamTarget: "head",
      },
      oracleSolverCode: `function solve(head) {
  if (!head || !head.next || !head.next.next) return head;
  let slow = head, fast = head;
  while (fast.next && fast.next.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  let prev = null, curr = slow.next;
  slow.next = null;
  while (curr) {
    let nxt = curr.next;
    curr.next = prev;
    prev = curr;
    curr = nxt;
  }
  let p1 = head, p2 = prev;
  while (p2) {
    let n1 = p1.next, n2 = p2.next;
    p1.next = p2;
    p2.next = n1;
    p1 = n1;
    p2 = n2;
  }
  return head;
}`,
      paramTypes: ["ListNode"],
      returnType: "void-mutated-head",
    },
    executionConfig: {
      fnName: "reorderList",
      entryFunction: "reorderList",
      executionMode: "function",
      paramTypes: ["ListNode"],
      returnType: "void-mutated-head",
    },
    starterCode: {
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
 *     ListNode() : val(0), next(nullptr) {}
 *     ListNode(int x) : val(x), next(nullptr) {}
 *     ListNode(int x, ListNode *next) : val(x), next(next) {}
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
        label: "Example 1: Even length list [1,2,3,4]",
        name: "Example 1: Even length list [1,2,3,4]",
        input: { list: [1, 2, 3, 4] },
        inputs: [[1, 2, 3, 4]],
        expected: [1, 4, 2, 3],
        isHidden: false,
        explanation:
          "Reordered to alternate front and back elements: L0 -> L3 -> L1 -> L2.",
      },
      {
        id: "reorder-2",
        label: "Example 2: Odd length list [1,2,3,4,5]",
        name: "Example 2: Odd length list [1,2,3,4,5]",
        input: { list: [1, 2, 3, 4, 5] },
        inputs: [[1, 2, 3, 4, 5]],
        expected: [1, 5, 2, 4, 3],
        isHidden: false,
        explanation: "For 5 nodes, reorders to [1, 5, 2, 4, 3].",
      },
      {
        id: "reorder-3",
        label: "Edge Case: Single node [1]",
        name: "Edge Case: Single node [1]",
        input: { list: [1] },
        inputs: [[1]],
        expected: [1],
        isHidden: false,
        explanation: "A single node list remains unchanged.",
      },
      {
        id: "reorder-4",
        label: "Two Nodes: [1, 2]",
        name: "Two Nodes: [1, 2]",
        input: { list: [1, 2] },
        inputs: [[1, 2]],
        expected: [1, 2],
        isHidden: false,
        explanation: "A two-node list [1, 2] reordered is [1, 2].",
      },
    ],
    trackerConfig: {
      maxFrames: 1000,
      timeoutMs: 2000,
      heapTracking: {
        trackNodeAllocations: true,
        trackOrphanedNodes: true,
        watchedNodeProps: ["val", "next"],
        proxyArrays: false,
        trackCallStack: false,
      },
      implicitGraph: {
        enabled: false,
        mode: "none",
        dualSignatureGetNext: false,
      },
      pointerHeuristics: {
        explicitNodePointers: [
          "head",
          "slow",
          "fast",
          "prev",
          "curr",
          "nxt",
          "p1",
          "p2",
          "n1",
          "n2",
        ],
        arrayIndexPointers: ["slow", "fast"],
        windowRangePair: null,
      },
    },
    visualizerConfig: {
      type: "linked-list",
      maxVisualizedNodes: 20,
      layoutInstruction: {
        algorithm: "dynamic-hierarchical",
        nodeSpacingPx: 120,
        renderNullTerminals: true,
        renderOrphanedZone: true,
        renderOutOfBoundsCells: true,
      },
      edgeMappings: [
        {
          property: "next",
          label: "next",
          style: "solid-directed",
          strokeColor: "#8A8A8A",
          cycleStrokeColor: "#FFA116",
          mutationFlashColor: "#10B981",
          mutationFlashDurationMs: 300,
        },
      ],
    },
    isImplemented: true,
  },

  // 7. circular-array-loop
  {
    slug: "circular-array-loop",
    category: "Fast & Slow Pointers",
    subTopic: "Fast & Slow Pointers",
    engineConfig: {
      fnName: "circularArrayLoop",
      entryFunction: "circularArrayLoop",
      executionMode: "function",
      params: [
        {
          name: "nums",
          type: "number[]",
          hiddenFromUserFn: false,
        },
      ],
      returnContract: {
        type: "boolean",
        comparator: "strict-boolean",
        resultFormatter: "standard",
      },
      oracleSolverCode: `function solve(nums) {
  const n = nums.length;
  function next(i) {
    return ((i + nums[i]) % n + n) % n;
  }
  for (let i = 0; i < n; i++) {
    if (nums[i] === 0) continue;
    let slow = i, fast = next(i);
    while (nums[slow] * nums[fast] > 0 && nums[slow] * nums[next(fast)] > 0) {
      if (slow === fast) {
        if (slow === next(slow)) break;
        return true;
      }
      slow = next(slow);
      fast = next(next(fast));
    }
    let curr = i;
    const val = nums[i];
    while (nums[curr] * val > 0) {
      const nxt = next(curr);
      nums[curr] = 0;
      curr = nxt;
    }
  }
  return false;
}`,
      paramTypes: ["number[]"],
      returnType: "boolean",
    },
    executionConfig: {
      fnName: "circularArrayLoop",
      entryFunction: "circularArrayLoop",
      executionMode: "function",
      paramTypes: ["number[]"],
      returnType: "boolean",
    },
    starterCode: {
      typescript: `function circularArrayLoop(nums: number[]): boolean {
    
}`,
      javascript: `/**
 * @param {number[]} nums
 * @return {boolean}
 */
var circularArrayLoop = function(nums) {
    
};`,
      cpp: `class Solution {
public:
    bool circularArrayLoop(vector<int>& nums) {
        
    }
};`,
    },
    testCases: [
      {
        id: "circular-1",
        label: "Example 1: Forward cycle 0 -> 2 -> 3 -> 0",
        name: "Example 1: Forward cycle 0 -> 2 -> 3 -> 0",
        input: { nums: [2, -1, 1, 2, 2] },
        inputs: [[2, -1, 1, 2, 2]],
        expected: true,
        isHidden: false,
        explanation:
          "Cycle exists: index 0 -> 2 -> 3 -> 0. All steps move forward.",
      },
      {
        id: "circular-2",
        label: "Example 2: 1-element cycle is invalid",
        name: "Example 2: 1-element cycle is invalid",
        input: { nums: [-1, -2, -3, -4, -5, 6] },
        inputs: [[-1, -2, -3, -4, -5, 6]],
        expected: false,
        isHidden: false,
        explanation:
          "The only cycle is of size 1 (index 5 points to itself), which does not qualify as k > 1.",
      },
      {
        id: "circular-3",
        label: "Example 3: Valid cycle 3 -> 4 -> 3",
        name: "Example 3: Valid cycle 3 -> 4 -> 3",
        input: { nums: [1, -1, 5, 1, 4] },
        inputs: [[1, -1, 5, 1, 4]],
        expected: true,
        isHidden: false,
        explanation:
          "We can see the cycle 3 -> 4 -> 3, and all of its nodes are jumping in the same direction.",
      },
      {
        id: "circular-4",
        label: "Mixed directions: [-2, 1, -1, -2, -2]",
        name: "Mixed directions: [-2, 1, -1, -2, -2]",
        input: { nums: [-2, 1, -1, -2, -2] },
        inputs: [[-2, 1, -1, -2, -2]],
        expected: false,
        isHidden: false,
        explanation:
          "Contains nodes jumping forward and backward; no single-direction cycle of length > 1.",
      },
    ],
    trackerConfig: {
      maxFrames: 1000,
      timeoutMs: 2000,
      heapTracking: {
        trackNodeAllocations: false,
        trackOrphanedNodes: false,
        watchedNodeProps: [],
        proxyArrays: true,
        trackCallStack: false,
      },
      implicitGraph: {
        enabled: true,
        mode: "array-index-hop",
        dualSignatureGetNext: false,
      },
      pointerHeuristics: {
        explicitNodePointers: ["slow", "fast"],
        arrayIndexPointers: ["slow", "fast", "i", "curr", "nxt"],
        windowRangePair: null,
      },
    },
    visualizerConfig: {
      type: "array-1d",
      maxVisualizedNodes: 20,
      layoutInstruction: {
        algorithm: "contiguous-tape",
        nodeSpacingPx: 120,
        renderNullTerminals: true,
        renderOrphanedZone: true,
        renderOutOfBoundsCells: true,
      },
      edgeMappings: [],
    },
    isImplemented: true,
  },
];

async function runSync() {
  console.log("Connecting to MongoDB...");
  await connectToDatabase();
  console.log("Connected.");

  for (const item of PROBLEMS_UPDATE) {
    console.log(`Syncing problem "${item.slug}"...`);
    const result = await ProblemModel.findOneAndUpdate(
      { slug: item.slug },
      {
        $set: {
          category: item.category,
          subTopic: item.subTopic,
          engineConfig: item.engineConfig,
          executionConfig: item.executionConfig,
          starterCode: item.starterCode,
          testCases: item.testCases,
          trackerConfig: item.trackerConfig,
          visualizerConfig: item.visualizerConfig,
          isImplemented: true,
        },
      },
      { new: true },
    );

    if (result) {
      console.log(
        `  ✓ Updated "${item.slug}" (ID: ${result._id}, Title: ${result.title}, isImplemented: ${result.isImplemented})`,
      );
    } else {
      console.error(
        `  ✗ Problem with slug "${item.slug}" not found in database!`,
      );
    }
  }

  // Also update src/problems/catalog-fallback.json so fallback remains identical
  const catalogPath = path.join(
    process.cwd(),
    "src/problems/catalog-fallback.json",
  );
  if (fs.existsSync(catalogPath)) {
    console.log("\nSyncing src/problems/catalog-fallback.json...");
    const catalogData = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
    let updatedCount = 0;
    for (const item of PROBLEMS_UPDATE) {
      const idx = catalogData.findIndex((c: any) => c.slug === item.slug);
      if (idx !== -1) {
        catalogData[idx] = {
          ...catalogData[idx],
          category: item.category,
          subTopic: item.subTopic,
          engineConfig: item.engineConfig,
          executionConfig: item.executionConfig,
          starterCode: item.starterCode,
          testCases: item.testCases,
          trackerConfig: item.trackerConfig,
          visualizerConfig: item.visualizerConfig,
          isImplemented: true,
        };
        updatedCount++;
      }
    }
    fs.writeFileSync(catalogPath, JSON.stringify(catalogData, null, 2), "utf8");
    console.log(`  ✓ Updated ${updatedCount} items in catalog-fallback.json`);
  }

  await mongoose.disconnect();
  console.log("\nAll 7 Fast & Slow Pointers problems synced successfully!");
}

runSync().catch((err) => {
  console.error("Sync failed:", err);
  process.exit(1);
});
