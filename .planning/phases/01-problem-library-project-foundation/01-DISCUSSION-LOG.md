# Phase 1: Problem Library & Project Foundation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-10-10
**Phase:** 1-problem-library-project-foundation
**Areas discussed:** ProblemDef Schema & Test Cases, Problem Status & Progress Storage, Workspace Route Handoff, Initial Problem Boilerplates & Templates

---

## ProblemDef Schema & Test Cases

| Option                   | Description                                                  | Selected |
| ------------------------ | ------------------------------------------------------------ | -------- |
| Array values + pos index | `{ list: [3, 2, 0, -4], pos: 1 }` with helper to build graph | ✓        |
| Raw serialized nodes     | Explicit nodes `{ id, val, next }` in config                 |          |
| You decide               | Implement cleanest structure                                 |          |

**User's choice:** Array values + pos index: e.g. `{ list: [3, 2, 0, -4], pos: 1 }`, with a standard helper to build the ListNode graph.  
**Notes:** Provides a standard representation for linear and cyclic linked lists.

| Option                     | Description                                                                    | Selected |
| -------------------------- | ------------------------------------------------------------------------------ | -------- |
| Strict Discriminated Union | `'linked-list' \| 'mutation' \| 'implicit-array'` enforcing builder signatures | ✓        |
| Loose enum property        | `visualizerType` string field with generic builder                             |          |
| You decide                 | Best TypeScript autocomplete                                                   |          |

**User's choice:** Strict Discriminated Union (User skipped question; accepted recommended choice).

| Option                             | Description                                                          | Selected |
| ---------------------------------- | -------------------------------------------------------------------- | -------- |
| Problem-specific validate function | `validate(result, context) => { passed: boolean; message?: string }` | ✓        |
| Standard engine matcher            | Built-in list comparator                                             |          |
| You decide                         | Flexible for in-place mutations                                      |          |

**User's choice:** Problem-specific validate function in ProblemDef comparing result or mutated head.

| Option                  | Description                                           | Selected |
| ----------------------- | ----------------------------------------------------- | -------- |
| Single file per problem | `src/problems/[id].ts` with `registry.ts` aggregating | ✓        |
| Folder per problem      | `src/problems/[id]/index.ts` with sub-files           |          |
| You decide              | Follow GEMINI.md convention                           |          |

**User's choice:** Single file per problem (`src/problems/[id].ts`) exporting `ProblemDef`, with `registry.ts` aggregating into a lookup map.

---

## Problem Status & Progress Storage

| Option                            | Description                           | Selected |
| --------------------------------- | ------------------------------------- | -------- |
| LocalStorage-backed Zustand store | Persists problem solve status locally | ✓        |
| In-memory static state            | Hardcoded or reset on reload          |          |
| You decide                        | Simplest and responsive               |          |

**User's choice:** LocalStorage-backed Zustand store (`useProblemStore`).

| Option                    | Description                                   | Selected |
| ------------------------- | --------------------------------------------- | -------- |
| Stick to UI-SPEC contract | Category tabs + Search bar (no extra clutter) | ✓        |
| Add Status filter         | Optional status dropdown next to search       |          |
| You decide                | Keep UI minimalist and LeetCode-like          |          |

**User's choice:** You decide — stick to UI-SPEC contract for clean minimalist layout.

---

## Workspace Route Handoff

| Option                               | Description                                      | Selected |
| ------------------------------------ | ------------------------------------------------ | -------- |
| Dynamic route `/workspace/[id]`      | Clean URLs (e.g. `/workspace/linked-list-cycle`) | ✓        |
| Query parameter `/workspace?id=[id]` | Single page component with `useSearchParams`     |          |
| You decide                           | Standard App Router pattern                      |          |

**User's choice:** Dynamic route `/workspace/[id]`.

| Option                     | Description                                             | Selected |
| -------------------------- | ------------------------------------------------------- | -------- |
| Clean problem detail stub  | Displays navbar, back button, title, badge, description | ✓        |
| Minimal placeholder banner | Simple "coming in Phase 2" banner                       |          |
| You decide                 | Seamless navigation                                     |          |

**User's choice:** Clean problem detail stub ready for Phase 2's split-pane.

---

## Initial Problem Boilerplates & Templates

| Option                                    | Description                                          | Selected |
| ----------------------------------------- | ---------------------------------------------------- | -------- |
| TypeScript template with JSDoc / TS types | `function hasCycle(head: ListNode \| null): boolean` | ✓        |
| Pure JavaScript template                  | `function hasCycle(head)` with JSDoc                 |          |
| You decide                                | Standard LeetCode signature                          |          |

**User's choice:** TypeScript template with JSDoc / TS types.

| Option                         | Description                                               | Selected |
| ------------------------------ | --------------------------------------------------------- | -------- |
| Full LeetCode-standard content | Realistic descriptions, edge cases, examples, constraints | ✓        |
| Minimal stub content           | One-sentence description, 1 simple test case              |          |
| You decide                     | Representative of real problems                           |          |

**User's choice:** Full LeetCode-standard content for Cycle, Middle, and Reorder List.

---

## the agent's Discretion

- Standard test case coverage across all 3 problems (including empty list and single node edge cases).
- Strict adherence to the `01-UI-SPEC.md` design contract for typography, colors, and responsive layout.

## Deferred Ideas

- Monaco editor integration (Phase 2).
- React Flow visualizer canvas (Phase 2).
- Web Worker sandbox execution (Phase 3).
- Time-travel player controls (Phase 4).
- Remaining 4 problems (Cycle II, Palindrome, Happy Number, Find Duplicate) (Phase 5).
