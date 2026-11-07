---
phase: 3
slug: 03-sandbox-execution-engine
status: approved
reviewed_at: 2026-10-16
shadcn_initialized: false
preset: none
created: 2026-10-16
---

# Phase 3 — UI Design Contract (Execution Engine Feedback & Test Result Tab)

> Visual and interaction contract for Phase 3: Sandbox Execution Engine. Specifies the execution feedback states, Run button interactions, and the Test Result tab card display.

---

## Design System

| Property          | Value                                                                                               |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| Component library | Native HTML + Tailwind CSS (LeetCode-dark theme)                                                    |
| Icon library      | Lucide React                                                                                        |
| Typography        | Inter / UI System Font                                                                              |
| Backgrounds       | Dark: `#1a1a1a` (canvas/card), `#262626` (tab header), `#121212` (code pane)                        |
| Accents           | Green: `#22c55e` (Accepted), Red: `#ef4444` (Error/Wrong Answer), Amber: `#f59e0b` (Limit Exceeded) |

---

## Layout & Interaction Specifications

### 1. Navbar "Run" Button Feedback

- **Default State**:
  - Background: Emerald green / dark neutral with play icon: `<Play className="w-4 h-4 fill-current mr-1.5" /> Run`
  - Keyboard hint tooltip: `Ctrl + Enter`
- **Executing State (`isRunning: true`)**:
  - Background: Neutral/muted with spinning indicator: `<Loader2 className="w-4 h-4 animate-spin mr-1.5 text-emerald-400" /> Running...`
  - Disabled state: `disabled={isRunning}` to prevent concurrent overlapping executions
- **Tactile Click**:
  - Permanent click ripple and `active:scale-95` on click.

### 2. Auto-Switching Tab Behavior

- When execution begins or finishes, if the bottom-right panel active tab is `testcase`, it automatically switches to the `result` tab.
- User can still manually toggle back to `testcase` tab at any time without resetting state.

### 3. Test Result Tab Architecture (`LinkedListVisualizer.tsx`)

- **Header**:
  - Status Badge:
    - **Accepted** (`bg-emerald-500/10 text-emerald-400 border border-emerald-500/20`): when active testcase returns expected output and batch testcases pass.
    - **Wrong Answer** (`bg-rose-500/10 text-rose-400 border border-rose-500/20`): when return value does not match expected output.
    - **Runtime Error** (`bg-rose-500/10 text-rose-400 border border-rose-500/20`): for syntax, execution, or null-pointer errors.
    - **Time / Step Limit Exceeded** (`bg-amber-500/10 text-amber-400 border border-amber-500/20`): for loops > 1000 steps or > 2000ms.
  - Performance Metrics Pill:
    - Runtime: `X ms`
    - Steps: `N frames recorded`
    - Testcases: `M / Total passed`
- **Body Card**:
  - **Case Selector**: Shows tabs for TestCase 1, TestCase 2, etc., highlighting passed/failed status.
  - **Output Comparison**:
    - Input: Formatted array/cycle description
    - Output: Actual returned value
    - Expected: Expected value
- **Error Display**:
  - Human-friendly banner (e.g. `NullPointerError: You tried to read .next of null at line X`)
  - Collapsible "Raw Stack Trace" drawer (collapsed by default, click to expand)
- **DevTools Log Notice**:
  - A subtle subtitle: _"Detailed Frame[] trajectory logged to browser DevTools console (F12)."_

---

## Zero-Lag & Accessibility

- No layout shift when switching between Testcase and Result tabs.
- Full contrast compliance on all badge states (green, red, amber against `#1a1a1a` card background).
- All buttons have descriptive `aria-label` tags.
