# NEXT AGENT: READ THIS ENTIRE FILE BEFORE EXECUTING PHASE 4 OR 5.

## 🛑 STRICT DIRECTIVE FOR NEXT AGENT

Do NOT start writing code blindly. Read this complete handoff document and check `.planning/debug/universal-engine-architecture.md` before proceeding to **Phase 4 (Seeding Script)** or **Phase 5 (UI Refactor & Zero-DB-Call Playback)**.

---

## 📍 Exact Application State & What Was Accomplished

The application is undergoing an architectural overhaul to scale from a hardcoded 8-problem Linked List debugger to a database-driven, 303-problem universal visualizer platform for Arrays, Trees, Graphs, Two Pointers, Sliding Window, and Dynamic Programming.

### ✅ Completed in Phase 1 (Database & Caching Infrastructure)

1. **Installed Dependency**:
   - `mongoose@9.11.3` installed in `package.json`.
2. **MongoDB Connection Pooling (`src/lib/db/connect.ts`)**:
   - Implements singleton connection cache (`global.mongooseCache`) for Next.js App Router (serverless / Node runtime).
   - Configured with `maxPoolSize: 10`, `serverSelectionTimeoutMS: 5000`, `bufferCommands: false`.
   - Returns `null` gracefully if `MONGODB_URI` is omitted, allowing seamless fallback.
3. **Universal Problem Schema (`src/lib/db/models/Problem.ts`)**:
   - Fields: `slug`, `title`, `difficulty`, `topic`, `description`, `starterCode` (`typescript`, `javascript`, `cpp`), `testCases`.
   - **`engineConfig` Object**:
     - `paramTypes`: e.g. `['ListNode']`, `['BinaryTreeNode']`, `['number[]', 'number']`.
     - `returnType`: e.g. `'ListNode'`, `'BinaryTreeNode'`, `'boolean'`, `'number'`, `'void-mutate'`.
     - `fnName`: Function name called inside the execution wrapper.
     - `visualizerInstructions`: `{ type: 'linked-list' | '1d-array' | 'binary-tree' | 'graph' | 'matrix' | 'code-only', ... }`.
     - `constraints`: Input bounds.
4. **Caching & Repository Layer (`src/lib/db/repository.ts`)**:
   - Uses Next.js App Router `unstable_cache` with revalidation tag `['problems']`.
   - **Resilient Fallback**: If MongoDB is not connected or empty, it automatically pulls and converts the built-in curated problems into `UniversalProblem` models.
5. **RESTful API Endpoints**:
   - `GET /api/problems`: `src/app/api/problems/route.ts` with filters (`topic`, `difficulty`, `search`) and pagination (`page`, `limit`).
   - `GET /api/problems/[slug]`: `src/app/api/problems/[slug]/route.ts`.

---

### ✅ Completed in Phase 2 (Universal Execution Engine & Drivers)

1. **Tree Data Structure Abstraction (`src/lib/data-structures/tree/index.ts`)**:
   - Provides standard `TreeNode` class, `createBinaryTree(values)` (LeetCode level-order array parser), and `binaryTreeToArray(root)`.
   - Exported from `src/lib/data-structures/index.ts`.
2. **Universal Driver Factory (`src/lib/engine/driver-factory.ts`)**:
   - `UniversalEngineDriver`: Dynamically deserializes inputs and validates outputs according to `engineConfig`.
   - Supports `ListNode`, `CyclicListNode`, `BinaryTreeNode`, `number[]`, primitives, and in-place `void-mutate` mutations.
   - `createUniversalProblemDef`: Adapts MongoDB problem documents into the application's `ProblemDef` interface without modifying the Monaco or execution pipeline.
3. **Web Worker Integration (`src/lib/worker/executor.worker.ts`)**:
   - `ExecuteRequest` accepts `engineConfig`. If provided without a static problem file, the worker instantiates `createUniversalProblemDef` on the fly.
4. **Tests & Build**:
   - Unit tests: `src/lib/engine/__tests__/universal-driver.test.ts` (5 tests passing).

---

### ✅ Completed in Phase 3 (Universal Visualizer Factory & Debugger Decoupling)

1. **Universal Visualizer Factory (`src/components/visualizer/VisualizerFactory.tsx`)**:
   - Reads `problem.engineConfig.visualizerInstructions.type` (or `problem.visualizerType`):
     - `case 'linked-list'`: Mounts `LinkedListVisualizer`.
     - `case '1d-array'` | `'array'`: Mounts `ArrayVisualizer`.
     - `case 'binary-tree'` | `'tree'`: Mounts `TreeVisualizer`.
     - `case 'code-only'` | `default`: Mounts `CodeOnlyVisualizer`.
   - `VisualizerMount.tsx` now delegates directly to `VisualizerFactory`.
