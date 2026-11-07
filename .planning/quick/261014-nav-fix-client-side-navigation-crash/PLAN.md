---
id: 261014-nav
slug: fix-client-side-navigation-crash
date: 2026-10-14
status: in_progress
description: Fix Next.js client-side routing crash on workspace problem navigation with key prop remounting, Next.js error boundary, and component instance cleanup.
---

# Quick Task: Fix Client-Side Navigation Crash

## Objectives

1. **Force React Remounting via Key Prop (`src/app/workspace/[id]/page.tsx`)**:
   - Pass `key={id}` directly to `<WorkspaceContent key={id} problemId={id} />`.
   - Also ensure `<VisualizerMount key={problem.id} problem={problem} />` has an explicit key in `WorkspaceContent.tsx`.
   - Completely unmounts previous Monaco, React Flow, and Zustand local hooks before mounting the new problem.

2. **Robust Next.js Error Boundary (`src/app/workspace/[id]/error.tsx`)**:
   - Create Next.js convention `'use client'` `error.tsx` with error message, stack logging, and styled LeetCode-like card.
   - Include a "Try Again" (`reset()`) button and a "Return to Problems" link to `/`, preventing any white-screen root crash.

3. **Verify Safe Next.js `<Link>` Usage (`ProblemListDropdown.tsx`)**:
   - Ensure native Next.js `<Link>` handles navigation with prefetching and smooth SPA transitions, and closes dropdown smoothly on click.

4. **Component Cleanup on Unmount**:
   - Add explicit cleanup inside `CodeEditor.tsx` to dispose of Monaco editor instances (`editorRef.current?.dispose()`).
   - Add explicit unmount cleanup in `VisualizerMount.tsx` / `LinkedListVisualizer.tsx`.
