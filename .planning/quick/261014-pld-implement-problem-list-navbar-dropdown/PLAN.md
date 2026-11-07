---
id: 261014-pld
slug: implement-problem-list-navbar-dropdown
date: 2026-10-14
status: complete
description: Implement inline 'Problem List' navbar dropdown panel, navigation arrows, search filtering, and solved status matching LeetCode design.
---

# Quick Task: Implement Problem List Navbar Dropdown

## Objectives

1. **Navbar Left Header Update**:
   - Add a subtle vertical divider next to the AlgoTrace logo.
   - Add a `'≡ Problem List'` button with dropdown indicator.
   - Add previous (`<`) and next (`>`) problem navigation arrows that navigate across registered problems.
2. **ProblemListDropdown Component (`src/components/navbar/ProblemListDropdown.tsx`)**:
   - Anchors below navbar (`top-12 left-0`, `w-[420px] max-w-[90vw]`, full height `h-[calc(100vh-3rem)]`, z-50).
   - Backdrop overlay or outside-click detection to dismiss smoothly.
   - Top header with `'Problem List'` title and close `'X'` button.
   - Search input bar filtering problems in real-time by title and category.
3. **Data Integration & Interaction**:
   - Load problems from `getAllProblems()`.
   - Track solved state via `useProblemStore`.
   - Display each problem with solved icon, title, active indicator, and color-coded difficulty (`Easy`, `Medium`, `Hard`).
   - Clicking a problem navigates to `/workspace/${problem.id}` and closes the panel.
