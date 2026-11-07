---
phase: 6
slug: 06-polish-variables-panel-error-ux
status: draft
shadcn_initialized: false
preset: none
created: 2026-10-24
---

# Phase 6 — UI Design Contract

> Visual and interaction contract for frontend Phase 6: Polish, Variables Panel & Error UX.
> Generated for planner, executor, and UI checker compliance.

---

## Design System

| Property          | Value                                                                            |
| ----------------- | -------------------------------------------------------------------------------- |
| Tool              | none (Tailwind CSS v4 custom theme tokens)                                       |
| Preset            | not applicable                                                                   |
| Component library | custom (React Flow @xyflow/react, react-rnd, Monaco Editor)                      |
| Icon library      | lucide-react                                                                     |
| Font              | -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif, and font-mono |

---

## Spacing Scale

Declared values (strictly multiples of 4):

| Token | Value | Usage                                                         |
| ----- | ----- | ------------------------------------------------------------- |
| xs    | 4px   | Icon gaps, badge padding, inline indicator margins            |
| sm    | 8px   | Button padding-y, card gaps, tab item spacing, chip gaps      |
| md    | 16px  | Container padding, panel margins, card padding, modal gutters |
| lg    | 24px  | Section padding, drawer padding, banner padding               |
| xl    | 32px  | Major component gaps, visualizer dock separation              |
| 2xl   | 48px  | Canvas margin bounds, top-level layout spacing                |
| 3xl   | 64px  | Page boundary gutters                                         |

Exceptions: none

---

## Typography

| Role              | Size | Weight         | Line Height |
| ----------------- | ---- | -------------- | ----------- |
| Caption / Pill    | 11px | 600 (Semibold) | 1.2         |
| Label / Monospace | 13px | 400 (Regular)  | 1.4         |
| Body              | 14px | 400 (Regular)  | 1.5         |
| Heading           | 18px | 600 (Semibold) | 1.25        |

Declared font sizes: 4 (11px, 13px, 14px, 18px)  
Declared font weights: 2 (Regular 400, Semibold 600)  
Font families:

- Primary UI: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
- Code, Variables, Graph Node Values, Stdout: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`

---

## Color

| Role                | Dark Theme   | Light Theme  | Usage                                                                              |
| ------------------- | ------------ | ------------ | ---------------------------------------------------------------------------------- |
| Dominant (60%)      | `#1A1A1A`    | `#FFFFFF`    | Canvas background, workspace page backgrounds                                      |
| Secondary (30%)     | `#262626`    | `#F7F7F8`    | Left panel, editor container, dock, card surfaces, borders (`#303030` / `#E5E5E5`) |
| Accent (10%)        | Listed below | Listed below | Strictly reserved for semantic UI items below                                      |
| Destructive / Error | `#EF4444`    | `#DC2626`    | Offending line tint, crash banner, error pip, crash scrubber                       |

### Accent Color Reservations (Strictly Defined)

Accent colors are NOT used for generic interactive buttons. They are strictly reserved for:

1. **Easy Green (`#00B8A3` / `#22C55E`):**
   - Primary `Run Code` action button
   - `slow`, `curr`, `head` pointer badges & focus rings
   - Mutated edge 300ms flash (`#10B981`)
   - Accepted / Pass test status pill
2. **Amber Accent (`#FFA116`):**
   - `fast` pointer badge & focus rings
   - Cycle back-edge stroke & self-loop arcs
   - `Time Limit Exceeded` (TLE) status pill
3. **LeetCode Blue (`#0A84FF` / `#3B82F6`):**
   - `prev` pointer badge & focus rings
   - Interactive focus highlight when clicking a variable row
4. **Destructive Red (`#EF4444`):**
   - Monaco offending line highlight (`#EF444420` tint + `#EF4444` gutter glyph)
   - Pinned Crash Warning Banner above Visualizer Canvas
   - Timeline Scrubber crash step pip
   - `Wrong Answer` / `Runtime Error` status pill

---

## Visual Hierarchy & Focal Points

1. **Workspace Visual Focal Point:**
   - Visualizer Canvas (center) and Monaco Code Editor active execution line (right).
   - In execution mode, the active linked list node (`scale(1.04)`, `ring-2`, breathing glow matching active pointer color) draws the primary user focus.

