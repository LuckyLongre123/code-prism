---
id: 261013-fps
slug: fix-planning-state-and-validators
date: 2026-10-13
status: complete
description: Fix planning inconsistencies, state files, requirement metrics, frame contract, and problem validators
---

# Quick Task: Fix Planning Inconsistencies, State Files, and Validators

## Objective

Address review findings across planning artifacts, validator correctness, and state consistency:

1. Update requirement metrics in `REQUIREMENTS.md` and `ROADMAP.md` (47 -> 49).
2. Mandate full snapshots for v1 in `FRAME-03` (`REQUIREMENTS.md`), `ROADMAP.md` (Phase 6), and `PROJECT.md`.
3. Strengthen validators in `reorder-list.ts` (assert `hasCycle === false` & length check) and `middle-of-linked-list.ts` (exact reference/suffix check).
4. Sync next actions in `.planning/HANDOFF.json` and `.continue-here.md` to `/gsd-ui-phase 2`.
5. Adjust Phase 1 validation status in `PROJECT.md`.
6. Fix heading reference in `.planning/config.json`.
7. Mark recent quick task `PLAN.md` files as `complete`.
