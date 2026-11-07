# Phase 02: Workspace Shell & Static Visualizer - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-10-13  
**Phase:** 02-Workspace Shell & Static Visualizer  
**Areas discussed:** Workspace Layout & Resizable Split Pane, Editor & Tabs Structure, Monaco Editor Theme & Controls, Visualizer Node & Canvas Aesthetics

---

## 1. Workspace Layout & Resizable Split Pane

| Option                         | Description                                                                                                                                                                              | Selected |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Nested 3-Panel LeetCode layout | Left panel: Problem Description (40%). Right panel split vertically: Monaco Editor (60% height top right) and Visualizer (40% height bottom right). Built with `react-resizable-panels`. | ✓        |
| 2-Column Split                 | Left: Problem/Editor tabs (50%), Right: Visualizer (50%)                                                                                                                                 |          |
| 3-Panel Horizontal             | Left: Description (30%), Center: Editor (35%), Right: Visualizer (35%)                                                                                                                   |          |

**User's choice:** Replicate the real LeetCode workspace with a fully flexible, nested 3-panel layout using `react-resizable-panels`. All dividers draggable allowing the user to resize any pane.

---

## 2. Editor & Tabs Structure

| Option                  | Description                                                                                                 | Selected |
| ----------------------- | ----------------------------------------------------------------------------------------------------------- | -------- |
| Left Panel Tabs         | LeetCode style top tabs: `[Description, Editorial, Submissions]` with Description active by default         | ✓        |
| Bottom Right Panel Tabs | Top tabs: `[Visualizer, Testcases, Test Result]` with Visualizer active by default showing React Flow graph | ✓        |

**User's choice:** Confirmed standard LeetCode tab structure across left and bottom-right panels.

---

## 3. Monaco Editor Theme & Controls

| Option                | Description                                                                                                                | Selected |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------- |
| Custom LeetCode Theme | Editor background `#1A1A1A`, gutter `#1A1A1A`, matching theme tokens with switch to light theme (`vs`) on toggle           | ✓        |
| Toolbar Layout        | Top toolbar: Language selector dropdown, Format code, Reset code. Bottom action bar: Run button with `Ctrl+Enter` shortcut | ✓        |

**User's choice:** Custom LeetCode theme. Added architectural requirement: Editor must feature a scalable language selector dropdown initially supporting 'JavaScript' and 'TypeScript' with decoupled state for future languages (Python). Fully configured IntelliSense/autocomplete enabled for v1 with `ListNode` definitions.

---

## 4. Visualizer Node & Canvas Aesthetics

| Option              | Description                                                                                                                                                  | Selected |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| Node Design         | Rounded rectangular node card with centered val, floating color-coded pointer badge chips above (`head` in teal, `fast` in orange), and directed arrow edges | ✓        |
| Test Case Switching | Dynamic test case tabs (`Case 1`, `Case 2`, etc.) in visualizer panel updating the initial linked list with auto-fit view                                    | ✓        |

**User's choice:** Confirmed rounded rectangular nodes with floating pointer badges and dynamic test case switching.
