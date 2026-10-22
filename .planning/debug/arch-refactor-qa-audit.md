---
status: in_progress
trigger: "ARCHITECTURAL REFACTOR & REAL-BROWSER FULL-SYSTEM QA AUDIT across 8 problems and debug subsystems"
created: "2026-10-22"
updated: "2026-10-22"
slug: "arch-refactor-qa-audit"
---

## Symptoms
- Problem configurations have manual boilerplate `buildInput` and `validate` logic per problem file.
- Custom testcases (`+`) only cloned previous expected or checked cycle `pos`, rather than computing true expected output via an oracle reference function.
- In-place mutation problem (`reorder-list` #143) returns `void` (`undefined`), leading to validation failure unless mutated `head` is serialized.
- Switching testcases inside the Visualizer/Debugger triggers the 2 runs / 5s rate limiter or risks IPC memory congestion.
- Breakpoints can be pruned by micro-step noise filtering.
- Language selector availability/persistence between TypeScript, JavaScript, and C++ needs unified handling.
- 2D Circular cycle entry angle needs optimal positioning so incoming edges don't slice across the ring.
- Light theme token consistency in Testcase/Result panels and mobile click ripple isolation on canvas.
- Debugger minimization and `Stop Debug` cleanup leaves ghost buttons or locks editor typing.

## Current Focus
hypothesis: Architectural refactoring of problem definitions and execution/layout subsystems will resolve all 8 contradictions cleanly.
test: Run test suite, then start dev server and run Chrome browser interactive QA across all 8 problems.
expecting: Stage A architectural fixes pass all tests; Stage B browser sessions verify seamless layout, execution, debugging, and theme handling.
next_action: "Execute Stage A: Declarative Problem Architecture and 8 Critical Fixes"
