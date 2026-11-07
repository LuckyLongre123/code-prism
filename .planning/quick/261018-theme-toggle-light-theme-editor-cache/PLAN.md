# Quick Plan: Fix Mobile Theme Toggle, Result Panel Light Theme, and Editor Language Code Persistence

Execute the following fixes:

1. **Fix Mobile Theme Toggle**:
   - In `src/components/navbar/WorkspaceNavbar.tsx`:
     - Make the theme toggle button directly visible (`flex h-7 w-7`) on all screen sizes (remove `hidden sm:flex`).
     - In the mobile 3-dots drawer, fix click propagation so theme toggle is fully clickable without being swallowed by parent dismissal.
   - In `src/components/navbar/MainNavbar.tsx`:
     - Ensure the mobile drawer also includes a dedicated theme switch item.

2. **Fix Light Theme in Result Panel**:
   - In `src/components/visualizer/ExecutionResultCard.tsx`:
     - Replace hardcoded `bg-[#1a1a1a]` with `bg-panel text-foreground`.
     - Replace `bg-[#262626]` value containers with `bg-background border border-border/60 text-foreground`.
     - Replace `text-[#8a8a8a]` with `text-muted`.
     - Replace hardcoded error colors `bg-[#281414] border-[#482020] text-[#f87171]` with semantic alert styling `bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400`.
     - Replace case tab pills `bg-[#373737] text-white` with `bg-panel-border border border-border text-foreground font-semibold` and unselected with `text-muted hover:text-foreground hover:bg-panel-hover`.
     - Replace `text-[#0a84ff]` with `text-accent hover:underline`.
   - In `src/components/visualizer/TestResultSkeleton.tsx`:
     - Replace `bg-[#1a1a1a]` with `bg-panel`.
     - Replace `bg-[#303030]` and `bg-[#262626]` with `bg-panel-border/80` and `bg-panel-border/40`.

3. **Editor Code Persistence on Language Switch**:
   - In `src/components/editor/CodeEditor.tsx`:
     - Implement a per-problem code cache `codeCacheRef` mapping `EditorLanguage` to the edited code string.
     - On language switch, store the current editor code in the cache before switching.
     - When switching to the new language, load the cached code if present; otherwise fall back to `starterCode`.
     - Update cache in `onChange` and reset cache entry on `handleReset`.
   - Add unit test for language switch persistence.

## Verification

- `bun test`: All test suites pass.
- `bun x tsc --noEmit`: 0 compiler errors.
