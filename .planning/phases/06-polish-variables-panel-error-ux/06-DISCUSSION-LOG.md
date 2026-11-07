# Phase 06: Polish, Variables Panel & Error UX - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-10-24  
**Phase:** 06-polish-variables-panel-error-ux  
**Areas discussed:** Left Panel Variables Tab & Sync UX, Error Diagnosis & "Jump to Crash Frame", Canvas Animations & Edge Flash, Pointer Badge Tooltips & Hover Details, Stdout / Console.log Interception & Test Result Display, Deterministic Operation-Count TLE & Debug Hint

---

## Left Panel Variables Tab & Sync UX

| Option                                         | Description                                                                                                                                | Selected |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| Dedicated 'Variables' tab with auto-activation | Add a dedicated 'Variables' tab alongside Description that automatically activates when Run or Debug begins, with manual switching anytime | ✓        |
| Strictly manual tab                            | Add a 'Variables' tab alongside Description that is strictly manual, keeping Description visible by default                                |          |
| Stacked split pane                             | Split the left panel into two stacked sub-panes (Description on top, Live Variables pinned at bottom)                                      |          |

**User's choice:** Add a dedicated 'Variables' tab alongside Description that automatically activates when Run or Debug begins, with manual switching anytime.  
**Notes:** Synchronizes with time-travel debugger steps.

---

## Variable Grouping & Formatting

| Option                   | Description                                                                                                                                                                                 | Selected |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Two categorized sections | Two categorized sections: 'Active Pointers' (color-coded badges matching the canvas + target node value/null) and 'Primitive Variables' (scalar values with type pill and change highlight) | ✓        |
| Flat table               | Unified flat table sorted alphabetically with syntax-highlighted values                                                                                                                     |          |
| Tree view                | Collapsible tree view with nested disclosure arrows                                                                                                                                         |          |

**User's choice:** Two categorized sections: 'Active Pointers' and 'Primitive Variables'.  
**Notes:** Color codes match the canvas visualizer palette.

---

## Interactive Focus on Variable Click

| Option                   | Description                                                                                 | Selected |
| ------------------------ | ------------------------------------------------------------------------------------------- | -------- |
| Interactive canvas focus | Clicking a pointer centers the visualizer canvas on that node and pulses its highlight glow | ✓        |
| Read-only                | Keep the panel purely display-only without triggering canvas camera movement                |          |
| History popover          | Small timeline popover showing changes across prior steps                                   |          |

**User's choice:** Interactive focus: Clicking a pointer centers the visualizer canvas on that node and pulses its highlight glow.

---

## Variables Tab Empty State

| Option                 | Description                                                                                                           | Selected |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- | -------- |
| Clean empty state card | Clean empty state card with icon, stating 'No execution active' with a 'Run Code' button and Ctrl+Enter shortcut hint | ✓        |
| Static preview         | Preview displaying declared parameters and expected variables with 'undefined' badges                                 |          |
| Hidden until run       | Hide the tab until execution runs, then dynamically reveal it                                                         |          |

**User's choice:** Clean empty state card with icon, stating 'No execution active' with a 'Run Code' button and Ctrl+Enter shortcut hint.

---

## Error Banner Placement & Design

| Option                                 | Description                                                                                                                                                   | Selected |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Pinned top canvas banner + Test Result | Pinned top banner on the Visualizer Canvas (with red accent border, friendly explanation, and 'Jump to Crash Frame' button), plus mirrored in Test Result tab | ✓        |
| Test Result tab only                   | In the Test Result tab only (traditional LeetCode bottom console style)                                                                                       |          |
| Floating toast                         | Floating toast/drawer notification anchored to bottom-right                                                                                                   |          |

**User's choice:** Pinned top banner on the Visualizer Canvas plus mirrored in Test Result tab.

---

## Runtime Error Message Translation

| Option                        | Description                                                                                                                                                   | Selected |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Plain English + raw stack     | Plain English translation with context (e.g., 'Null Pointer Exception: You tried to read .next on line 7, but curr was null') plus expandable raw error stack | ✓        |
| Strict raw JS error           | Raw JavaScript error message with line prefix                                                                                                                 |          |
| Plain English + suggested fix | Plain English translation plus suggested fix hint                                                                                                             |          |

**User's choice:** Plain English translation with context plus expandable raw error stack.

---

## Monaco Error Line Highlighting

| Option                            | Description                                                                                                                             | Selected |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Full-line red tint + gutter glyph | Full-line red tint (`#ef444420`), red gutter glyph margin icon, red scrollbar overview ruler marker, and auto-scroll to reveal the line | ✓        |
| Squiggly underline                | Red wavy squiggly underline on the offending expression with hover tooltip                                                              |          |
| Inline Monaco peek widget         | Inline Monaco peek/widget displaying the error card embedded between lines                                                              |          |

**User's choice:** Full-line red tint (`#ef444420`), red gutter glyph margin icon, red scrollbar overview ruler marker, and auto-scroll to reveal the line.

---

