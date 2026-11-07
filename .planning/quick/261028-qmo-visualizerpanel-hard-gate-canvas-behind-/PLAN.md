# Quick Task: VisualizerPanel: hard-gate canvas behind debug mode + 5 execution-aware empty states

## Task Description

Hard-gate the VisualizerPanel canvas strictly behind `isDebugMode` and implement 5 execution-aware empty states keyed off `status`.

## Requirements

1. **Hard Gate**:
   - Keep ReactFlow canvas mounted in DOM for measurements, but visually and interactively gated with:
     `<div aria-hidden={!isDebugMode} className="invisible pointer-events-none opacity-0 transition-opacity duration-150">`
   - When `isDebugMode === false`, render the `EmptyState` overlay on top (`absolute inset-0 z-20 pointer-events-auto`).
   - On `isDebugMode` flip to `true`, call `fitView` on the next tick so the graph frames correctly after leaving `visibility:hidden`.
2. **Status Source**:
   - `const status = useExecutionStore(s => s.status);`
   - Expected union: `'idle' | 'running' | 'accepted' | 'wrong_answer' | 'compile_error' | 'syntax_error' | 'runtime_error'`
   - Map `compile_error` and `syntax_error` to the same render branch.
   - `running`: keep previous non-running state visible (no flicker to idle).
   - Unknown/undefined status falls back to `idle`.
3. **Empty State Copy**:
   - `idle`: Heading: "Ready to Time-Travel?", Subtext: "Run your code, then hit Debug to step through execution.", Icon: `Sparkles`
   - `running`: Heading: "Running…", Subtext: "Waiting on execution result.", Icon: `Loader2` (spinning)
   - `accepted`: Heading: "Code Accepted", Subtext: "Your logic is flawless. Hit Debug to watch your optimal solution in action.", Icon: `CheckCircle2`
   - `wrong_answer`: Heading: "Wrong Answer", Subtext: "Test cases failed. Hit Debug to step to the exact failing frame.", Icon: `XCircle`
   - `compile_error | syntax_error`: Heading: "Syntax Error", Subtext: "You can't visualize a typo. Fix your syntax before debugging logic.", Icon: `AlertTriangle`
   - `runtime_error`: Heading: "Runtime Crash", Subtext: "Execution threw an exception. Hit Debug to inspect state at the crash.", Icon: `Bug`
   - If store exposes failing test index or error line, append as muted second line (e.g. "Test 3 of 12" / "line 47").
4. **Visual Spec**:
   - Overlay: flex column, items-center, justify-center, gap-3, text-center, px-8.
   - Heading: `text-base font-medium text-foreground`.
   - Subtext: `text-sm text-muted-foreground, max-w-sm, leading-relaxed`.
   - Icon: 20-24px, text-muted-foreground, no background chip, no glow.
   - Reuse existing design tokens only. No gradients, no emoji, no exclamation marks.

## Tasks

- [ ] Task 1: Update `src/lib/store/execution-store.ts` and create `src/store/executionStore.ts` to support `status: ExecutionStatus`.
- [ ] Task 2: Create `src/components/workspace/EmptyState.tsx` adhering to the exact visual and copy specifications.
- [ ] Task 3: Create `src/components/workspace/VisualizerPanel.tsx` and integrate with `VisualizerMount.tsx`, `LinkedListVisualizer.tsx`, and visualizer engines.
- [ ] Task 4: Add unit tests verifying hard-gate and empty states across all execution statuses.
- [ ] Task 5: Run TypeScript compilation and full test suite.