2. **Variables Tab Focal Point:**
   - _Active Pointers_ section pinned to top of tab: color-coded badge chips matching the canvas nodes with target node value pills.
   - Pointer row hover reveals an interactive indicator; clicking centers the canvas camera.

3. **Error State Focal Point:**
   - Prominent red accent banner pinned to top-center of the canvas (`border-red-500/60 bg-red-950/80 text-red-200`) with high-contrast "Jump to Crash Frame" button.
   - Offending Monaco editor line illuminated with full-width red background wash and red glyph.

4. **Floating Resizable Inspector Card (react-rnd):**
   - Surface: Frosted dark panel (`bg-[#262626]/95 backdrop-blur-md border border-[#3A3A3A] shadow-2xl rounded-lg`).
   - Header: Drag handle with title `"Node Inspector — [node_id]"`, minimize and close buttons.
   - Resize Handles: 8-point invisible resize borders with standard cursor styling (`nwse-resize`, `nesw-resize`, `ew-resize`, `ns-resize`).

5. **Stdout Section:**
   - Surface: Pinned directly beneath "Your Output" in Test Result tab. Dark monospace terminal block (`bg-zinc-900/60 border border-zinc-800 rounded-md p-3 text-xs font-mono text-zinc-300`).
   - Action: Compact "Copy Stdout" button at top-right of block.

---

## Copywriting Contract

| Element                                | Copy                                                                                                                                     |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Primary Run CTA                        | `Run Code`                                                                                                                               |
| Primary Debug CTA                      | `Debug Solution`                                                                                                                         |
| Jump to Crash Frame CTA                | `Jump to Crash Frame`                                                                                                                    |
| Copy Stdout CTA                        | `Copy Stdout`                                                                                                                            |
| Variables Tab Empty State Heading      | `No Execution Active`                                                                                                                    |
| Variables Tab Empty State Body         | `Run your solution or start the debugger to inspect variables step-by-step.`                                                             |
| Variables Tab Empty State CTA          | `Run Code`                                                                                                                               |
| Stdout Block Header                    | `Stdout`                                                                                                                                 |
| Stdout Truncation Warning              | `[... stdout truncated: 100 lines limit reached]`                                                                                        |
| Null Pointer Error Banner              | `Null Pointer Dereference: You tried to read .next on line {line} where {pointer} was null. Check loop termination or add a null guard.` |
| TLE Error Banner                       | `Time Limit Exceeded: Execution exceeded 10,000,000 operations without terminating. Check loop variable update logic.`                   |
| Step Limit Error Banner                | `Step Limit Exceeded: Visualization capped at 1,000 steps. Inspect frames below to trace loop execution.`                                |
| Subtle Debug Hint (TLE / Wrong Answer) | `💡 Tip: Step through the time-travel visualizer above to see exactly where your logic broke.`                                           |
| Reset Confirmation Heading             | `Reset Code`                                                                                                                             |
| Reset Confirmation Body                | `Are you sure you want to revert your code to the default template? Your current changes will be discarded.`                             |
| Reset Confirmation Confirm CTA         | `Reset to Template`                                                                                                                      |
| Reset Confirmation Cancel CTA          | `Cancel`                                                                                                                                 |

---

## Registry Safety

| Registry        | Blocks Used | Safety Gate                             |
| --------------- | ----------- | --------------------------------------- |
| shadcn official | none        | not required — internal components only |
| third-party     | none        | not required — internal components only |

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS (All CTAs use specific verb+noun; empty and error states contain clear solution paths; subtle debug hint strictly formatted)
- [x] Dimension 2 Visuals: PASS (Canvas active node focal point, resizable inspector card styling, and error banner hierarchy declared)
- [x] Dimension 3 Color: PASS (60/30/10 ratio declared; accent color strictly reserved for specific semantic pointers/flash/CTA; destructive red defined)
- [x] Dimension 4 Typography: PASS (Exactly 4 sizes: 11px, 13px, 14px, 18px; exactly 2 weights: 400 and 600; line heights declared)
- [x] Dimension 5 Spacing: PASS (Strictly multiples of 4: 4px, 8px, 16px, 24px, 32px, 48px, 64px; no odd values)
- [x] Dimension 6 Registry Safety: PASS (No third-party registries declared; internal Tailwind CSS v4 design system)

**Approval:** approved 2026-10-24
