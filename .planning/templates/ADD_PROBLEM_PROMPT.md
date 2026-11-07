# AI Problem Generation Instructions (ADD_PROBLEM_PROMPT.md)

This document is the **Standard Operating Procedure (SOP)** for AI agents (and human contributors) when adding new LeetCode questions to AlgoTrace.

Whenever asked to **"add a problem"**, **"integrate LeetCode X"**, or during **Phase 5 (Full Problem Library Expansion)**, follow these instructions step-by-step.

---

## Quick Reference Workflow

```
1. Scaffold File:   bun run scripts/add-problem.js <slug> --register
2. Research:        search_web for exact LeetCode problem description, starter code & constraints
3. Populate:        Edit src/problems/<slug>.ts with metadata, starter code, testcases
4. Implement:       Customize buildInput and validate functions
5. Verify:          bun x tsc --noEmit && bun test
6. Check Workspace: Test in browser at http://localhost:3000/workspace/<slug>
7. Commit:          git commit -m "feat(problems): add LeetCode <number> - <title>"
```

---

## Detailed Step-by-Step Instructions

### Step 1: Scaffold from the Master Template

Run the problem generator script with the problem slug:

```bash
bun run scripts/add-problem.js <kebab-case-slug> --register
# Example:
bun run scripts/add-problem.js reverse-linked-list --register
```

This will:

1. Create `src/problems/<slug>.ts` initialized from `src/problems/_template.ts`.
2. Automatically import and register the problem into `src/problems/registry.ts`.

---

### Step 2: Fetch LeetCode Ground Truth

If not already provided in the prompt, look up the problem on LeetCode or query your knowledge base to obtain:

1. **Exact problem statement** (including variable formatting like `head`, `val`, `next`).
2. **Official examples** (Input, Output, Explanation).
3. **Official constraints** (e.g. number of nodes range, node value range, cycle positions).
4. **Official starter code** for **both TypeScript and JavaScript**:
   - Function signature (e.g., `function reverseList(head: ListNode | null): ListNode | null`).
   - Default comment headers (e.g., `Definition for singly-linked list`).

---

### Step 3: Populate Metadata Fields in `src/problems/<slug>.ts`

Ensure all core fields are accurately configured:

| Field                   | Type                    | Options / Guidelines                                                                                              |
| ----------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `id`                    | `string`                | Kebab-case matching file name (e.g. `'reverse-linked-list'`). Must match `/workspace/<id>`.                       |
| `title`                 | `string`                | Official LeetCode Title (e.g. `'Reverse Linked List'`).                                                           |
| `order`                 | `number`                | Display sequence number on the dashboard (check `.planning/PROBLEM_BACKLOG.md`).                                  |
| `dataStructureCategory` | `DataStructureCategory` | `'LinkedList'` (or `'Tree'`, `'Graph'`, `'Array'` for v2).                                                        |
| `category`              | `Category`              | `'Pointer Tracking'` \| `'Mutation/Reordering'` \| `'Two Pointers'` \| `'Implicit Linked Lists'`.                 |
| `difficulty`            | `Difficulty`            | `'Easy'` \| `'Medium'` \| `'Hard'`.                                                                               |
| `visualizerType`        | `VisualizerType`        | `'linked-list'` (standard inspection) \| `'mutation'` (in-place rewiring) \| `'implicit-array'` (virtual graphs). |

---

### Step 4: Markdown Description, Examples & Constraints

