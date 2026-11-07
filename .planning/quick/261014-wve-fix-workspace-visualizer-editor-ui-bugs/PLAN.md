---
id: 261014-wve
slug: fix-workspace-visualizer-editor-ui-bugs
date: 2026-10-14
status: complete
description: Fix critical UI/UX bugs in Workspace panel controls, testcase validation and 20-node limit, streamlined custom testcase creation, editor language starter code switching, and typography scale.
---

# Quick Task: Fix Workspace, Visualizer, and Editor UI/UX Bugs

## Objectives

1. **Functional Panel Controls**:
   - Provide `WorkspacePanelContext` in `WorkspaceLayout` integrating `panelRef` from `react-resizable-panels`.
   - Wire Maximize and Collapse buttons in `LinkedListVisualizer` to `panelRef.current.collapse()`, `expand()`, and `resize()`.
2. **Robust Test Case Validation & 20-Node Limit**:
   - Add strict try/catch JSON and syntax validation when editing test case variable inputs.
   - Show inline error warnings on malformed inputs without crashing the application.
   - Enforce hard limit of 20 nodes in `computeInitialGraph` (`src/lib/graph/layout.ts`), rendering only the first 20 nodes with a visible banner: `"Visualized up to 20 nodes only"`.
3. **Streamlined Custom Test Case Addition**:
   - Remove the bulky custom testcase modal/form.
   - Clicking `+` immediately duplicates the active testcase into a new `Case X` tab and focuses it for direct inline variable editing.
   - Include a delete `×` button on custom case pills.
4. **Editor Language Template Switch**:
   - Add `starterCodes` (`typescript` and `javascript`) to `ProblemDef` and all 4 problem definitions.
   - In `CodeEditor.tsx`, dynamically update editor content to the respective language template when switching language dropdown.
5. **Global Typography Scale**:
   - Increase base font sizes across Problem Description, Monaco Editor, Testcases, and Toolbar by approximately 2px.
