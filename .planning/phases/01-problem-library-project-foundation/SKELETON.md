# Walking Skeleton — AlgoTrace

**Phase:** 1
**Generated:** 2026-10-10

## Capability Proven End-to-End

A user can visit the AlgoTrace problem set dashboard in dark or light mode, browse and search linked list problems, filter by category, see problem metadata (difficulty, category, solved status), and click "Solve Problem" to navigate to the dynamic workspace route `/workspace/[id]` with full problem context loaded.

## Architectural Decisions

| Decision                      | Choice                                                   | Rationale                                                                                                                             |
| ----------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Framework                     | Next.js 16 App Router (React 19)                         | Server components by default, fast dynamic routing for `/workspace/[id]`, zero layout shift                                           |
| Styling                       | Tailwind CSS v4                                          | Zero-runtime CSS, dark mode native support via classes/variables, responsive utility-first design                                     |
| State Management              | Zustand with LocalStorage persistence                    | Lightweight (<2KB), minimal boilerplate, supports client-side persistence for problem solve status                                    |
| Icons                         | Lucide React                                             | Clean, scalable SVG icons with accessible labeling                                                                                    |
| Problem Configuration         | Type-safe `ProblemDef` configs with Discriminated Unions | Standalone declarative files in `src/problems/[id].ts` aggregated via `registry.ts`; adding new problems requires zero engine changes |
| Execution Sandboxing (Target) | Web Worker + JS Proxy + Babel AST (Phase 3)              | Never runs untrusted user code on the main UI thread; Proxy intercepts `.next` mutations                                              |
| Visualization Canvas (Target) | React Flow (Phase 2)                                     | Declarative node graph layout with custom node components and smooth pan/zoom                                                         |

## Stack Touched in Phase 1

- [x] Project scaffold (Next.js 16, TypeScript 5, Tailwind CSS v4, bun/npm runner)
- [x] Routing — `/` (Problem Library Dashboard) and `/workspace/[id]` (Workspace problem detail stub)
- [x] State / Data — Zustand store persisting solved problem progress to LocalStorage; ProblemDef registry lookup
- [x] UI — Interactive LeetCode-style problem table/cards, search filter, category tabs, dark/light mode toggle
- [x] Local run command — `npm run dev` or `bun dev`

## Out of Scope (Deferred to Later Slices)

- Monaco editor pre-loaded with solution template (Phase 2)
- React Flow interactive visualizer canvas & custom ListNode nodes (Phase 2)
- Split-pane resizable layout (Phase 2)
- Sandboxed Web Worker execution & Babel AST instrumentation (Phase 3)
- Time-travel debugger slider & step controls (Phase 4)
- Implicit linked list problems & remaining 4 problem configs (Phase 5)
- Variables tab, edge flash animations, error banner UX (Phase 6)

## Subsequent Slice Plan

- Phase 2: Workspace Shell & Static Visualizer (Split-pane, Monaco editor, static React Flow node graph)
- Phase 3: Sandbox Execution Engine (Web Worker execution, Proxy mutation interceptor, Babel AST trace injection)
- Phase 4: Time-Travel Player (Zustand player store, playback scrubber slider, play/pause/step controls)
- Phase 5: Full Problem Library & Implicit Lists (All 7 problems, getNext abstraction for Happy Number / Find Duplicate, cycle layout)
- Phase 6: Polish, Variables Panel & Error UX (Live variable tracking, edge animation on traversal, jump to crash line)
