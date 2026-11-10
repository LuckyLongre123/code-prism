# CodePrism Problem Engine — Database Schema Specification (`CONTEXT.md`)

This document serves as the **authoritative reference contract** for the MongoDB JSON document schema used by the CodePrism Problem Execution & Visualization Engine.

When generating or seeding problems into CodePrism, all problem documents **must strictly adhere** to the schema and formatting rules defined below.

---

## 1. Absolute Source of Truth: `palindrome-linked-list`

Below is the complete, production-grade JSON document for **Problem #44: Palindrome LinkedList**. Study this document as the golden standard for formatting, types, structures, and configuration.

```json
{
  "slug": "palindrome-linked-list",
  "category": "Fast & Slow Pointers",
  "constraints": {
    "rawText": [
      "The number of nodes in the list is in the range [1, 10^5].",
      "0 <= Node.val <= 9"
    ],
    "rules": null
  },
  "description": "<p>Given the <code>head</code> of a singly linked list, return <code>true</code><em> if it is a </em><span data-keyword=\"palindrome-sequence\"><em>palindrome</em></span><em> or </em><code>false</code><em> otherwise</em>.</p>\n\n<p>&nbsp;</p>\n<p><strong class=\"example\">Example 1:</strong></p>\n<img alt=\"\" src=\"https://assets.leetcode.com/uploads/2021/03/03/pal1linked-list.jpg\" style=\"width: 422px; height: 62px;\" />\n<pre>\n<strong>Input:</strong> head = [1,2,2,1]\n<strong>Output:</strong> true\n</pre>\n\n<p><strong class=\"example\">Example 2:</strong></p>\n<img alt=\"\" src=\"https://assets.leetcode.com/uploads/2021/03/03/pal2linked-list.jpg\" style=\"width: 182px; height: 62px;\" />\n<pre>\n<strong>Input:</strong> head = [1,2]\n<strong>Output:</strong> false\n</pre>\n\n<p>&nbsp;</p>\n<p><strong>Constraints:</strong></p>\n\n<ul>\n\t<li>The number of nodes in the list is in the range <code>[1, 10<sup>5</sup>]</code>.</li>\n\t<li><code>0 &lt;= Node.val &lt;= 9</code></li>\n</ul>\n\n<p>&nbsp;</p>\n<strong>Follow up:</strong> Could you do it in <code>O(n)</code> time and <code>O(1)</code> space?",
  "difficulty": "Easy",
  "engineConfig": {
    "fnName": "isPalindrome",
    "executionMode": "function",
    "params": [
      {
        "name": "head",
        "type": "ListNode",
        "hiddenFromUserFn": false
      }
    ],
    "returnContract": {
      "type": "boolean",
      "comparator": "strict-boolean",
      "resultFormatter": "standard"
    },
    "oracleSolverCode": "(input) => {\n    if (!Array.isArray(input.list))\n      return !1;\n    const a = input.list;\n    for (let i = 0, j = a.length - 1;i < j; i++, j--)\n      if (a[i] !== a[j])\n        return !1;\n    return !0;\n  }",
    "paramTypes": ["ListNode"],
    "returnType": "boolean"
  },
  "executionConfig": {
    "fnName": "isPalindrome",
    "entryFunction": "isPalindrome",
    "executionMode": "function",
    "paramTypes": ["ListNode"],
    "returnType": "boolean"
  },
  "examples": [
    {
      "inputText": "head = [1,2,2,1]",
      "outputText": "true",
      "explanation": "The list reads the same forward and backward."
    },
    {
      "inputText": "head = [1,2]",
      "outputText": "false",
      "explanation": "The list does not read the same forward and backward."
    },
    {
      "inputText": "head = [1,2,3,2,1]",
      "outputText": "true",
      "explanation": "Odd-length list reads the same forward and backward."
    }
  ],
  "officialUrl": "https://leetcode.com/problems/palindrome-linked-list/",
  "order": 44,
  "questionNumber": 44,
  "sourceTag": "LeetCode",
  "starterCode": {
    "typescript": "/**\n * Definition for singly-linked list.\n * class ListNode {\n *     val: number;\n *     next: ListNode | null;\n *     constructor(val?: number, next?: ListNode | null) {\n *         this.val = (val===undefined ? 0 : val);\n *         this.next = (next===undefined ? null : next);\n *     }\n * }\n */\n\nfunction isPalindrome(head: ListNode | null): boolean {\n    \n}",
    "javascript": "/**\n * Definition for singly-linked list.\n * function ListNode(val, next) {\n *     this.val = (val===undefined ? 0 : val);\n *     this.next = (next===undefined ? null : next);\n * }\n */\n\n/**\n * @param {ListNode} head\n * @return {boolean}\n */\nvar isPalindrome = function(head) {\n    \n};",
    "cpp": "/**\n * Definition for singly-linked list.\n * struct ListNode {\n *     int val;\n *     ListNode *next;\n *     ListNode() : val(0), next(nullptr) {}\n *     ListNode(int x) : val(x), next(nullptr) {}\n *     ListNode(int x, ListNode *next) : val(x), next(next) {}\n * };\n */\nclass Solution {\npublic:\n    bool isPalindrome(ListNode* head) {\n        \n    }\n};"
  },
  "subTopic": "Pointer Tracking",
  "testCases": [
    {
      "id": "palin-1",
      "label": "Example 1: Even length palindrome [1,2,2,1]",
      "name": "Example 1: Even length palindrome [1,2,2,1]",
      "input": {
        "list": [1, 2, 2, 1]
      },
      "inputs": [[1, 2, 2, 1]],
      "expected": true,
      "isHidden": false,
      "explanation": "[1,2,2,1] is symmetric."
    },
    {
      "id": "palin-2",
      "label": "Example 2: Non-palindrome [1,2]",
      "name": "Example 2: Non-palindrome [1,2]",
      "input": {
        "list": [1, 2]
      },
      "inputs": [[1, 2]],
      "expected": false,
      "isHidden": false,
      "explanation": "[1,2] is not symmetric."
    },
    {
      "id": "palin-3",
      "label": "Edge Case: Single element [1]",
      "name": "Edge Case: Single element [1]",
      "input": {
        "list": [1]
      },
      "inputs": [[1]],
      "expected": true,
      "isHidden": false,
      "explanation": "A single element list is trivially a palindrome."
    },
    {
      "id": "palin-4",
      "label": "Odd Length: Palindrome [1,2,3,2,1]",
      "name": "Odd Length: Palindrome [1,2,3,2,1]",
      "input": {
        "list": [1, 2, 3, 2, 1]
      },
      "inputs": [[1, 2, 3, 2, 1]],
      "expected": true,
      "isHidden": false,
      "explanation": "[1,2,3,2,1] is symmetric around center node 3."
    }
  ],
  "title": "Palindrome LinkedList",
  "trackerConfig": {
    "maxFrames": 1000,
    "timeoutMs": 2000,
    "heapTracking": {
      "trackNodeAllocations": true,
      "trackOrphanedNodes": true,
      "watchedNodeProps": ["val", "next", "prev", "random", "left", "right"],
      "proxyArrays": false,
      "trackCallStack": false
    },
    "implicitGraph": {
      "enabled": false,
      "mode": "none",
      "dualSignatureGetNext": false
    },
    "pointerHeuristics": {
      "explicitNodePointers": [
        "head",
        "slow",
        "fast",
        "curr",
        "prev",
        "next",
        "nextTemp",
        "dummy",
        "tail"
      ],
      "arrayIndexPointers": [
        "i",
        "j",
        "k",
        "left",
        "right",
        "low",
        "high",
        "mid",
        "slow",
        "fast"
      ],
      "windowRangePair": null
    }
  },
  "visualizerConfig": {
    "type": "linked-list",
    "maxVisualizedNodes": 20,
    "layoutInstruction": {
      "algorithm": "contiguous-tape",
      "nodeSpacingPx": 120,
      "renderNullTerminals": true,
      "renderOrphanedZone": true,
      "renderOutOfBoundsCells": true
    },
    "edgeMappings": [
      {
        "property": "next",
        "label": "next",
        "style": "solid-directed",
        "strokeColor": "#8A8A8A",
        "cycleStrokeColor": "#FFA116",
        "mutationFlashColor": "#10B981",
        "mutationFlashDurationMs": 300
      }
    ]
  },
  "isImplemented": true
}
```

