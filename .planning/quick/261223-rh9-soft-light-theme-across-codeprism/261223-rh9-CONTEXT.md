# Quick Task 261223-rh9: Soft Light Theme Across CodePrism - Context

**Gathered:** 2026-12-23
**Status:** Ready for planning

<domain>
## Task Boundary

Design and apply a calm, eye-friendly Soft Light Theme across all CodePrism pages and components while keeping Dark Mode 100% unchanged and preserving existing layout, spacing, animations, and debugger logic.

</domain>

<decisions>
## Implementation Decisions

### Theme Mechanism
- Use the existing `useThemeStore` (`"dark" | "light"`) + `<html class="dark|light">` class toggle (`:root` for light baseline, `.dark, html.dark` for dark mode) in `globals.css`.
- Set `color-scheme: light` on `:root` / `html.light` and `color-scheme: dark` on `.dark, html.dark`.

### Soft Matte Light Palette
- Surfaces: `--background: #eef0f3`, `--panel` / `--card: #f7f8fa`, `--panel-hover` / `--card-hover: #e6e9ee`, `--border` / `--panel-border` / `--card-border: #d6dae0`.
- Text: `--foreground` / `--primary: #1f2328`, `--muted-fg: #4b5563`, `--muted: #636b78`.
- Accents: solid fills stay `#ffa116` / `#00b8a3` with `--color-accent-fg: var(--accent-fg)` (`#1f2328` light, `#1a1a1a` dark); readable text variants `--accent-text` / `--medium-text` (`#9a5200` light, `#ffa116` dark), `--easy-text` (`#007a6c` light, `#00b8a3` dark), `--easy-alt` (`#1e8242` light, `#2cbb5d` dark), `--lc-blue` (`#0066cc` light, `#0a84ff` dark), `--hard` (`#c93b37` light, `#f8615c` dark).
- Error & inline eval tokens adapt to soft light tints (`#f8e9e9`, `#e6c3c2`, `#a62624`; inline eval `#4b5563`, `#007a6c`, `#a62624`).

### Monaco & Visualizer
- Register `codeprism-light` Monaco theme (`#f2f3f6` bg/gutter, `#e6e9ee` line highlight, `#d6dae0` indent guide, light syntax tokens) and dynamically switch between `tokyo-night` and `codeprism-light` in `CodeEditor.tsx` and `FloatingCodePanel.tsx`.
- Light mode React Flow: `#cfd4dc` dot grid, `#6e7681` default edges, `#d97706` cycle back-edge, crisp soft ring + tinted shadow on active nodes instead of neon glow.

</decisions>