## Jump to Crash Frame Behavior

| Option                     | Description                                                                                                                                            | Selected |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| Jump to step N + highlight | Jump directly to the error frame (step N), pause playback, highlight the scrubber pip in red, center canvas on the active node, and sync Variables tab | ✓        |
| Jump to step N-1           | Jump to step N-1 (the final valid frame before the crash)                                                                                              |          |
| Dual buttons               | Offer two buttons: 'Jump to Crash Frame' and 'Step Before Crash'                                                                                       |          |

**User's choice:** Jump directly to the error frame (step N), pause playback, highlight the scrubber pip in red, center canvas on the active node, and sync Variables tab.

---

## Mutated Edge Flash

| Option                           | Description                                                                                                                                            | Selected |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| Hybrid flash + pause persistence | 300ms CSS pulse flash on step transition + thicker emerald stroke (`#10B981`, 3.5px) that persists while the scrubber is paused on that mutation frame | ✓        |
| Time-only flash                  | Edge pulses emerald for 300ms and immediately reverts to standard gray stroke                                                                          |          |
| Color only                       | Stroke permanently stays emerald for that frame without pulse animation                                                                                |          |

**User's choice:** Hybrid: 300ms CSS pulse flash on step transition + thicker emerald stroke that persists while the scrubber is paused on that mutation frame.

---

## Traversed Edge Animation

| Option                 | Description                                                                                                                                      | Selected |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| Marching dash stream   | Smooth animated SVG dashes (`strokeDasharray: '6 4'`) flowing forward in the moving pointer's accent color (green for slow/curr, amber for fast) | ✓        |
| Traveling particle dot | Small SVG circle sliding along the edge curve from source to target                                                                              |          |
| Pulsing thickness      | Edge momentarily widens and glows with the pointer's color                                                                                       |          |

**User's choice:** Marching dash stream: Smooth animated SVG dashes flowing forward in the moving pointer's accent color.

---

## Active Node Highlight & Glow

| Option                        | Description                                                                                                                       | Selected |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Dual-ring with breathing glow | 2px ring in pointer's color + soft outer glow (`box-shadow: 0 0 16px color`) + subtle `scale(1.04)` on both dark and light themes | ✓        |
| Flat high-contrast border     | Bold 3px solid border matching pointer color with zero shadow or scaling                                                          |          |
| Pulsing spotlight             | Animated halo background behind the node                                                                                          |          |

**User's choice:** Dual-ring with soft breathing glow: 2px ring in pointer's color + soft outer glow + subtle `scale(1.04)` on both dark and light themes.

---

## High-Velocity Scrubbing Performance

| Option                       | Description                                                                                                                                          | Selected |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| CSS hardware acceleration    | CSS hardware-accelerated transitions (`will-change: transform, stroke`) at 60fps, pausing temporary pulse timers while scrubber is actively dragging | ✓        |
| Full animation pause on drag | Full animation pause during active slider drag                                                                                                       |          |
| Throttle to 30fps            | Throttle canvas frame calculations to 30fps during drag                                                                                              |          |

**User's choice:** CSS hardware-accelerated transitions at 60fps, pausing temporary pulse timers while scrubber is actively dragging.

---

## Pointer Badge Hover Tooltip & Resizable Inspector

| Option                                      | Description                                                                                                                                                                                                                     | Selected |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Structured inspection card + Resizable Card | Structured inspection card: Pointer name (color-coded), node value, next pointer, and memory ID; plus an 'Expand' icon that opens a floating, draggable/resizable Inspector card (via `react-rnd`) with drag handles on corners | ✓        |
| Minimal text tooltip                        | Just variable name and value matching browser title style                                                                                                                                                                       |          |
| Double-click only                           | Double-click any node/badge to open a modal inspector                                                                                                                                                                           |          |

**User's choice:** Structured inspection card with 150ms debounce hover delay + tap-to-toggle on touch, plus Expand button to pop out a full draggable/resizable card on canvas.

---

## Overlapping Pointers on Same Node

| Option                                       | Description                                                                                                                     | Selected |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Side-by-side badges + intersection indicator | Side-by-side color badges with individual hover tooltips, plus a unified 'meeting point' indicator when pointers share the node | ✓        |
| Combined multi-pointer pill                  | Combined pill with split gradient                                                                                               |          |
| Vertical stack                               | Vertical stack of badges above the node                                                                                         |          |

**User's choice:** Side-by-side color badges with individual hover tooltips, plus a unified 'meeting point' indicator when pointers share the node.

---

## Stdout / Console.log Interception

| Option                | Description                                                                                                                                         | Selected |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Dual mapping          | Dual mapping: Accumulated testcase stdout in Test Result tab (LeetCode-style) + step-level stdout attached to the active Frame for time-travel sync | ✓        |
| Execution-level only  | Accumulated array of stdout lines shown in Test Result tab only                                                                                     |          |
| Dedicated console tab | Separate console tab in bottom panel                                                                                                                |          |