---

## 2. Note on Data Types & BSON Serialization

> **CRITICAL RULE:**
> Always use standard, clean JSON primitive types:
>
> - Numbers: `44`, `234`, `0` (never `NumberInt(44)` or `{"$numberInt": "44"}`)
> - Booleans: `true`, `false`
> - Strings: `"..."`
> - Arrays: `[...]`
> - Objects: `{...}`
> - Null: `null`
>
> **Do NOT use MongoDB extended JSON or BSON type constructors** (such as `ObjectId(...)`, `ISODate(...)`, `NumberInt(...)`, or `NumberLong(...)`). Mongoose handles schema validation, casting, timestamps, and ID generation automatically upon document insertion.

---

## 3. Detailed Structure & Field Reference

### 3.1 Top-Level Base Metadata

| Field            | Type             | Description                                                         | Example                                                   |
| ---------------- | ---------------- | ------------------------------------------------------------------- | --------------------------------------------------------- |
| `questionNumber` | `number`         | Master catalogue / LeetCode number.                                 | `44`                                                      |
| `slug`           | `string`         | Unique kebab-case URL slug identifier.                              | `"palindrome-linked-list"`                                |
| `title`          | `string`         | Official LeetCode title.                                            | `"Palindrome LinkedList"`                                 |
| `leetcodeId`     | `number \| null` | Numerical ID on LeetCode if different from questionNumber, or null. | `234`                                                     |
| `sourceTag`      | `string`         | Provenance tag: `"LeetCode"`, `"GFG"`, or `"Other"`.                | `"LeetCode"`                                              |
| `difficulty`     | `string`         | Difficulty tier: `"Easy"`, `"Medium"`, or `"Hard"`.                 | `"Easy"`                                                  |
| `category`       | `string`         | Algorithmic pillar/pattern classification.                          | `"Fast & Slow Pointers"`                                  |
| `topic`          | `string`         | Primary topic label.                                                | `"Fast & Slow Pointers"`                                  |
| `subTopic`       | `string`         | Granular pattern or secondary topic.                                | `"Pointer Tracking"`                                      |
| `officialUrl`    | `string`         | Official problem URL on LeetCode.                                   | `"https://leetcode.com/problems/palindrome-linked-list/"` |
| `order`          | `number`         | Sort sequence order in library views.                               | `44`                                                      |
| `isImplemented`  | `boolean`        | Flag indicating readiness (`true`).                                 | `true`                                                    |

