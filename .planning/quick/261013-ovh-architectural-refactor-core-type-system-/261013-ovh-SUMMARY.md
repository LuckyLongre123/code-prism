---
id: 261013-ovh
slug: architectural-refactor-core-type-system-
date: 2026-10-13
status: complete
description: Architectural refactor of core type system, domain-driven data structures folder, and generic VisualizerMount
---

# Quick Task Summary: Architectural Refactor for Scalable v2 Data Structures

## What Was Done

1. **Core Type System Refactor (`src/types/index.ts`)**:
   - `ProblemDef<TInput, TExpected>` is now completely generic, allowing concrete problems to type test case inputs/outputs strongly without casts.
   - Added `dataStructureCategory` (`'LinkedList' | 'Tree' | 'Graph' | 'Array' | 'DynamicProgramming' | 'String'`).
   - `TestCase<TInput, TExpected>` and `ValidationContext<TInput, TExpected>` are generic.
   - Extended `VisualizerType` with targets for future modules (`tree`, `graph`, `array`, `dp-table`).

2. **Domain-Driven Folder Structure**:
   - Created `src/lib/data-structures/linked-list/index.ts` hosting `ListNode`, `createLinkedList`, `linkedListToArray`, `detectCycle`, and `getNodeAt`.
   - Created `src/lib/data-structures/index.ts` as the central domain abstraction barrel for data structures.
   - Preserved `src/lib/linked-list/index.ts` as a clean re-export for backward compatibility.

3. **Decoupled Visualizer Shell**:
   - Created `src/components/visualizer/VisualizerMount.tsx` which acts as a generic adapter resolver based on `problem.visualizerType` and `problem.dataStructureCategory`.
   - Updated `WorkspaceContent.tsx` to mount `<VisualizerMount problem={problem} />`, making the workspace shell 100% agnostic of specific data structure representations.

4. **Code Quality & Registry**:
   - Updated `linked-list-cycle.ts`, `middle-of-linked-list.ts`, and `reorder-list.ts` with explicit `dataStructureCategory: 'LinkedList'` and typed inputs.
   - Enhanced `src/problems/registry.ts` with `getProblemsByDataStructure(category: DataStructureCategory)` to support v2 multi-structure filtering.
   - TypeScript compilation (`tsc --noEmit`) and production build (`bun run build`) passed with 0 errors.
   - Live UI rendering and navigation verified via browser subagent.
   - Changes left uncommitted per user direction.
