# Quick Task 261106-sig: Secure Sandbox & Implicit Graph Visualizer - Context

**Gathered:** 2026-11-06T17:37:03+05:30
**Status:** Ready for planning

## User Preferences & Alignments

1. **Frontend Visualizer Layout (`ImplicitGraphVisualizer`)**:
   - **Horizontal Sequence Bubbles with Pointer Badges**: Display the mathematical value sequence transitions (e.g. `19` ➔ `82` ➔ `68` ➔ `100` ➔ `1`) as clean modern cards/bubbles with 'slow' and 'fast' pointer badges hovering dynamically over their current numbers based on step timeline.
   - Abandon the hacky fake `ListNode` adapter pattern.

2. **Web Worker Sandbox Security & Guillotine**:
   - **Environment Stripping**: Strip harmful browser APIs (`fetch`, `XMLHttpRequest`, `indexedDB`, `localStorage`) at the very top of `executor.worker.ts`.
   - **Guillotine Watchdog**: Defense-in-depth with 3000ms main thread `setTimeout` in `executor-client.ts` which calls `worker.terminate()`, recreates worker, and sets TLE error; plus in-worker 1000 step frame limit.

3. **Data Purity**:
   - The engine and tracker record pure primitive variable values in `variables` map (`{ slow: number, fast: number }`) across execution frames without wrapping into fake heap nodes.

4. **Database & Registry Synchronization**:
   - Update MongoDB document for `happy-number` to set `visualizerConfig.type = 'implicit-graph'`.
   - Synchronize local fallback definitions in `src/problems/happy-number.ts` and `src/problems/catalog-fallback.json` to match.