2. **New Data-Structure Visualizers**:
   - `src/components/visualizer/ArrayVisualizer.tsx`: Flex-box cells with index numbers, floating pointer indicators (`left`, `right`, `mid`), narrative step banner, and time-travel controls.
   - `src/components/visualizer/TreeVisualizer.tsx`: Binary tree visualization using React Flow (`@xyflow/react`) with coordinate tree hierarchy calculations.
   - `src/components/visualizer/CodeOnlyVisualizer.tsx`: Fallback execution sandbox showing standard output, live variables per step, and full debugging capabilities without a canvas.
3. **Decoupled Time-Travel Debugger (`src/components/player/TimeTravelPlayer.tsx`)**:
   - Scrubber, playback engine, step controls, and `LocalVariablesPanel.tsx` are 100% agnostic of data structure representation. They operate purely on generic `Frame[]` stored in Zustand memory.
4. **Tests & Build Verification**:
   - `bunx tsc --noEmit`: 0 errors.
   - `bun test`: **169 pass / 0 fail** across 33 test suites.
   - `bun run build`: Production build succeeded in 3.1s with 0 errors across 18 static/dynamic routes.

---

## 🎯 PENDING TASKS FOR NEXT AGENT

### 1. Execute Phase 4: Migration Script & Seeding

- **Source Data**: The complete catalog of 303 problems is located in `ALL_PROBLEM_BACKLOG.md` (spanning Array/String, Two Pointers, Fast/Slow Pointers, Sliding Window, DP, Graphs, Trees).
- **Goal**: Create a robust script `scripts/seed-problems.ts` (or `scripts/seed-problems.js`) runnable via `bun run scripts/seed-problems.ts`.
- **Implementation Requirements**:
  1. Parse or import the 303 problems from `ALL_PROBLEM_BACKLOG.md` (or a structured JSON/JS data file).
  2. For each problem, construct a valid `Problem` document matching `src/lib/db/models/Problem.ts`:
     - `slug`: formatted slug (e.g. `merge-sorted-array`).
     - `title`: e.g. "Merge Sorted Array".
     - `difficulty`: `'Easy' | 'Medium' | 'Hard'`.
     - `topic`: e.g. `'Array / String'`, `'Two Pointers'`, `'Sliding Window'`.
     - `description`: Markdown problem statement.
     - `starterCode`: Template code for typescript, javascript, cpp.
     - `testCases`: Generic testcases with `input` and `expected`.
     - `engineConfig`:
       - If visualizer exists (e.g. Arrays / Two Pointers / Sliding Window): `{ visualizerInstructions: { type: '1d-array' }, ... }`.
       - If Linked List: `{ visualizerInstructions: { type: 'linked-list' }, ... }`.
       - If Tree: `{ visualizerInstructions: { type: 'binary-tree' }, ... }`.
       - All other problems (DP, Graph, Matrix, etc.): Default to `{ visualizerInstructions: { type: 'code-only' }, ... }`.
  3. Bulk upsert into MongoDB (`ProblemModel.bulkWrite` or `findOneAndUpdate` with `upsert: true`) using `MONGODB_URI` from `.env.local`.
  4. Ensure existing 8 curated problems retain their rich step testcases and custom constraints.

### 2. Execute Phase 5: UI Refactor & Zero-DB-Call Playback

- **Update Problem List Page (`src/app/page.tsx` or `src/app/problems/page.tsx`)**:
  - Connect the problem browser to `/api/problems` (or `getCachedProblems()`).
  - Provide topic filters (All, Array, Two Pointers, Sliding Window, Linked List, Tree, DP, Graph).
  - Provide difficulty filters (Easy, Medium, Hard) and search input.
  - Implement pagination (e.g. 20 or 50 problems per page).
- **Ensure Zero DB Calls on Scrubbing**:
  - Verify that during time-travel debugging (`TimeTravelPlayer`), no network requests or DB queries are dispatched. All playback is driven strictly in-memory from `useExecutionStore.getState().frames`.
- **Verify Fallback UI**:
  - Open a newly seeded 'code-only' problem (e.g. `/workspace/merge-sorted-array` or a DP problem) in the browser.
  - Verify that the app mounts `CodeOnlyVisualizer`, runs user code, displays output in the terminal, and allows time-travel stepping without crashes.

---

## 🧪 Verification Commands to Run Before Resuming

```bash
# 1. Verify TypeScript types
bunx tsc --noEmit

# 2. Run unit tests
bun test

# 3. Test production build
bun run build
```

**Git Commits Reference**:

- `c1e24be`: `feat(arch): phase 1 & 2 - mongoose schema, unstable_cache repository, API endpoints, and universal engine driver`
- `099898d`: `feat(visualizer): phase 3 - universal visualizer factory, array visualizer, tree visualizer, and code-only visualizer`
