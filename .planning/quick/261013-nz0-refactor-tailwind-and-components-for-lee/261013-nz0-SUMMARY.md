---
id: 261013-nz0
slug: refactor-tailwind-and-components-for-lee
date: 2026-10-13
status: complete
description: Replicate exact LeetCode dark mode aesthetic with flat styling, #1A1A1A global background, #262626 panels, #303030 subtle borders, and #323232 row hover states
---

# Quick Task Summary: Exact LeetCode Dark Mode Aesthetic Refactor

## What Was Done

1. **Global App Background**:
   - Set to neutral `#1A1A1A` charcoal in `globals.css`, `layout.tsx`, `page.tsx`, `Navbar.tsx`, and `WorkspaceContent.tsx`.
   - Eliminated any navy-blue / slate tint completely.

2. **Panel & Table Backgrounds**:
   - Set to `#262626` across problem table, cards, and input backgrounds.
   - Removed outer bright rounded borders around the table to give it a flat, seamlessly integrated aesthetic.

3. **Subtle Dark Gray Borders (#303030)**:
   - All borders, divider lines, and navbar bottom rules updated to subtle `#303030`.
   - Removed all bright ring outlines around badges.

4. **Typography & Text Colors**:
   - Primary text: `#EFF1F6`.
   - Secondary / muted text: `#8A8A8A`.
   - Font family: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`.

5. **Row Hover States (#323232)**:
   - Table rows transition cleanly to `#323232` on hover.

6. **Difficulty & Tag Badges**:
   - Easy: `#00B8A3` text in a flat `#303030` rounded-full pill.
   - Medium: `#FFA116` text in a flat `#303030` rounded-full pill.
   - Hard: `#F8615C` text in a flat `#303030` rounded-full pill.
   - Category tags: `#8A8A8A` text in flat `#303030` rounded-full pill.

7. **Workspace Alignment**:
   - Matches the reference LeetCode screenshot: "Problem List" breadcrumb, Solved status indicator, metadata pills, dark `#262626` description card, `#1A1A1A` code block.

## Verification

- `bun run build`: 0 errors.
- Visual check via browser subagent: verified flat layout, `#1A1A1A` background, `#262626` table, `#323232` hover, and `#303030` subtle divider borders.
- Git commit omitted per user request.
