# Phase 1: Problem Library & Project Foundation - Context

**Gathered:** 2026-10-10
**Status:** Ready for planning

<domain>
## Phase Boundary

User can browse and select from a list of pre-configured linked-list problems on a LeetCode-inspired problem set dashboard. The ProblemDef config system, registry, list-building utilities, and workspace navigation route `/workspace/[id]` are established with working stubs for LinkedList Cycle, Middle of LinkedList, and Reorder List.
</domain>

<decisions>
## Implementation Decisions

### ProblemDef Schema & Test Cases

- **D-01 (Test Cases Input Structure):** Test cases represent linked list inputs as `{ list: number[], pos?: number }` where `pos` is the 0-indexed tail target for cycles (`-1` or `undefined` for linear lists). A shared utility `createLinkedList(values: number[], pos?: number)` constructs the nodes and cycle links.
- **D-02 (Visualizer Type Union):** `ProblemDef` enforces a discriminated union on `visualizerType: 'linked-list' | 'mutation' | 'implicit-array'` so downstream engines and visualizers have strict typing for inputs.
- **D-03 (Validation Contract):** Problem-specific validation function in `ProblemDef`: `validate(result: unknown, context: ValidationContext): { passed: boolean; message?: string }` comparing result or mutated head.
- **D-04 (File & Registry Organization):** Single file per problem (`src/problems/[id].ts`) exporting `ProblemDef`, with `src/problems/registry.ts` aggregating into a typed lookup map. Shared list builders and `ListNode` definition in `src/lib/linked-list/` and `src/types/index.ts`.

### Problem Status & Progress Storage

- **D-05 (Client-Side Persistence):** LocalStorage-backed Zustand store (`useProblemStore`) managing solved problem IDs (`Set<string>`), allowing marking problems as solved/unsolved, initializing with an empty set.
- **D-06 (Minimalist Filter Contract):** Stick strictly to the UI-SPEC contract: Category tabs (`All Problems`, `Pointer Tracking`, `Mutation/Reordering`, `Implicit Lists`) + Search bar, with no redundant status dropdown cluttering the UI.

### Workspace Route Handoff

- **D-07 (Route Pattern):** Dynamic route `/workspace/[id]` (e.g. `/workspace/linked-list-cycle`), conforming to Next.js App Router conventions.
- **D-08 (Phase 1 Workspace Shell):** Renders a problem detail stub displaying top navbar, "Back to Problem Library" navigation, problem title, difficulty badge, and formatted description, serving as the mounting point for Phase 2's Monaco editor and React Flow canvas.

### Initial Problem Boilerplates & Templates

- **D-09 (Starter Code Format):** TypeScript function signature with full type annotations and JSDoc comments explaining `ListNode` (e.g., `function hasCycle(head: ListNode | null): boolean { ... }`).
- **D-10 (Problem Content Depth):** Full LeetCode-standard depth for all 3 initial problems (Cycle, Middle, Reorder List): detailed descriptions, examples with list representations and explanations, constraints, and edge case test cases (empty list, single node, multi-node cycle, etc.).

### the agent's Discretion

- Standard test cases count (at least 3-4 realistic test cases per problem covering regular + edge cases).
- Clean styling of `/workspace/[id]` stub matching the dark-mode aesthetic of `01-UI-SPEC.md`.

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project & Roadmap

- `.planning/PROJECT.md` — Core value, technical constraints, MAX_FRAMES, MAX_EXECUTION_TIME, tech stack.
- `.planning/REQUIREMENTS.md` § PROB, § CFG — Requirements PROB-01, PROB-02, PROB-03, CFG-01.
- `.planning/ROADMAP.md` § Phase 1 — Phase 1 goals and success criteria.
- `GEMINI.md` — Project conventions, directory structure, constraints.

### UI & Design System

- `.planning/phases/01-problem-library-project-foundation/01-UI-SPEC.md` — UI design contract (LeetCode table aesthetic, dark mode 60/30/10 colors, typography, spacing scale).

</canonical_refs>

<code_context>

## Existing Code Insights

### Reusable Assets

- `src/app/globals.css` — Tailwind v4 configuration with CSS variables.
- `src/app/layout.tsx` — Root layout with font imports and metadata.

### Established Patterns

- Next.js 16 App Router with TypeScript.
- Tailwind CSS v4 styling with dark mode as default.

### Integration Points

- `src/app/page.tsx` — Problem Library Dashboard (main landing route `/`).
- `src/app/workspace/[id]/page.tsx` — Dynamic problem detail workspace route.
- `src/types/index.ts` — Core type definitions (`ProblemDef`, `TestCase`, `ListNode`, `Difficulty`, `Category`).
- `src/problems/registry.ts` — Registry indexing all problem definitions.
- `src/lib/linked-list/` — Linked list node creation and serialization utilities.

</code_context>

<specifics>
## Specific Ideas

- LeetCode "Problem Set" page aesthetic.
- Clean tabular view on desktop with status, title, category, difficulty, and "Solve Problem" CTA.
- Stacks into responsive cards on mobile with zero lag and high touch targets.
- Instant client-side search filtering and category switching.

</specifics>

<deferred>
## Deferred Ideas

- Full split-pane workspace with Monaco editor and React Flow canvas (Phase 2).
- Sandboxed Web Worker execution engine and Babel AST instrumentation (Phase 3).
- Time-travel player controls and slider scrubbing (Phase 4).
- Full 7 problem set with implicit linked list support (Phase 5).
- Animated edges, variables panel, and friendly error banners (Phase 6).

</deferred>

---

_Phase: 1-Problem Library & Project Foundation_
_Context gathered: 2026-10-10_