**User's choice:** Dual mapping: Accumulated testcase stdout in Test Result tab + step-level stdout attached to the active Frame.

---

## Stdout Complex Object Serialization

| Option                | Description                                                                                                                                         | Selected |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Smart safe serializer | Format ListNode as 'ListNode { val: 2, next: -> 3 }' (with cycle/circular reference protection), format arrays/primitives cleanly, joined by spaces | ✓        |
| Strict JSON.stringify | Strict JSON.stringify with circular reference replacer                                                                                              |          |
| Basic string coercion | Basic JavaScript string coercion                                                                                                                    |          |

**User's choice:** Smart safe serializer: Format ListNode as 'ListNode { val: 2, next: -> 3 }' with cycle protection, arrays/primitives cleanly, joined by spaces.

---

## Stdout Volume Cap

| Option          | Description                                                                                                        | Selected |
| --------------- | ------------------------------------------------------------------------------------------------------------------ | -------- |
| 100 lines cap   | Cap at 100 lines (max 500 characters per line) with warning note '[... stdout truncated: 100 lines limit reached]' | ✓        |
| 500 lines cap   | Cap at 500 lines with 1000 characters per line                                                                     |          |
| 50KB total size | Total size limit of 50KB with automatic line truncation                                                            |          |

**User's choice:** Cap at 100 lines (max 500 characters per line) with warning note to protect worker performance.

---

## Test Result Stdout UI Presentation

| Option                              | Description                                                                                                                                         | Selected |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| LeetCode-style section below Output | LeetCode-style section placed right below 'Your Output': dark monospaced block (`bg-zinc-900/60`), subtle border, line-wrapped with a 'Copy' button | ✓        |
| Collapsible accordion               | Collapsible accordion at the bottom of each testcase card                                                                                           |          |
| Tab switcher                        | Tab switcher inside Test Result between 'Return Value' and 'Console Stdout'                                                                         |          |

**User's choice:** LeetCode-style section placed right below 'Your Output': dark monospaced block with subtle border and Copy button.

---

## Deterministic TLE Operation Threshold

| Option                     | Description                                                                                                                          | Selected |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| 10M operations + 5s backup | 10,000,000 operation threshold with an extended safety backup timeout (5000ms on main thread) strictly for uninstrumented edge cases | ✓        |
| Pure 10M operations only   | 10,000,000 threshold with zero wall-clock timer on main thread                                                                       |          |
| Adaptive threshold         | 2,000,000 for visualizer mode, 10,000,000 for non-visualized                                                                         |          |

**User's choice:** 10,000,000 operation threshold with an extended safety backup timeout (5000ms on main thread).

---

## AST Loop & Function Body Guard Injection

| Option                      | Description                                                                                                                                                                                | Selected |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| Normalize to BlockStatement | Wrap any single-statement loop bodies in `{ ... }` and prepend the guard check, plus insert the guard at the start of all function bodies (declarations, expressions, and arrow functions) | ✓        |
| Condition injection         | Inject guard into loop condition expressions directly                                                                                                                                      |          |
| Loop bodies only            | Instrument loops without touching function declarations                                                                                                                                    |          |

**User's choice:** Normalize to BlockStatement: Wrap single-statement loop bodies in `{ ... }` and prepend guard check, plus insert guard at the start of all function bodies.

---

## TLE vs Step Limit Differentiation

| Option                      | Description                                                                                                                                                                         | Selected |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Distinct badges & diagnosis | Distinct badges & diagnosis: 'Time Limit Exceeded' (clock icon, 10M operations exceeded, infinite loop detected) vs 'Step Limit Exceeded' (camera icon, 1,000 frames limit reached) | ✓        |
| Unified TLE                 | Unify both under standard LeetCode 'Time Limit Exceeded' banner                                                                                                                     |          |
| TLE with subtitle           | Show 'Time Limit Exceeded' everywhere with subtitle specifying cause                                                                                                                |          |

**User's choice:** Distinct badges & diagnosis: 'Time Limit Exceeded' vs 'Step Limit Exceeded'.

---

## TLE Frame History & Subtle Debug Hint

| Option                               | Description                                                                                                                                                                               | Selected |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Return all frames + subtle text hint | Return all frames recorded up to TLE point + final TLE frame; add subtle italic text hint: `💡 Tip: Step through the time-travel visualizer above to see exactly where your logic broke.` | ✓        |
| Final frame only                     | Return only final frame state at point of TLE                                                                                                                                             |          |
| Block visualizer on TLE              | Show only Test Result tab without visualizer                                                                                                                                              |          |

**User's choice:** Return all frames recorded up to TLE point + final TLE frame, with subtle italic text hint for TLE and Wrong Answer.

---

## Deferred Ideas

- **Editorial Walkthroughs (v2):** Problem editorial solution walk-throughs in the left panel Editorial tab.
- **Submission History & Global Leaderboards (v2):** User account submissions and memory/runtime distribution graphs.
- **AI Debugging Assistant (v2):** "Why is fast null here?" contextual chat.
