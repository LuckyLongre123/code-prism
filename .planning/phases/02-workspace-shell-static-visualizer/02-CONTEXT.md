# Phase 02: Workspace Shell & Static Visualizer - Context

**Gathered:** 2026-10-13  
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 2 delivers the complete interactive LeetCode-style workspace shell:

1. Resizable 3-panel split layout using `react-resizable-panels`.
2. Left Panel: Tabs for Problem Description, Editorial, and Submissions.
3. Top Right Panel: Monaco Editor with scalable language selector dropdown (TypeScript & JavaScript), fully configured IntelliSense/autocomplete, Format/Reset toolbar, and Run action bar.
4. Bottom Right Panel: Static Linked List visualizer rendered on a React Flow canvas with custom nodes, pointer badges, and dynamic test case switching tabs.

Execution in a Web Worker (Phase 3) and time-travel playback controls (Phase 4) are outside Phase 2 scope.

</domain>

<decisions>
## Implementation Decisions

### 1. Workspace Layout & Resizable Split Pane

- **D-01 (Nested 3-Panel Layout):** Perfectly replicate the real LeetCode workspace using `react-resizable-panels`.
  - **Horizontal Split:**
    - Left Panel: Problem Details (approx 40% default width, min constraint ~25%).
    - Right Panel: Editor & Visualizer (approx 60% default width).
  - **Vertical Split (inside Right Panel):**
    - Top Right: Monaco Editor (approx 60% default height, min constraint ~30%).
    - Bottom Right: Visualizer Canvas & Testcases (approx 40% default height, min constraint ~20%).
  - **Draggable Dividers:** All dividers are draggable with custom styled LeetCode divider handles and collapse toggles.

### 2. Panel Tabs & Navigation

- **D-02 (Left Panel Tabs):** Top tab bar featuring `[Description, Editorial, Submissions]`. `Description` is selected by default, displaying problem details, examples, and constraints.
- **D-03 (Bottom Right Panel Tabs):** Top tab bar featuring `[Visualizer, Testcases, Test Result]`. `Visualizer` is selected by default, rendering the React Flow graph.
- **D-04 (Testcase Dynamic Switcher):** Inside the visualizer panel, test case pills (`Case 1`, `Case 2`, etc.) allow immediate switching of the rendered initial linked list with automatic canvas recentering (`fitView`).

### 3. Monaco Editor Experience & Controls

- **D-05 (Scalable Language Selector):** Dropdown selector in the editor toolbar supporting both `TypeScript` and `JavaScript` initially. Underlying state and routing are decoupled so additional languages (e.g., Python) plug in effortlessly in v2.
- **D-06 (IntelliSense & Autocomplete Configuration):** Full IntelliSense enabled for v1. Inject `ListNode` class definitions (`val: number`, `next: ListNode | null`) and problem helpers via Monaco's TypeScript language defaults (`addExtraLib`) with `allowNonTsExtensions: true`.
- **D-07 (Custom Monaco Theme):** Custom LeetCode theme matching `#1A1A1A` background and gutter in dark mode, dynamically switching to clean `vs` theme when toggled to light mode.
- **D-08 (Toolbars & Actions):**
  - **Top Toolbar:** Language selector dropdown, Format Code button, Reset Code button.
  - **Bottom Action Bar:** Prominent "Run" button with keyboard shortcut tooltip (`Ctrl+Enter` / `Cmd+Enter`).

### 4. Visualizer Node & Canvas Aesthetics

- **D-09 (Custom Node Design):** Rounded rectangular card matching theme tokens (`bg-panel border-border text-foreground`) with centered monospace value.
- **D-10 (Pointer Badges):** Color-coded badge chips floating directly above nodes (e.g., `head` in teal `#00B8A3`, `curr`/`slow` in teal, `fast` in orange `#FFA116`).
- **D-11 (Edges & Cycle Rendering):** Directed arrow edges connecting nodes. Cycle back-edges rendered as smooth curved paths to the cycle entry node.
- **D-12 (Canvas Controls & Auto-Fit):** React Flow background with subtle dot grid, pan/zoom controls, and smooth initial centering with `fitView({ padding: 0.2 })`.

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing:**

### Architecture & Requirements

- `PRD.md` §3 — Workspace UI, Monaco Editor, and Visualizer requirements
- `.planning/PROJECT.md` — Tech stack constraints, decisions, and v1 full snapshot rules
- `GEMINI.md` — Key technical constraints (Web Worker separation, dynamic import of Monaco and React Flow)
- `.planning/REQUIREMENTS.md` — Requirements WORK-01 through WORK-04, EDIT-01 through EDIT-05, VIZ-01, VIZ-02, VIZ-05, VIZ-09

### Libraries & Integration

- `react-resizable-panels` — Nested horizontal/vertical split pane configuration
- `@monaco-editor/react` — Dynamic client-only Monaco mounting with custom themes and TypeScript extraLibs
- `@xyflow/react` / `reactflow` — React Flow canvas, custom node types, custom edge markers

</canonical_refs>

<code_context>

## Existing Code Insights

### Reusable Assets

- `src/types/index.ts` — `ProblemDef`, `TestCase`, `ProblemInput` discriminated union, `NodeData`, `Frame`
- `src/lib/data-structures/linked-list/index.ts` — `createLinkedList`, `linkedListToArray`, `detectCycle`
- `src/problems/registry.ts` — `getProblemById`, `getAllProblems`
- `src/lib/store/theme-store.ts` — Zustand store for reactive dark/light theme synchronization
- `src/components/navbar/Navbar.tsx` — Global header with theme toggle
- `src/components/visualizer/VisualizerMount.tsx` — Decoupled visualizer shell adapter

### Established Patterns

- Semantic Tailwind color tokens (`bg-background`, `bg-panel`, `border-border`, `text-foreground`, `text-muted`, `text-easy`, `text-medium`, `text-hard`)
- Dynamic import with `ssr: false` for client-only components (`@monaco-editor/react`, React Flow)
- Client-side static page generation with Next.js 16 App Router (`generateStaticParams`, `await params`)

### Integration Points

- Replace the stub in `src/app/workspace/[id]/WorkspaceContent.tsx` with the nested 3-panel split layout using `react-resizable-panels`.
- Replace the preview code stub in `src/components/visualizer/VisualizerMount.tsx` with the real React Flow visualizer canvas.

</code_context>

<specifics>
## Specific Ideas
- The workspace must feel immediately familiar to LeetCode users: dark neutral tones, resizable split panels, tabs above problem description, language dropdown on the editor, and a live visual representation of the linked list underneath.
- Switching test cases in the test case tab immediately regenerates the linked list nodes on the canvas.

</specifics>

<deferred>
## Deferred Ideas
- Code execution in Web Worker and step recording — Phase 3
- Time-travel player controls (Play, Pause, Step Forward/Back, Scrub slider) — Phase 4
- Python and other language execution engines — Post-v1 / Phase 5+

</deferred>

---

_Phase: 02-Workspace Shell & Static Visualizer_  
_Context gathered: 2026-10-13_
