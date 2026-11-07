# AlgoTrace Architecture Specification: Transition to Database-Driven Universal Visualizer Platform

## 1. Executive Summary & Problem Context

AlgoTrace is evolving from a specialized Linked List debugging tool (8-20 problems) to an enterprise-grade, 300+ Data Structures & Algorithms visualizer platform supporting Arrays, Two Pointers, Sliding Window, Trees, Graphs, Dynamic Programming, and Tries.

In the previous version, each problem required an individual `.ts` file containing manual `buildInput`, `validate`, AST instrumentation glue, and layout logic. While clean for 8 linked-list problems, scaling to 300+ problems across diverse data structures causes severe maintenance bottlenecks.

## 2. Core Architectural Pillars

### Pillar 1: MongoDB & Caching Infrastructure (Phase 1)

- **Connection Management (`src/lib/db/connect.ts`)**:
  - Global singleton connection cache for Next.js App Router serverless / Node runtimes.
  - Connection pooling with `maxPoolSize: 10`, `serverSelectionTimeoutMS: 5000`, and `bufferCommands: false`.
  - Resilient graceful degradation: If `MONGODB_URI` is not configured (e.g., in CI or unit tests), the system falls back to the in-memory built-in seed catalog without crashing.
- **Universal Problem Model (`src/lib/db/models/Problem.ts`)**:
  - `slug`: Unique index for clean URL routing (`/workspace/[slug]`).
  - `title`, `difficulty` (`'Easy' | 'Medium' | 'Hard'`), `topic` (`'Linked List' | 'Binary Tree' | 'Array' | 'Graph' | 'Dynamic Programming' | ...`).
  - `description`: Markdown content.
  - `starterCode`: Code stubs for `typescript`, `javascript`, and `cpp`.
  - `testCases`: Array of generic `{ id, name?, input, expected, isHidden? }`.
  - `engineConfig`:
    - `paramTypes`: e.g. `['ListNode']`, `['BinaryTreeNode']`, `['number[]', 'number']`.
    - `returnType`: e.g. `'ListNode'`, `'boolean'`, `'number'`, `'number[]'`, `'void-mutate'`.
    - `visualizerInstructions`: Dynamic instructions for frontend canvas (`type`: `'linked-list' | '1d-array' | 'binary-tree' | 'graph' | 'matrix' | 'code-only'`).
    - `fnName`: Function name to invoke inside the worker wrapper.
    - `constraints`: Standard bounds for inputs.
- **Data Access & Caching Layer (`src/lib/db/repository.ts`)**:
  - Wrapped with Next.js App Router `unstable_cache` with revalidation tag `['problems']`.
  - Exposes RESTful API endpoints:
    - `GET /api/problems`: List all problems with pagination, topic filtering, and difficulty filters.
    - `GET /api/problems/[slug]`: Retrieve full problem detail with engineConfig and test cases.

### Pillar 2: Universal Execution Engine & Drivers (Phase 2)

- **Universal Driver Factory (`src/lib/engine/driver-factory.ts`)**:
  - **Dynamic Input Deserializer**:
    - `ListNode` / `CyclicListNode`: Converts array `[1, 2, 3]` or `{ values, pos }` into instrumented `ListNode` proxy chains.
    - `BinaryTreeNode`: Deserializes level-order array `[3, 9, 20, null, null, 15, 7]` into instrumented `TreeNode` proxies (`{ val, left, right }`).
    - `number[]` / `string[]`: Wraps arrays with Proxy trackers for index access/mutation detection.
    - Primitive scalars (`number`, `string`, `boolean`): Passed directly with variable scope tracking.
  - **Universal Validator**:
    - Automatically checks equality according to `returnType`.
    - Supports `'void-mutate'` by checking mutations on the targeted input parameter (e.g. `head` in `reorderList` or array in-place sorts).
    - Strict boolean validation rejecting falsey coercions.
  - **Worker Integration**:
    - Worker accepts `engineConfig` alongside user code.
    - Wrapper function is synthesized dynamically:
      ```javascript
      const solve = (${fnName});
      return solve(...deserializedArgs);
      ```

### Pillar 3: Resilient Transition Strategy

- To ensure zero downtime and 100% test suite stability:
  1. The Repository checks MongoDB if `MONGODB_URI` is provided and connected.
  2. If MongoDB is not yet seeded or unreachable, the Repository serves the existing curated catalog automatically converted to `UniversalProblem` models.
  3. All existing unit tests continue to pass without requiring a live external MongoDB server during test runs.