---

### 3.2 Problem Statement & Content

#### `description` (`string`, HTML Formatted)

- Must be a rich HTML string representing the official LeetCode problem description.
- Retain official elements: `<p>`, `<code>`, `<em>`, `<strong>`, `<ul>`, `<li>`, `<img>`, `<pre>`, and `<sup>`.
- Escape quotes appropriately for JSON compatibility (`\"` or valid JSON string encoding).
- Do not use markdown inside `description` if HTML tags are present.

#### `examples` (`Array<Object>`)

Array of structured user-facing examples.
Each object must contain:

- `inputText` (`string`): The textual representation of input (e.g., `"head = [1,2,2,1]"` or `"nums = [2,7,11,15], target = 9"`).
- `outputText` (`string`): The expected output as string (e.g., `"true"`, `"[0,1]"`).
- `explanation` (`string`, optional): A concise explanation clarifying why the output was reached.

#### `constraints` (`Object`)

Contains:

- `rawText` (`string[]`): Array of individual constraint statements as presented by LeetCode (e.g., `["1 <= nums.length <= 10^5", "-10^9 <= nums[i] <= 10^9"]`).

---

### 3.3 `engineConfig` (Execution Engine Contract)

The `engineConfig` governs how the Web Worker sandbox executes user code, provides inputs, and verifies outputs.

