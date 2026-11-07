---
id: 261013-ntu
slug: leetcode-navbar-and-testcase-ui
date: 2026-10-13
status: complete
description: Refactor Navbar and Testcase UI to strictly match the official LeetCode interface
---

# Quick Task: LeetCode Navbar & Testcase UI Refactoring

## Objective

1. **Navbar Fix**:
   - Make navbar full-width (`w-full px-4`) instead of constrained `max-w-6xl`.
   - Sleek height (`h-12`), vertically centered logo & title on the left.
   - Clean theme toggle on the right.
   - Subtle LeetCode bottom border (`border-b border-border bg-panel/95 backdrop-blur-xs`).
2. **Testcase UI Refactoring (Matching Reference Image)**:
   - Panel top tabs: `[✓] Testcase` with green checkmark icon, `>_ Test Result` (Phase 3 disabled), expand/chevron icons on the right.
   - Content top-left: Case pills (`Case 1`, `Case 2`, `Case 3`, `+ Custom` / `+`).
     - Active pill: dark pill (`bg-[#323232]` or `bg-card-hover`, white text, rounded-lg).
     - Inactive pills: subtle text, hover effect.
   - Remove raw JSON text block.
   - Render variables individually:
     - Variable label: small muted text (e.g., `head =`, `pos =`).
     - Input box: `rounded-lg bg-black/25 dark:bg-[#1A1A1A] border border-border/80 px-3 py-2 font-mono text-sm text-foreground focus-within:border-lc-blue`.
     - Formatted values: arrays as `[3, 2, 0, -4]`, numbers/primitives as `1`.
   - Footer: `</> Source` with `(?)` help icon.
   - Retain modal/form for adding custom test cases when clicking `+`.
