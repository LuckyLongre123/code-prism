# Quick Task 261106-sig: Secure Sandbox & Implicit Graph Visualizer - Plan

**Status:** COMPLETED
**Owner:** GSD Executor

## Tasks

- [x] Task 1: Web Worker Sandbox Stripping & Main Thread Guillotine Timeout
  - Add API deletions (`self.fetch = undefined; self.XMLHttpRequest = undefined; self.indexedDB = undefined; self.localStorage = undefined;`) in `src/lib/worker/executor.worker.ts`.
  - Update `EXEC_TIMEOUT = 3000` in `src/lib/worker/executor-client.ts`, enforce worker termination, instant recreation via `getOrCreateWorker()`, and dispatch TLE diagnostic.

- [x] Task 2: Engine Payload Data Purity
  - Ensure execution frames preserve raw primitive variables (`{ slow: number, fast: number }`) in `frame.variables` without synthesizing fake `ListNode` wrappers.

- [x] Task 3: ImplicitGraphVisualizer Component & Dynamic Mount
  - Build `src/components/visualizer/ImplicitGraphVisualizer.tsx` with horizontal sequence transition cards, cycle detection indicators, and dynamic pointer badges (`slow`, `fast`).
  - Wire into `src/components/visualizer/VisualizerFactory.tsx` for `type === 'implicit-graph'`.

- [x] Task 4: Database Update & Problem Registry Sync
  - Update `happy-number` in MongoDB to set `visualizerConfig.type = 'implicit-graph'`.
  - Update `src/problems/happy-number.ts` and `src/problems/catalog-fallback.json`.

- [x] Task 5: Testing & Verification
  - Add tests in `src/components/visualizer/__tests__/implicit-graph-visualizer.test.ts`.
  - Verify worker security stripping.
  - Run `tsc --noEmit` and `bun test`.
