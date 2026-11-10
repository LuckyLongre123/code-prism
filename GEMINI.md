# CodePrism — Project Instruction File (GEMINI.md)

## Project

**CodePrism** — Web-based interactive Linked List visualizer and time-travel debugger.

See `.planning/PROJECT.md` for full context.
See `.planning/ROADMAP.md` for phase structure.
See `.planning/REQUIREMENTS.md` for all requirements with REQ-IDs.
See `.planning/STATE.md` for current phase and workflow state.

## GSD Workflow Enforcement

This project uses the **Get Shit Done (GSD)** workflow. Follow these rules on every task:

### Before Starting Any Phase

1. Read `.planning/STATE.md` to confirm the current phase
2. Read the phase section in `.planning/ROADMAP.md` for goal, requirements, and success criteria
3. Read `.planning/PROJECT.md` for constraints and key decisions

### During Execution

- **Commit atomically** after each plan completes — don't batch commits
- **Never skip verification** — each phase has success criteria; confirm them before marking done
- **Respect the tech stack** — Next.js App Router, TypeScript, Tailwind CSS, @monaco-editor/react, reactflow, zustand, Web Workers, @babel/standalone — no substitutions
- **No eval on main thread** — all user code execution must run inside a Web Worker

### Key Technical Constraints (Never Violate)

- `MAX_FRAMES = 1000` — hard step limit enforced in the worker
- `MAX_EXECUTION_TIME = 2000ms` — main thread manages setTimeout, terminates worker, clears loading state, and dispatches Timeout Error
- `@babel/standalone` with `typescript` preset strips TS annotations before passing code to Worker's `Function` constructor
- Dynamic wrapper inside the worker explicitly invokes the user's function: `const solve = ...; return solve(...inputs);`
- `@babel/standalone` and Monaco must be **dynamically imported** (never in the main bundle)
- Babel + Proxy are both required for complete tracking — do not use either alone
- Full frames: for v1, store FULL snapshots per frame (Record<string, NodeData> for O(1) lookups; no delta reconstruction)
- Discriminated union `ProblemInput` (`type: 'explicit' | 'implicit'`) in `ProblemDef.buildInput` to support both explicit lists and virtual getNext graphs

### Phase Completion Gate

A phase is done when:

1. All success criteria in ROADMAP.md are verifiably met
2. Code is committed with a descriptive message referencing the phase
3. STATE.md is updated to reflect the completed phase

### Next Command

After each phase, run: `/gsd-discuss-phase <N+1>` or `/gsd-plan-phase <N+1>`

## Architecture Quick Reference

```
User Code (string)
   │
   ▼ postMessage
[Web Worker]
   ├─ Babel AST instrumentation
   ├─ ListNode Proxy wrapping
   ├─ Execute with new Function()
   └─ Return { frames, output, error }
   │
   ▼
[Main Thread — Zustand Store]
   ├─ frames[] stored
   ├─ currentStep driven by slider/player
   └─ React Flow renders frame[currentStep]
```

## File Structure Conventions

```
src/
  app/              # Next.js App Router pages
  components/
    editor/         # Monaco editor wrapper
    visualizer/     # React Flow canvas, custom nodes/edges
    player/         # Slider, play/pause, step controls
    layout/         # Split pane, tabs
  lib/
    worker/         # Web Worker file (executor.worker.ts)
    instrumentation/ # Babel AST transforms
    tracker/        # Proxy wrapper, snapshot recorder
    store/          # Zustand useDebuggerStore
  problems/         # ProblemDef config files (one per problem)
    registry.ts     # Problem index / registry
    linked-list-cycle.ts
    middle-of-linked-list.ts
    reorder-list.ts
    ... (one file per problem)
  types/
    index.ts        # Frame, ProblemDef, ListNode interfaces
```