| Key                      | Type              | Description                                                                                                                                              |
| ------------------------ | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fnName`                 | `string`          | The exact entry function name defined in the user's starter code (e.g., `"isPalindrome"`, `"twoSum"`, `"reverseList"`).                                  |
| `executionMode`          | `string`          | `"function"` (standard competitive programming function) or `"class-design"` (data structure classes like LRUCache).                                     |
| `params`                 | `Array<ParamDef>` | Ordered parameter specifications matching the function signature.                                                                                        |
| `returnContract`         | `Object`          | How the engine compares user output against expected output.                                                                                             |
| `paramTypes`             | `string[]`        | Array of parameter type names (e.g., `["ListNode"]`, `["number[]", "number"]`).                                                                          |
| `returnType`             | `string`          | Return type indicator (`"boolean"`, `"ListNode"`, `"ListNodeRef"`, `"number"`, `"number[]"`, `"void-in-place"`, `"void-mutate"`, `"void-mutated-head"`). |
| `visualizerInstructions` | `Object`          | High-level instructions (`type`: `"linked-list" \| "1d-array" \| "matrix" \| "binary-tree" \| "graph" \| "code-only"`).                                  |
| `oracleSolverCode`       | `string`          | Standalone JavaScript function (as a string) computing the ground truth output from input.                                                               |

#### Parameter Definition Object (`params`):

```json
{
  "name": "head",
  "type": "ListNode",
  "hiddenFromUserFn": false,
  "cyclePosParam": "pos"
}
```

- Supported `type` values:
  - `"ListNode"`: Singly-linked list head.
  - `"CyclicListNode"`: Linked list with optional cycle injected via hidden `cyclePosParam`.
  - `"RandomListNode"`: Linked list node with `random` pointer.
  - `"TreeNode"`: Binary tree root.
  - `"number[]"`: 1D array of numbers.
  - `"number[][]"`: 2D matrix of numbers.
  - `"string"`: String.
  - `"number"`: Primitive number.
  - `"boolean"`: Primitive boolean.

#### Return Contract Object (`returnContract`):

```json
{
  "type": "boolean",
  "comparator": "strict-boolean",
  "resultFormatter": "standard"
}
```

- `comparator`:
  - `"strict-boolean"`: Strictly validates boolean true/false (rejects truthy/falsy strings or numbers).
  - `"strict-deep-equal"`: Deep equality check for primitives, arrays, or objects.
  - `"node-reference-id"`: Checks if the returned node reference matches the expected node identity (e.g. Detect Cycle II).
  - `"unordered-set-equal"`: Compares array contents without regard to order.
  - `"float-epsilon"`: Compares floating-point numbers within `1e-5` epsilon.
- `resultFormatter`:
  - `"standard"`: Default formatting.
  - `"leetcode-cycle-node"`: Formats node references for cycle problems.
  - `"in-place-prefix-slice"`: For in-place array modification problems (e.g., Remove Duplicates).

#### `oracleSolverCode` (The Reference Oracle)

- Must be a serialized JavaScript function or arrow function accepting a single parameter `input`.
- The `input` object contains the parameter keys defined in `testCases[i].input`.
- It must run standalone in a standard JavaScript runtime without any external imports.
- Example for Two Sum:
  ```json
  "oracleSolverCode": "(input) => {\n  const map = new Map();\n  for (let i = 0; i < input.nums.length; i++) {\n    const comp = input.target - input.nums[i];\n    if (map.has(comp)) return [map.get(comp), i];\n    map.set(input.nums[i], i);\n  }\n  return [];\n}"
  ```

---

### 3.4 `starterCode`

Must supply fully formatted starter code for all three primary languages:

```json
"starterCode": {
  "typescript": "/**\n * Definition for singly-linked list.\n * class ListNode {\n *     val: number;\n *     next: ListNode | null;\n *     constructor(val?: number, next?: ListNode | null) {\n *         this.val = (val===undefined ? 0 : val);\n *         this.next = (next===undefined ? null : next);\n *     }\n * }\n */\n\nfunction isPalindrome(head: ListNode | null): boolean {\n    \n}",
  "javascript": "/**\n * Definition for singly-linked list.\n * class ListNode {\n *     val: number;\n *     next: ListNode | null;\n *     constructor(val?: number, next?: ListNode | null) {\n *         this.val = (val===undefined ? 0 : val);\n *         this.next = (next===undefined ? null : next);\n *     }\n * }\n */\n\nfunction isPalindrome(head: ListNode | null): boolean {\n    \n}",
  "cpp": "class Solution {\npublic:\n    bool isPalindrome(ListNode* head) {\n        \n    }\n};"
}
```

- Include helper definitions (e.g. `ListNode` or `TreeNode`) in comments matching LeetCode convention.
- Ensure the function name strictly matches `engineConfig.fnName`.

---

### 3.5 `testCases` (Evaluation Suite)

A problem must define **at least 4 to 6 test cases**:

1. Official LeetCode Example 1
2. Official LeetCode Example 2
3. Edge Case (e.g., single node/element, empty or minimal valid input, all identical elements)
4. Stress / Varied Case (odd vs. even length, negative numbers, maximum values)

Each testcase object requires:

```json
{
  "id": "palin-1",
  "label": "Example 1: Even length palindrome [1,2,2,1]",
  "name": "Example 1: Even length palindrome [1,2,2,1]",
  "input": {
    "list": [1, 2, 2, 1]
  },
  "expected": true,
  "isHidden": false,
  "explanation": "[1,2,2,1] is symmetric."
}
```

- `id`: Unique string prefix with problem identifier (e.g., `two-sum-1`).
- `label` & `name`: Descriptive scenario title.
- `input`: Object mapping parameter names to raw test inputs:
  - For `ListNode`: `{ "list": [1, 2, 3] }` (or `{ "head": [1, 2, 3] }`).
  - For `CyclicListNode`: `{ "list": [3, 2, 0, -4], "pos": 1 }`.
  - For Arrays/Primitives: `{ "nums": [2, 7, 11, 15], "target": 9 }`.
- `expected`: The exact expected return value (e.g. `true`, `[0, 1]`, `0`).
- `isHidden`: `false` for initial visible test cases; set `true` only for edge cases you wish to treat as benchmark submission tests.
- `explanation`: Clear markdown/prose explanation for the output.

---

### 3.6 `trackerConfig` & `visualizerConfig`

Provide standard tracker & visualizer configurations so the problem renders cleanly in the visualizer engine:

```json
"trackerConfig": {
  "maxFrames": 1000,
  "timeoutMs": 2000,
  "heapTracking": {
    "trackNodeAllocations": true,
    "trackOrphanedNodes": true,
    "watchedNodeProps": ["val", "next", "prev", "random", "left", "right"],
    "proxyArrays": false,
    "trackCallStack": false
  },
  "implicitGraph": {
    "enabled": false,
    "mode": "none",
    "dualSignatureGetNext": false
  },
  "pointerHeuristics": {
    "explicitNodePointers": ["head", "slow", "fast", "curr", "prev", "next", "nextTemp", "dummy", "tail"],
    "arrayIndexPointers": ["i", "j", "k", "left", "right", "low", "high", "mid", "slow", "fast"],
    "windowRangePair": null
  }
},
"visualizerConfig": {
  "type": "linked-list",
  "maxVisualizedNodes": 20,
  "layoutInstruction": {
    "algorithm": "contiguous-tape",
    "nodeSpacingPx": 120,
    "renderNullTerminals": true,
    "renderOrphanedZone": true,
    "renderOutOfBoundsCells": true
  },
  "edgeMappings": [
    {
      "property": "next",
      "label": "next",
      "style": "solid-directed",
      "strokeColor": "#8A8A8A",
      "cycleStrokeColor": "#FFA116",
      "mutationFlashColor": "#10B981",
      "mutationFlashDurationMs": 300
    }
  ]
}
```

_(For Array, Tree, or Graph problems, adjust `visualizerConfig.type` and `layoutInstruction.algorithm` accordingly)._
