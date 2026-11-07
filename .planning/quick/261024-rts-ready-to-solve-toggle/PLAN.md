# Quick Task 51: Ready to Solve UI Filter Toggle

**Date:** 2026-10-24
**Status:** In Progress
**Directory:** .planning/quick/261024-rts-ready-to-solve-toggle

## Goal

Add isImplemented flag to the problem schema and interfaces, update the database seeding script to flag curated problems (isImplemented: true) vs skeletons (isImplemented: false), run the seed script to update MongoDB and catalog-fallback.json, and add a sleek, visually distinct Ready to Solve toggle switch on the Home Page (active by default) so users only see polished problems initially.

## Tasks

### Task 1: Schema, TypeScript Interfaces & Curated Problems Flagging

- Add isImplemented to ProblemSchema and IProblem in src/lib/db/models/Problem.ts
- Add isImplemented to ProblemDef in src/types/index.ts
- Add isImplemented to UniversalProblemItem and repository mapping in src/lib/db/repository.ts
- Update convertFallbackToProblemDef in src/problems/registry.ts
- Add isImplemented: true to the 8 curated problem definitions

### Task 2: Seed Script Update & Execution

- Update scripts/seed-problems.ts with isImplemented flags
- Run bun run scripts/seed-problems.ts
- Verify 8 implemented and 295 skeleton problems

### Task 3: Home Page UI & CategoryFilter Toggle

- Add Ready to Solve toggle switch to CategoryFilter.tsx
- Update src/app/page.tsx with readyToSolveOnly filter state (default: true)
- Update counts and reset logic
- Verify build and tests pass
