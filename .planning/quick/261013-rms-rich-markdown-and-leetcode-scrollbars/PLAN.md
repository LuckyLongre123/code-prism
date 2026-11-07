---
id: 261013-rms
slug: rich-markdown-and-leetcode-scrollbars
date: 2026-10-13
status: complete
description: Upgrade Problem Description panel to rich Markdown with code chips and style ultra-thin LeetCode scrollbars globally
---

# Quick Task: Rich Markdown Problem Description & Global LeetCode Scrollbars

## Objective

1. **Rich Markdown in Problem Description**:
   - Install `react-markdown`.
   - Create `src/components/workspace/MarkdownRenderer.tsx` with customized components for inline code chips, pre/code blocks, responsive images, lists, and links.
   - Refactor `ProblemDescriptionPanel.tsx` to render problem descriptions with `MarkdownRenderer`.
   - Refine the Examples and Constraints sections into visually distinct, premium LeetCode callout cards.
2. **Global LeetCode Scrollbars**:
   - In `src/app/globals.css`, define `--scrollbar-thumb` and `--scrollbar-thumb-hover` tokens for both light and dark modes.
   - Add global WebKit scrollbar rules (`::-webkit-scrollbar` width/height 6px, transparent track, rounded-full thumb with hover transition).
   - Add global Firefox `scrollbar-width: thin` and `scrollbar-color`.
   - Ensure all scrollable panels (problem description, Monaco editor, canvas, tabs) seamlessly inherit the thin rounded scrollbars.
