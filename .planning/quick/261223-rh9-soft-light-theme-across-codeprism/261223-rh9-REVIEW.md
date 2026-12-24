# Quick Task 261223-rh9: Code Review

## Summary
- Light mode uses `:root` with `color-scheme: light` and soft matte surfaces (`#eef0f3`, `#f7f8fa`, `#e6e9ee`, `#d6dae0`, `#1f2328`); `.dark, html.dark` keeps dark mode 100% untouched with `color-scheme: dark`.
- `CODEPRISM_LIGHT_THEME` (`codeprism-light`) registered in `src/lib/monaco/setup.ts` and dynamically synced with `useThemeStore` in `CodeEditor.tsx` and `FloatingCodePanel.tsx`.
- React Flow dot grid (`#cfd4dc`), edges (`#6e7681`), cycle back-edges (`#d97706`), active node ring/tinted shadow, and `TimelineScrubber` ticks adapted for light mode while keeping `isDark = true` defaults unchanged.
- No layout, spacing, animation, or business/debugger logic altered.
