---
id: 261013-fps
slug: fix-planning-state-and-validators
date: 2026-10-13
status: complete
description: Fix planning inconsistencies, state files, requirement metrics, frame contract, and problem validators
---

# Quick Task Summary: Fix Planning Inconsistencies, State Files, and Problem Validators

## What Was Done

1. **Metrics Synchronization**:
   - Updated total requirement count from 47 to 49 in `.planning/REQUIREMENTS.md` and `.planning/ROADMAP.md` (matching the actual sum of 49 discrete requirements across PROB, WORK, EDIT, EXEC, FRAME, PLAY, VIZ, VARS, ERR, and CFG).

2. **Frame Contract Alignment (Full Snapshots for v1)**:
   - Updated `FRAME-03` in `.planning/REQUIREMENTS.md` to mandate full node snapshots per frame for v1 (eliminating delta reconstruction complexity).
   - Updated Phase 6 success criteria item 7 in `.planning/ROADMAP.md` to verify full frame snapshot storage.
   - Cleaned up `.planning/PROJECT.md` removing conflicting delta frame references.

3. **Problem Validator Hardening**:
   - In `src/problems/reorder-list.ts`: `validate` now explicitly asserts `hasCycle === false` and verifies `values.length === expected.length` before value comparison, providing specific failure messages for cycle loops or truncated results.
   - In `src/problems/middle-of-linked-list.ts`: `validate` now computes the expected middle node reference from `context.originalInput` and checks both exact node identity and the full serialized suffix against `inputList.slice(middleIndex)`, preventing false positives when linked lists contain duplicate integer values.

4. **Next Action Alignment**:
   - Updated `.planning/HANDOFF.json`, `.planning/.continue-here.md`, and `.planning/phases/01-problem-library-project-foundation/.continue-here.md` to point next action to `/gsd-ui-phase 2`.

5. **Project Validation Status**:
   - In `.planning/PROJECT.md`: Moved "solved status tracking" from validated to Active/unverified pending end-to-end execution runner integration.

6. **Config Heading Fix**:
   - In `.planning/config.json`: Updated PR body sources to point to existing headings in `REQUIREMENTS.md` (`## v1 Requirements` and `## Traceability`).

7. **Quick Task Plans Completion**:
   - Updated frontmatter status to `complete` in all quick `PLAN.md` files (`261013-crr`, `261013-ovh`, `261013-nz0`, `261013-ool`, and `261013-fps`).

## Verification

- `bun run lint`: 0 errors.
- `bun x tsc --noEmit`: 0 errors.
