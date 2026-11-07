---
phase: 5
slug: 05-full-problem-library-implicit-lists
status: approved
reviewed_at: 2026-10-21
shadcn_initialized: false
preset: none
created: 2026-10-21
---

# Phase 5 — UI Design Contract (Full Problem Library & Implicit Lists)

> Visual and interaction contract for Phase 5: Full Problem Library, 2D Circular Cycle Layout, Virtual Edges, Custom Testcase Constraint Banners, and Debugger Local Variables Panel.

---

## Design System

| Property                | Value                                                                          |
| ----------------------- | ------------------------------------------------------------------------------ |
| Component library       | Native HTML + Tailwind CSS (LeetCode-dark & light theme)                       |
| Icon library            | Lucide React                                                                   |
| Typography              | Inter (UI) / JetBrains Mono (Variables, values, code chips)                    |
| Visualizer Canvas       | React Flow (`@xyflow/react`)                                                   |
| Cycle Edge Color        | `#FFA116` (Canonical LeetCode amber for cyclic return edges)                   |
| Virtual Edge Color      | `#38bdf8` (Cyan accent with `strokeDasharray: '5 4'` for implicit transitions) |
| Constraint Error Banner | Red/Amber: `bg-hard/10 border-hard/40 text-hard` with warning icon             |

---

## Component Layout & Interaction Specifications

### 1. 2D Circular Cycle Visualizer Layout (VIZ-03, VIZ-04)

- **Linear Lead-in Segment:**
  - Nodes positioned horizontally along $y = 80$: $x_i = i \times 120 + 40$.
  - Connected with standard smoothstep horizontal edges.
- **Circular Ring Segment ($K \ge 3$):**
  - Radius: $R = \max(90, (K \times 110) / (2\pi))$.
  - Center: $cy = 80 + R$, $cx = \max(x_{last\_lead} + 120, x_{last\_lead} + R + 70)$ ($cx = 40 + R$ if $L = 0$).
  - Cycle entry node $C_0$ connects to the linear chain and is placed at angle $-\pi/2$ (top of the circle at $(cx, 80)$).
  - Subsequent cycle nodes $C_1 \dots C_{K-1}$ are distributed clockwise along the circle.
  - The return edge $C_{K-1} \to C_0$ connects along the circular arc with `#FFA116` stroke and arrowhead.
- **Vertical 2-Node Cycle ($K = 2$):**
  - $C_0$ remains at $(x, 80)$.
  - $C_1$ positioned vertically below at $(x, 200)$.
  - Forward edge curves down on right; return edge curves up on left.
- **Self-Loop Edge ($K = 1$, VIZ-04):**
  - Node remains at horizontal position $(x, 80)$.
  - `CycleEdge` connects `source-top` to `target-top` with an upward arching loop path ($24\text{px}$ height, `#FFA116` stroke).

---

### 2. Implicit Virtual Edges & Truncation Banner (EXEC-07, D-05, D-23, D-24)

- **Virtual Transitions:**
  - Forward sequence hops use dashed stroke (`strokeDasharray: '5 4'`) in modern cyan (`#38bdf8`) with matching arrowhead.
  - Implicit cycle back-edges combine `#FFA116` amber stroke with dashed `strokeDasharray: '5 4'`.
- **Canvas Truncation Banner:**
  - If visualized nodes exceed `MAX_VISUALIZED_NODES = 20`, an elegant floating chip appears at the top-center of the canvas:
    `<div className="rounded-full bg-amber-500/10 border border-amber-500/30 px-3 py-1 text-xs text-amber-400 font-mono">Showing first 20 nodes (sequence truncated for canvas performance)</div>`.

---

### 3. Custom Testcase Constraint Validation Banner (D-25, D-26)

- **Inline Error Alert:**
  - Placed directly inside the active testcase editor drawer below variable inputs.
  - Styling:
    ```html
    <div
      className="flex items-center gap-2 rounded-lg border border-hard/30 bg-hard/10 px-3 py-2 text-xs text-hard animate-in fade-in slide-in-from-top-1"
    >
      <AlertTriangle className="h-4 w-4 shrink-0 text-hard" />
      <span>{validationError}</span>
    </div>
    ```
  - Appears instantly on invalid input (e.g. array length $> 20$, $n > 500$, `pos` out of range, or invalid duplicate distribution).
  - Disables Run & Debug buttons while active input is invalid, displaying an explanatory tooltip.

---

### 4. High-Performance Memoized Local Variables Panel (D-29)

- **Positioning & Toggle:**
  - Integrated into the floating code panel (`FloatingCodePanel.tsx`) / debugger dock as a collapsible "Variables" drawer or tab.
  - Displays a live table of all local scalar variables and current values.
- **Visual Styling:**
  - Monospace variable badges: `<span className="font-mono text-xs font-semibold text-easy">{varName}</span> = <span className="font-mono text-xs text-foreground bg-panel-border/60 px-1.5 py-0.5 rounded">{varValue}</span>`.
  - Pointers section highlights pointer variable names in their theme colors (e.g. `slow` in green, `fast` in amber, `prev` in blue).
- **Zero-Lag React.memo:**
  - Heavily memoized with custom shallow equality comparator to guarantee zero dropped frames during 60fps scrubbing across 500+ frames.

---

### 5. Problem Registry & Category Tabs

- **Category Tabs in Dashboard / Problem List:**
  - **All (8)**
  - **Pointer Tracking (4):** Middle of LinkedList, Palindrome LinkedList, LinkedList Cycle, Start of LinkedList Cycle (Cycle II)
  - **Mutation/Reordering (2):** Reverse LinkedList, Reorder List
  - **Implicit Linked Lists (2):** Happy Number, Find the Duplicate Number
- **Curated Sequence:**
  Numbered badges (1 to 8) indicate pedagogical progression.
