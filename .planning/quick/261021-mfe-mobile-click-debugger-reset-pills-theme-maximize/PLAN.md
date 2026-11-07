---
task: 261021-mfe
title: "Fix mobile click effect scope, complete debugger reset state, restore pill-based case selection in Test Result tab, fix light theme input boxes, and add universal panel maximize buttons"
date: "2026-10-21"
status: "complete"
---

# Quick Task 48: Mobile Click Effect Scope, Debugger Reset, Pill Tabs, Theme Inputs, and Universal Maximize

## Goal

Address 5 UI/UX refinements across mobile performance, debugger lifecycle cleanup, test result case selection, light theme contrast, and split-view panel maximization.

## Tasks

1. **Targeted Mobile Click Effect**: In `src/components/ui/ClickEffect.tsx`, re-enable click ripple on small screens generally. Only suppress/disable when actively inside Fullscreen visualizer debugger mode on mobile or touching the React Flow canvas to prevent scrubbing lag.
2. **Complete Debugger Reset on 'Stop Debug'**: In `src/lib/store/execution-store.ts`, wipe all debugger state in `stopDebugging()` (including clearing frames, currentStep, isPlaying, visualizerFullscreen). In `src/components/visualizer/LinkedListVisualizer.tsx`, ensure the floating "Resume Debugger" button and header "Show Tracker" button are completely destroyed/hidden when `!isDebugMode`.
3. **Revert Test Result to Pill Tabs**: In `src/components/visualizer/ExecutionResultCard.tsx`, remove the dropdown selector and restore the clean horizontal row of interactive pill tabs (Case 1, Case 2, etc.) with check/cross status badges.
4. **Light Theme Input Box Fix**: In `src/components/visualizer/LinkedListVisualizer.tsx`, replace `bg-black/25 dark:bg-[#1A1A1A]` with semantic Tailwind classes `bg-background dark:bg-[#1A1A1A] border-border/80` and ensure active case pills adapt cleanly to light mode without dark blob backgrounds.
5. **Universal Maximize/Expand Button**: In `src/components/visualizer/LinkedListVisualizer.tsx`, move the split-pane maximize button (`toggleVisualizerMaximize`) outside the `{activeTab === 'visualizer'}` guard so it is rendered across Visualizer, Testcase, and Result tabs.
6. **Verification**: Run `bun test` and typecheck to verify 0 regressions.