- **`description`**: Use backticks for variable names and methods (e.g. \`head\`, \`next\`, \`val\`). Ensure paragraphs are separated by `\n\n`.
- **`examples`**: Provide 2–3 structured examples:
  ```ts
  examples: [
    {
      input: 'head = [1,2,3,4,5]',
      output: '[5,4,3,2,1]',
      explanation: 'The linked list is reversed.',
    },
  ],
  ```
- **`constraints`**: Array of constraint strings directly from LeetCode:
  ```ts
  constraints: [
    'The number of nodes in the list is in the range [0, 5000].',
    '-5000 <= Node.val <= 5000',
  ],
  ```

---

### Step 5: Dual-Language Starter Code

Always provide starter code for **both TypeScript and JavaScript** so that language switching in Monaco works seamlessly:

```ts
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
  typescript: `...`,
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
},
```

---

### Step 6: Test Cases

Provide at least 3 comprehensive test cases in `testCases`:

1. **Example 1**: Standard, multi-node happy path.
2. **Example 2**: Minimal or boundary case (e.g. 1 node, 2 nodes, or even vs odd length).
3. **Example 3**: Edge case (empty list `[]`, negative numbers, or cycle if applicable).

Format:

```ts
testCases: [
  {
    id: "<slug>-1",
    name: "Example 1: Standard list",
    input: { list: [1, 2, 3, 4, 5] },
    expected: [5, 4, 3, 2, 1],
    explanation: "Standard multi-node reversal.",
  },
  {
    id: "<slug>-2",
    name: "Example 2: Two nodes",
    input: { list: [1, 2] },
    expected: [2, 1],
    explanation: "Minimal list of length 2.",
  },
  {
    id: "<slug>-3",
    name: "Example 3: Empty list",
    input: { list: [] },
    expected: [],
    explanation: "Empty list should return null/empty.",
  },
];
```

---

### Step 7: Input Construction (`buildInput`)

AlgoTrace uses a discriminated union `ProblemInput`:

- **Explicit Linked Lists**:
  ```ts
  buildInput: (input: LinkedListTestCaseInput): ProblemInput => ({
    type: 'explicit',
    head: createLinkedList(input.list, input.pos),
  }),
  ```
- **Implicit Graphs / Virtual Lists** (e.g., Happy Number):
  ```ts
  buildInput: (input: { n: number }): ProblemInput => ({
    type: 'implicit',
    initialValue: input.n,
    getNext: (val: number) => getNextCalculation(val),
  }),
  ```

---

### Step 8: Validation Function (`validate`)

Tailor the `validate` function to the return contract of the problem:

#### Pattern A: Function Returns a `ListNode | null` (e.g., Reverse List, Merge Two Lists)

```ts
validate: (
  result: unknown,
  context: ValidationContext<LinkedListTestCaseInput, number[]>,
): ValidationResult => {
  const expected = context.testCase.expected;
  const resultNode =
    result instanceof ListNode ? result : (result as ListNode | null);
  const actualValues = resultNode ? linkedListToArray(resultNode).values : [];

  const passed =
    actualValues.length === expected.length &&
    actualValues.every((val, idx) => val === expected[idx]);

  return {
    passed,
    actual: actualValues,
    message: passed
      ? "Test passed successfully"
      : `Expected [${expected.join(", ")}], but got [${actualValues.join(", ")}]`,
  };
};
```

#### Pattern B: Function Mutates In-Place and Returns `void` (e.g., Reorder List)

```ts
validate: (
  result: unknown,
  context: ValidationContext<LinkedListTestCaseInput, number[]>,
): ValidationResult => {
  const originalHead = context.originalInput as ListNode | null;
  const expected = context.testCase.expected;
  const actualValues = originalHead
    ? linkedListToArray(originalHead).values
    : [];

  const passed =
    actualValues.length === expected.length &&
    actualValues.every((val, idx) => val === expected[idx]);

  return {
    passed,
    actual: actualValues,
    message: passed
      ? "Test passed successfully"
      : `Expected [${expected.join(", ")}], but got [${actualValues.join(", ")}]`,
  };
};
```

#### Pattern C: Function Returns a Primitive or Boolean (e.g., Linked List Cycle, Palindrome, Happy Number)

```ts
validate: (
  result: unknown,
  context: ValidationContext<LinkedListTestCaseInput, boolean>,
): ValidationResult => {
  const expected = context.testCase.expected;
  // STRICT EQUALITY: Never use Boolean(result) or loose == equality.
  // Falsy outputs like null, undefined, or 0 must NEVER match false.
  const passed = typeof result === "boolean" && result === expected;
  const formattedActual =
    result === null
      ? "null"
      : result === undefined
        ? "undefined"
        : String(result);

  return {
    passed,
    actual: result,
    message: passed
      ? "Test passed successfully"
      : `Expected ${expected}, but got ${formattedActual}`,
  };
};
```

---

### Step 9: Registry Verification

Verify that `src/problems/registry.ts` contains:

1. `import { <camelCase> } from './<slug>';`
2. `<camelCase>` inside `problemsList` array.
3. `<camelCase>` inside the `export { ... }` block.

---

### Step 10: Mandatory Verification Protocol

Before declaring completion or committing:

1. **TypeScript Type Check**:

   ```bash
   bun x tsc --noEmit
   ```

   _Requirement: Must exit with code 0 and zero compiler errors._

2. **Automated Unit Tests**:

   ```bash
   bun test
   ```

   _Requirement: All existing and new tests must pass._

3. **Browser Smoke Test**:
   - Navigate to `http://localhost:3000/workspace/<slug>`
   - Confirm description, examples, constraints, starter code, and testcases render.
   - Run code (Ctrl+Enter) to verify visualizer and result tabs.

---

### Step 11: Atomic Git Commit

Commit changes atomically with a standardized commit message:

```bash
git add src/problems/<slug>.ts src/problems/registry.ts
git commit -m "feat(problems): add LeetCode <number> - <title>"
```
