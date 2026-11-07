---
id: 261013-ovh
slug: architectural-refactor-core-type-system-
date: 2026-10-13
status: complete
description: Architectural refactor of core type system, domain-driven data structures folder, and generic VisualizerMount
---

# Quick Task: Architectural Refactor for Scalable v2 Data Structures

## Objective

Restructure AlgoTrace's core foundation to support multiple data structures (Trees, Graphs, Arrays, DP, Strings) beyond Linked Lists. Implement:

1. Generic core types (`ProblemDef<TInput, TExpected>`, `TestCase<TInput, TExpected>`, `DataStructureCategory`) in `src/types/index.ts`.
2. Domain-driven modular folder structure at `src/lib/data-structures/` with `linked-list` submodule and backward-compatible re-exports.
3. Decoupled Visualizer abstraction via a generic `<VisualizerMount problem={problem} />` component.
4. Strict typing across registry and problem definitions with zero build errors.

## Tasks

- Task 1: Refactor `src/types/index.ts` with generic `ProblemDef`, `TestCase`, `DataStructureCategory`, and `VisualizerType`.
- Task 2: Create `src/lib/data-structures/linked-list/` and domain abstraction layer in `src/lib/data-structures/index.ts`.
- Task 3: Create `src/components/visualizer/VisualizerMount.tsx` and decouple `WorkspaceContent.tsx`.
- Task 4: Update ProblemDef configs and registry with `dataStructureCategory` and generic types. Verify with `bun run build`.
