---
id: 261013-rms
slug: rich-markdown-and-leetcode-scrollbars
date: 2026-10-13
status: complete
description: Upgrade Problem Description panel to rich Markdown with code chips and style ultra-thin LeetCode scrollbars globally
---

# Quick Task Summary: Rich Markdown Description & Global LeetCode Scrollbars

## Objective

1. **Rich Markdown in Problem Description**:
   - Parse problem descriptions with `react-markdown`.
   - Render inline code backticks (e.g., `head`, `next`, `pos`, `true`, `false`) as gray styled chips matching the LeetCode aesthetic.
   - Support responsive diagram image tags (`img`).
   - Refine the Examples and Constraints sections into visually distinct, premium LeetCode callout cards.
2. **Global LeetCode Scrollbars**:
   - Make all scrollbars ultra-thin (6px vertical and horizontal).
   - Use transparent track and rounded-full thumb with subtle theme tokens (`--scrollbar-thumb` and `--scrollbar-thumb-hover`).
   - Support both WebKit/Chromium (`::-webkit-scrollbar`) and Firefox (`scrollbar-width: thin`, `scrollbar-color`).

## Key Changes

1. **`src/components/workspace/MarkdownRenderer.tsx`**:
   - Created rich Markdown renderer wrapping `react-markdown`.
   - Custom components:
     - `code`: Styled inline backtick chips (`bg-panel-border/80 border border-border px-1.5 py-0.5 font-mono text-[12px]`) and syntax blocks (`pre`).
     - `img`: Centered, bounded responsive diagrams with rounded borders.
     - `p`, `ul`, `ol`, `li`, `strong`, `a`, `blockquote`: LeetCode typographic spacing.
2. **`src/components/workspace/ProblemDescriptionPanel.tsx`**:
   - Replaced raw description div with `<MarkdownRenderer content={problem.description} />`.
   - Redesigned **Examples** cards: dedicated title, monospace input/output chips, and markdown-formatted explanation blocks.
   - Redesigned **Constraints** section: clean callout card with monospace chip bullets.
3. **`src/app/globals.css`**:
   - Defined `--scrollbar-thumb` and `--scrollbar-thumb-hover` for `:root` (light mode `#D4D4D8` / `#A1A1AA`) and `.dark` (dark mode `#3A3A3C` / `#545458`).
   - Applied global 6px width/height, transparent track, and `rounded-full` thumb rules.
   - Applied `scrollbar-width: thin` and `scrollbar-color` across all selectors.

## Verification & Quality Gates

- **TypeScript**: `bun x tsc --noEmit` &rarr; 0 errors
- **Build**: `bun run build` &rarr; 0 errors, all 9 routes prerendered
- **Browser UAT**:
  - Captured dark mode problem description with rich markdown code chips.
  - Verified ultra-thin 6px rounded scrollbars during panel scrolling.
  - Toggled theme to Light Mode, verified light gray scrollbars and markdown styling, then restored Dark Mode.
  - Video recording: `markdown_and_scrollbars_demo_1791905199571.webp`
