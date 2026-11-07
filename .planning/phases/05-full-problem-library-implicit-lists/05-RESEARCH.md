# Phase 05: Full Problem Library & Implicit Lists - Research

**Date:** 2026-10-21  
**Status:** Complete  
**Phase:** 05-full-problem-library-implicit-lists

---

## Executive Summary

Phase 5 achieves two core milestones for AlgoTrace:

1. **Full Problem Library & Extensibility (PROB-04, CFG-02, CFG-03):** Expands the problem registry from 3 starter problems to 7 planned problems plus 1 official extensibility proof (**Reverse Linked List #206**), resulting in 8 curated problems arranged in pedagogical sequence. All problems deliver complete starter code in TypeScript, JavaScript, and C++, 4 high-yield test cases, and custom testcase validation.
2. **Implicit Linked Lists & 2D Circular Visualizer (EXEC-07, VIZ-03, VIZ-04):** Implements first-class support for implicit linked list algorithms (Happy Number #202 and Find the Duplicate Number #287) via runtime Array Proxy index interception (`nums[i]`) and `getNext` virtual hops. Simultaneously upgrades the canvas layout engine from linear-only to true 2D circular cycle layout with upward self-loop arcs (`CycleEdge`), collision clearance offsets, dynamic radius scaling, and memoized Local Variables inspection in the debugger.

---

## Technical Architecture & Deep Dives

### 1. 2D Circular Cycle Layout Algorithm & Collision Offset Geometry (VIZ-03, VIZ-04)

#### The Geometry Challenge

In linked list algorithms (e.g. #141 LinkedList Cycle, #142 Cycle II, #287 Find Duplicate, #202 Happy Number), a list consists of:

- A linear lead-in chain of $L$ nodes ($L \ge 0$): $N_0, N_1, \dots, N_{L-1}$
- A cycle containing $K$ nodes ($K \ge 1$): $C_0, C_1, \dots, C_{K-1}$, where $C_0$ is the cycle entry node and $C_{K-1}.next = C_0$.

If cyclic nodes are laid out linearly or naively in a circle directly below the entry node, the left half of the circular ring collides with the linear lead-in nodes.

```
Linear Chain:  [N_0] ---> [N_1] ---> [C_0] (Entry)
                                     /    \
                              [C_3]         [C_1]   <-- Circular Ring
                                     \    /
                                     [C_2]
```

#### Collision-Free Dynamic Center Calculation

1. **Linear Lead-in:**
   Nodes $0 \le i < L$ are placed along $y = 80$:
   $$x_i = i \times 120 + 40$$
   The last linear node before the cycle entry sits at $x_{last\_lead} = (L - 1) \times 120 + 40$.

2. **Cycle Radius Scaling ($K \ge 3$):**
   To maintain at least $110\text{px}$ perimeter spacing between nodes so badges and labels never overlap:
   $$R = \max\left(90, \frac{K \times 110}{2\pi}\right)$$

3. **Collision Offset & Center Coordinates:**
   The circle center $(cx, cy)$ is set below the linear axis:
   $$cy = 80 + R$$
   To ensure the leftmost node of the circular ring ($cx - R$) never collides with $x_{last\_lead}$:
   $$cx = \begin{cases} 40 + R & \text{if } L = 0 \text{ (no linear lead-in)} \\ \max(x_{last\_lead} + 120, x_{last\_lead} + R + 70) & \text{if } L > 0 \end{cases}$$

4. **Node Placement along Circumference:**
   The cycle entry node $C_0$ sits at angle $\theta_0 = -\frac{\pi}{2}$ (top of circle at $(cx, 80)$).
   For each cycle node $j \in \{0, \dots, K-1\}$:
   $$\theta_j = -\frac{\pi}{2} + j \times \frac{2\pi}{K}$$
   $$x_j = cx + R \cos(\theta_j)$$
   $$y_j = cy + R \sin(\theta_j)$$
   When $j = 0$: $x_0 = cx, y_0 = 80$.
   As $j$ advances, nodes proceed clockwise; $C_{K-1}$ returns from the left into $C_0$.

5. **Degenerate Cycle Handling:**
   - **$K = 1$ (Self-Loop, VIZ-04):** The node remains at $(x, 80)$. `CycleEdge` renders an upward arc from `source-top` to `target-top` with stroke `#FFA116` and radius $24\text{px}$.
   - **$K = 2$ (2-Node Cycle):** Entry node $C_0$ remains at $(x, 80)$. Node $C_1$ is positioned vertically at $(x, 200)$. The forward edge curves down on the right (`source-right` to `target-right`), and the return edge curves up on the left (`source-left` to `target-left`).

---

### 2. Implicit Linked Lists & Array Proxy Interception (EXEC-07, D-01, D-02)

#### The Problem with Pure Functions vs Floyd's Cycle Detection

For implicit linked lists (Happy Number #202 and Find the Duplicate Number #287), standard LeetCode solutions do not accept a `getNext` helper or explicit `ListNode` instances.
In Find Duplicate:

```ts
function findDuplicate(nums: number[]): number {
    let slow = nums[0];
    let fast = nums[0];
    do {
        slow = nums[slow];
        fast = nums[nums[fast]];
    } while (slow !== fast);
    ...
}
```

If the execution engine only tracked `ListNode` references, `nums[slow]` index reads would be completely invisible to pointer tracking!

#### The Dual-Signature Runner & Array Proxy Engine

1. **Worker Runner Invocation:**
   The runner passes `(proxiedInputs, __trace)` to the instrumented function. For implicit problems with array parameters (e.g. `nums`), `nums` is wrapped in a custom `ArrayProxy`.
2. **Array Proxy Handler:**
   - **`get(target, prop)`:** When `prop` is a numeric index (e.g. `nums[slow]`), the proxy intercepts the read and informs the tracker:
     ```ts
     const index = Number(prop);
     tracker.recordImplicitAccess(index, target[index]);
     ```
   - **`set(target, prop, value)`:** In Find Duplicate, `nums` is read-only per LeetCode constraints. The proxy records any illegal mutations and validates immutability in `problem.validate`.
3. **Graph Model for Find the Duplicate Number (#287):**
   - Nodes represent array indices $0 \le i \le n$.
   - Directed edges connect index $i \to \text{nums}[i]$.
   - Because of Dirichlet's Pigeonhole Principle, at least one cycle exists, and the duplicate number is the cycle entry index!
   - Pointer variables (`slow`, `fast`, `tortoise`, `hare`, `curr`, `p1`, `p2`) holding numeric index values bind directly to `node_${val}`, matching linked list cycle detection 1:1.
4. **Visual Styling for Implicit Edges (D-23, D-24):**
   - Virtual sequence transitions render with dashed cyan/indigo lines (`strokeDasharray: '5 4'`, `#38bdf8`).
   - Implicit cycle back-edges combine `#FFA116` amber with dashed styling (`strokeDasharray: '5 4'`).

---

### 3. Curated 8-Problem Pedagogical Library & Extensibility Proof

#### Pedagogical Progression Order (D-18)

| Order | Problem ID                  | LeetCode # | Title                     | Category              | Difficulty | Visualizer Type  |
| :---: | :-------------------------- | :--------: | :------------------------ | :-------------------- | :--------: | :--------------- |
|   1   | `reverse-linked-list`       |    #206    | Reverse a LinkedList      | Mutation/Reordering   |    Easy    | `mutation`       |
|   2   | `middle-of-linked-list`     |    #876    | Middle of the LinkedList  | Pointer Tracking      |    Easy    | `linked-list`    |
|   3   | `palindrome-linked-list`    |    #234    | Palindrome LinkedList     | Pointer Tracking      |    Easy    | `linked-list`    |
|   4   | `linked-list-cycle`         |    #141    | LinkedList Cycle          | Pointer Tracking      |    Easy    | `linked-list`    |
|   5   | `linked-list-cycle-ii`      |    #142    | Start of LinkedList Cycle | Pointer Tracking      |   Medium   | `linked-list`    |
|   6   | `reorder-list`              |    #143    | Reorder List              | Mutation/Reordering   |   Medium   | `mutation`       |
|   7   | `happy-number`              |    #202    | Happy Number              | Implicit Linked Lists |    Easy    | `implicit-array` |
|   8   | `find-the-duplicate-number` |    #287    | Find the Duplicate Number | Implicit Linked Lists |   Medium   | `implicit-array` |

#### Extensibility Proof (CFG-03, D-17)

To prove that adding a new problem requires 0 changes to the engine or visualizer, `reverse-linked-list.ts` (#206) is registered purely via its configuration file and registry entry. An automated unit test verifies that the problem loads, builds input, runs boilerplate across TS/JS/C++, and executes in the Web Worker without engine modifications.

---

### 4. Input Schema Validation (`ProblemDef.validateInput`) & Constraint Error Banners (D-25, D-26)

#### ProblemDef Contract Update

```ts
export interface InputValidationResult {
  isValid: boolean;
  error?: string;
}

export interface ProblemDef<TInput = any, TExpected = any> {
  ...
  validateInput?: (input: TInput) => InputValidationResult;
}
```

#### Per-Problem Constraint Rules

- **LinkedList Cycle & Cycle II:** `list.length <= 20`, `-1 <= pos < list.length`, elements integer.
- **Middle of LinkedList:** `1 <= list.length <= 20`.
- **Palindrome LinkedList:** `1 <= list.length <= 20`.
- **Reorder List:** `1 <= list.length <= 20`.
- **Reverse LinkedList:** `0 <= list.length <= 20`.
- **Happy Number:** `1 <= n <= 500` (for interactive canvas visualization).
- **Find the Duplicate Number:** `2 <= nums.length <= 20`, each element $1 \le \text{nums}[i] < \text{nums.length}$, exactly one duplicate element.

#### UI Inline Error Banner

When the user types an invalid custom testcase in the Testcases tab, `validateInput` runs immediately on change. If `isValid === false`, an inline amber/red banner is shown directly below the input field and the Run/Debug button displays a warning tooltip, preventing engine failure.

---

### 5. High-Performance Memoized Local Variables Debugger Panel (D-29)

#### Scrubbing Performance & `React.memo`

During 60fps playback or rapid slider scrubbing across 500 frames, re-rendering complex variable inspector trees causes dropped frames.
To achieve zero lag:

1. `LocalVariablesPanel` receives `currentFrame.variables` and `currentFrame.pointers`.
2. Component is wrapped in `React.memo` with a custom shallow comparator:
   ```ts
   function areVariablesEqual(prev: Props, next: Props) {
     if (prev.step === next.step) return true;
     return (
       shallowEqual(prev.variables, next.variables) &&
       shallowEqual(prev.pointers, next.pointers)
     );
   }
   ```
3. Scalar variables (`number`, `string`, `boolean`) are displayed in clean monospace badges matching the dark theme.

---

## Threat Modeling (ASVS Level 1)

| Threat ID   | Threat Description                                                                      | Severity | Mitigation Strategy                                                                                                                   |
| :---------- | :-------------------------------------------------------------------------------------- | :------- | :------------------------------------------------------------------------------------------------------------------------------------ |
| **T-05-01** | Huge implicit sequence or array (e.g. $n = 2^{31}-1$) causing browser memory exhaustion | High     | Enforce `MAX_VISUALIZED_NODES = 20` canvas cutoff with truncation badge; enforce `MAX_FRAMES = 1000` execution step cutoff in worker. |
| **T-05-02** | Cyclic reference in Array Proxy or return value causing `postMessage` `DataCloneError`  | High     | `safeSanitizePayload` path-based ancestor tracking cleans nested objects before sending across worker boundary.                       |
| **T-05-03** | In-place mutation of read-only array in Find Duplicate                                  | Medium   | Array Proxy intercepts mutations, and `problem.validate` verifies original array is intact.                                           |
| **T-05-04** | Invalid custom testcase input crashing layout geometry (e.g. NaN coordinates)           | Medium   | Strict `validateInput` guard validates inputs before canvas layout or worker execution.                                               |
| **T-05-05** | Division by zero or negative radius in circular cycle trigonometry when $K < 1$         | Low      | Clamped radius formula $R = \max(90, (K \times 110) / (2\pi))$ with explicit branches for $K = 1, 2$.                                 |

---

## Validation Architecture & Nyquist Strategy

### Test Suites to Establish

1. **Circular Cycle Layout Geometry (`layout-geometry.test.ts`):**
   - Self-loop $K = 1$: horizontal position retained, upward loop edge generated.
   - 2-Node cycle $K = 2$: vertical 2-node stack at $(x, 80)$ and $(x, 200)$.
   - $K \ge 3$ circular layout: radius scales dynamically, angle offsets avoid collisions with linear lead-in nodes.
2. **Implicit List & Array Proxy Engine (`implicit-proxy.test.ts`):**
   - Dual-signature runner invokes either `(n, getNext)` or `(nums)`.
   - Array Proxy intercepts index reads and produces virtual edge transitions.
   - Find Duplicate graph model accurately maps index $i \to \text{nums}[i]$ and identifies duplicate cycle entry.
   - Happy Number sequence pre-traces correctly and terminates at 1 or cycle.
3. **Problem Library & Starter Code Suite (`problem-library.test.ts`):**
   - All 8 problems have complete TypeScript, JavaScript, and C++ starter code templates.
   - All 8 problems have 4 curated test cases matching LeetCode specifications.
   - Extensibility proof: Reverse Linked List #206 executes in worker without engine modifications.
4. **Input Constraint Validation (`validate-input.test.ts`):**
   - Rejects lists $> 20$ nodes.
   - Rejects invalid `pos` values.
   - Rejects Find Duplicate arrays lacking duplicates or violating range constraints.
