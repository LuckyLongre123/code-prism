# GSD Mastery Guide — CodePrism Edition

> **Get Shit Done (GSD)** is the AI workflow system installed in this project.
> This guide explains how to use it to its full potential — from daily session flow
> to advanced parallelization, quality gates, and escape hatches.

---

## 1. The Mental Model

GSD treats your project as a **pipeline with persistent state**. Every command either:

- **Adds context** (discuss, research, capture)
- **Produces artifacts** (plan, execute, verify)
- **Advances state** (progress, ship, complete)

The key insight: **the AI is an orchestrator, not a coder**. GSD spawns specialized subagents (researcher, planner, executor, verifier) each with a fresh context window. The orchestrator stays lean. This means:

- Subagents do deep work without context pollution from prior steps
- Artifacts (PLAN.md, CONTEXT.md, SUMMARY.md) are the memory between steps
- You can pause, resume, and recover from any point

### The Full Lifecycle

```
New Project     Work Sessions         Ships
────────────    ─────────────────     ──────
new-project  →  discuss-phase N   →   ship
                  |
               [ui-phase N]  (optional, for frontend)
                  |
               plan-phase N
                  |
               execute-phase N
                  |
               verify-work N
                  |
               code-review N
                  |
               → discuss-phase N+1 (repeat)
```

### Your Planning Files at a Glance

| File                        | What it is                          | When to read it               |
| --------------------------- | ----------------------------------- | ----------------------------- |
| `.planning/STATE.md`        | Current phase, history, quick tasks | Start of every session        |
| `.planning/ROADMAP.md`      | All phases, goals, success criteria | Before planning or discussing |
| `.planning/REQUIREMENTS.md` | REQ-IDs, v1/v2/out-of-scope         | Before executing              |
| `.planning/PROJECT.md`      | Constraints, decisions, core value  | When you need context         |
| `.planning/N-CONTEXT.md`    | Decisions for phase N               | Created by discuss-phase      |
| `.planning/N-PLAN.md`       | Executable tasks for phase N        | Created by plan-phase         |
| `.planning/N-SUMMARY.md`    | What was built in phase N           | Created after execution       |

---

## 2. Command Reference (Every Command You Need)

### Core Loop Commands

#### /gsd-progress

**Use:** Start every session with this. Shows exactly where you are and what to do next.

```
/gsd-progress                # Status + route to next action
/gsd-progress --next         # Auto-advance to next step (YOLO)
/gsd-progress --next --force # Bypass safety gates
/gsd-progress --do "fix the Monaco editor not mounting"  # Natural language dispatch
/gsd-progress --forensic     # Status + 6-check integrity audit
```

Best practice: Always run `/gsd-progress` when resuming after a break.
It reads STATE.md and ROADMAP.md so you don't have to.

---

#### /gsd-discuss-phase N

**Use:** Before planning. Surfaces gray areas and locks decisions into CONTEXT.md so downstream agents don't need to ask again.

```
/gsd-discuss-phase 1              # Standard discussion
/gsd-discuss-phase 1 --power      # More aggressive questioning (deeper)
/gsd-discuss-phase 1 --assumptions  # List what the AI assumes instead of asking
```

**What it produces:** `.planning/1-CONTEXT.md` — a decisions document.

Best practice: Let it ask hard questions. The more decisions locked here,
the better the PLAN.md will be. Don't rush to "Create CONTEXT.md".

---

#### /gsd-ui-phase N

**Use:** Before plan-phase for any UI-heavy phase. Generates a UI-SPEC.md with component breakdown, layout contracts, and design tokens.

```
/gsd-ui-phase 2    # Workspace Shell phase — definitely use this
```

**What it produces:** `.planning/2-UI-SPEC.md`

Best practice for CodePrism: Use before Phase 1 (problem grid), Phase 2 (workspace shell), and Phase 6 (polish). Skip for Phase 3 (execution engine — pure logic).

---

#### /gsd-plan-phase N

**Use:** Creates the actual PLAN.md with concrete executable tasks, grouped into parallel waves.

```
/gsd-plan-phase 1               # Standard: research → plan → verify
/gsd-plan-phase 1 --skip-research  # You already know exactly what to build
/gsd-plan-phase 1 --research    # Force re-research even if RESEARCH.md exists
/gsd-plan-phase 1 --skip-verify # Skip plan-checker (faster, less safe)
/gsd-plan-phase 1 --mvp         # Organize tasks as feature slices (UI→API→logic)
/gsd-plan-phase 1 --prd PRD.md  # Use PRD file instead of CONTEXT.md
/gsd-plan-phase 1 --gaps        # Close gaps found by verify-work
```

**What it produces:** `.planning/phases/01/PLAN.md` with wave-grouped tasks.

Best practice: Let the plan-checker run (don't `--skip-verify`). It catches
gaps before execution starts, which is 10x cheaper than fixing them after.

---

#### /gsd-execute-phase N

**Use:** Executes all plans in a phase using parallel subagents (one per plan, grouped into waves).

```
/gsd-execute-phase 1              # Execute all waves in parallel
/gsd-execute-phase 1 --wave 1     # Execute only Wave 1 (pace yourself)
/gsd-execute-phase 1 --interactive  # Sequential, pair-programming style
/gsd-execute-phase 1 --gaps-only  # Only execute gap-closure plans
```

Best practice: Use `--interactive` for complex phases where you want
to review each task before the next one starts (e.g., Phase 3 — execution engine).
Use standard parallel for straightforward phases (e.g., Phase 5 — adding problems).

---

#### /gsd-verify-work N

**Use:** After execution. UAT-style testing that validates success criteria one by one.

```
/gsd-verify-work 1    # Test phase 1 requirements
```

**What it produces:** `.planning/phases/01/UAT.md` + gap-closure PLAN.md files if issues found.

Best practice: Run this before moving to the next phase. If issues are found,
it auto-generates fix plans. Run `/gsd-execute-phase N --gaps-only` to apply them.

---

#### /gsd-code-review N

**Use:** After execution. Deep code analysis for bugs, security issues, and quality problems.

```
/gsd-code-review 3                  # Standard review of Phase 3 changes
/gsd-code-review 3 --depth=quick    # Fast pattern scan (~2 min)
/gsd-code-review 3 --depth=deep     # Cross-file analysis (~15-30 min)
/gsd-code-review 3 --fix            # Review + auto-fix Critical and Warning findings
/gsd-code-review 3 --fix --auto     # Review + iterative fix loop (max 3 rounds)
/gsd-code-review 3 --fix --all      # Fix Info findings too
```

Best practice for CodePrism: Always run `--depth=deep` on Phase 3
(execution engine) — security matters when running user code.

---

#### /gsd-ship

**Use:** After verify-work passes. Creates PR, writes PR body, triggers review.

```
/gsd-ship    # Push branch, create PR with auto-generated body
```

---

### Situational Commands

#### /gsd-quick "task description"

**Use:** For tasks outside the main phase roadmap that need GSD guarantees (commits, state tracking).

```
/gsd-quick "add dark mode toggle to the top nav"
/gsd-quick --research "best way to implement ResizeObserver for split pane"
/gsd-quick --full "integrate Prettier into Monaco's Format button"
/gsd-quick --validate "add keyboard shortcut Ctrl+Enter to trigger Run"
/gsd-quick list       # See all quick tasks
/gsd-quick status my-task-slug
```

When to use: Anything not in ROADMAP.md that needs to be tracked and committed properly.

---

#### /gsd-fast "task"

**Use:** Truly trivial changes — one sentence, done in 2 minutes, no planning needed.

```
/gsd-fast "fix the typo in the problem description for Middle of LinkedList"
/gsd-fast "add console.log to debug worker postMessage"
```

Rule: If you need to think about it, use `/gsd-quick`. If it's obvious, use `/gsd-fast`.

---

#### /gsd-debug "description of bug"

**Use:** Scientific method debugging with isolated subagent context.

```
/gsd-debug "Web Worker is not posting messages back to the main thread"
/gsd-debug --diagnose "React Flow re-renders entire canvas on every frame"
/gsd-debug list
/gsd-debug continue my-session-slug
```

Best practice: Use `--diagnose` first. It gives you a Root Cause Report
without touching code. Then decide if you want it to fix.

---

#### /gsd-explore "topic"

**Use:** Thinking through ideas before committing to plans.

```
/gsd-explore "should we use SharedArrayBuffer for worker communication?"
/gsd-explore "cycle detection layout algorithm options"
```

Use before discuss-phase when you have a genuinely uncertain technical decision.

---

#### /gsd-capture

**Use:** Zero-friction capture of ideas, todos, and notes mid-session.

```
/gsd-capture "add test case for self-referential node"
/gsd-capture --note "Babel standalone does not ship TS plugins"
/gsd-capture --backlog "support Python via Pyodide in v3"
/gsd-capture --seed "when we add tree support, reuse the layout algorithm"
/gsd-capture --list   # Review pending todos
```

---

#### /gsd-pause-work and /gsd-resume-work

**Use:** Clean handoff between sessions.

```
/gsd-pause-work           # Creates .continue-here.md + WIP commit
/gsd-pause-work --report  # Session report then pause
/gsd-resume-work          # Loads context, routes to next action
```

---

#### /gsd-autonomous

**Use:** Run all remaining phases without manual intervention.

```
/gsd-autonomous                     # Run all remaining phases
/gsd-autonomous --from 3            # Start from Phase 3
/gsd-autonomous --to 4              # Stop after Phase 4
/gsd-autonomous --only 5            # Run only Phase 5
/gsd-autonomous --interactive       # Discuss inline, execute in background
```

Warning: Only use on phases you're very confident about. Great for Phase 5
(adding problems, pure config). Risky for Phase 3 (execution engine).

---

#### /gsd-audit-fix

**Use:** Find and auto-fix issues across the project.

```
/gsd-audit-fix                  # Fix medium/high severity issues (max 5)
/gsd-audit-fix --max 10
/gsd-audit-fix --severity high
/gsd-audit-fix --dry-run        # Classify without fixing
```

---

### Project Management Commands

| Command                   | Use                                                      |
| ------------------------- | -------------------------------------------------------- |
| `/gsd-stats`              | Phase count, requirement coverage, git metrics, timeline |
| `/gsd-health`             | Diagnose planning directory, repair if needed            |
| `/gsd-phase`              | Add, remove, edit phases in ROADMAP.md                   |
| `/gsd-settings`           | Change model profile, workflow toggles                   |
| `/gsd-docs-update`        | Generate/update docs from actual code                    |
| `/gsd-extract-learnings`  | Extract decisions and patterns from completed phases     |
| `/gsd-cleanup`            | Archive completed phase directories                      |
| `/gsd-complete-milestone` | Archive milestone, prep for next version                 |
| `/gsd-undo`               | Safe git revert with dependency checks                   |

---

## 3. Decision Tree — Which Command Do I Use?

```
Starting a new session?
  → /gsd-resume-work  (after a pause)
  → /gsd-progress     (normal start)

Something broke?
  → /gsd-debug "description"

Small obvious fix (< 2 min)?
  → /gsd-fast "fix"

Task outside roadmap?
  → /gsd-quick "task"

Ready to work on a phase?
  → Step 1: /gsd-discuss-phase N      (lock decisions)
  → Step 1b: /gsd-ui-phase N          (if UI-heavy)
  → Step 2: /gsd-plan-phase N         (generate PLAN.md)
  → Step 3: /gsd-execute-phase N      (build it)
  → Step 4: /gsd-verify-work N        (test it)
  → Step 5: /gsd-code-review N --fix  (review + fix)
  → Step 6: /gsd-ship                 (create PR)

Want to think about an idea?
  → /gsd-explore "topic"

Need to capture a thought?
  → /gsd-capture [--note / --backlog / --seed]

Going offline mid-phase?
  → /gsd-pause-work

Trust the AI to run everything?
  → /gsd-autonomous --interactive
```

---

## 4. Power Patterns — What to Say for Best Output

### Pattern 1: Seed discuss-phase with What You Already Know

Don't run `/gsd-discuss-phase 1` naked. Tell it what's already decided:

```
/gsd-discuss-phase 2

I already know:
- Left panel uses CSS Grid with a resizable drag handle (not react-resizable)
- Monaco uses 'vs-dark' theme
- Static visualizer shows 3 initial nodes: [1] → [2] → [3] → null
- Pointer badges use absolute positioning inside the custom node component

Discuss: Should we use CSS variables or Tailwind for the node highlight colors?
```

### Pattern 2: Skip Discussion Entirely with --prd

When you have a detailed spec:

```
/gsd-plan-phase 1 --prd PRD.md
```

GSD parses the PRD, creates CONTEXT.md automatically, goes straight to planning.

### Pattern 3: Wave Pacing for Token Quota

If a phase has 4 waves and you don't want to burn quota at once:

```
/gsd-execute-phase 3 --wave 1    # Wave 1 today
# Review output
/gsd-execute-phase 3 --wave 2    # Wave 2 tomorrow
```

### Pattern 4: Force Research for Uncertain Implementation

Don't know the best approach? Force research before planning:

```
/gsd-plan-phase 3 --research
```

Forces a fresh researcher agent to investigate BEFORE the planner writes tasks.

### Pattern 5: Interactive Mode for Complex Logic

Phase 3 (execution engine) has risky code. Use interactive mode:

```
/gsd-execute-phase 3 --interactive
```

You get a checkpoint after every task. Review, say "continue" or "fix X first".

### Pattern 6: The Gap-Closure Loop

After verify-work finds issues:

```
/gsd-verify-work 3              # Finds gaps
/gsd-execute-phase 3 --gaps-only  # Fix only the gaps
/gsd-verify-work 3              # Re-verify: should pass
```

### Pattern 7: Forensic Mode When Things Feel Off

```
/gsd-progress --forensic
```

Runs 6 integrity checks: file consistency, requirement coverage, orphaned artifacts,
state drift, commit gaps, and planning health.

### Pattern 8: The Natural Language Dispatcher

Not sure which command to use:

```
/gsd-progress --do "I want to start working on the linked list cycle problem config"
/gsd-progress --do "the worker is throwing an error I don't understand"
/gsd-progress --do "I want to add a test case for palindrome linked list"
```

GSD analyzes your intent, picks the right command, confirms with you, hands off.

---

## 5. CodePrism-Specific Workflow Sequence

```
# SESSION START
/gsd-resume-work         # or /gsd-progress

# PHASE 1: Problem Library
/gsd-ui-phase 1          # Problem grid is UI — design contract first
/gsd-discuss-phase 1     # Lock: card layout, routing, ProblemDef location
/gsd-plan-phase 1 --mvp  # MVP slice: stub 3 problems, render grid, click to navigate
/gsd-execute-phase 1
/gsd-verify-work 1
/gsd-code-review 1 --fix

# PHASE 2: Workspace Shell
/gsd-ui-phase 2          # Most UI-heavy phase — definitely get UI-SPEC first
/gsd-discuss-phase 2     # Lock: split pane, Monaco version, tab structure
/gsd-plan-phase 2
/gsd-execute-phase 2 --interactive  # Review Monaco setup before moving on
/gsd-verify-work 2
/gsd-code-review 2 --fix

# PHASE 3: Execution Engine — Maximum care
/gsd-discuss-phase 3     # Lock: Babel plugin, Proxy handler design, frame batching
/gsd-plan-phase 3 --research  # Force research — Babel AST is tricky
/gsd-execute-phase 3 --interactive  # Review every task: worker, Proxy, Babel transform
/gsd-verify-work 3
/gsd-code-review 3 --depth=deep --fix  # Deep review: user code execution = security

# PHASE 4: Time-Travel Player
/gsd-discuss-phase 4
/gsd-plan-phase 4
/gsd-execute-phase 4
/gsd-verify-work 4
/gsd-code-review 4 --fix

# PHASE 5: Full Problem Library — Config-heavy, low risk
/gsd-autonomous --only 5 --interactive
/gsd-verify-work 5

# PHASE 6: Polish
/gsd-discuss-phase 6
/gsd-plan-phase 6 --mvp     # Slice: edges, variables panel, error UX, delta frames
/gsd-execute-phase 6
/gsd-verify-work 6
/gsd-code-review 6 --fix --all  # Fix everything including Info findings
/gsd-audit-fix --source audit-uat  # Catch UAT gaps across all phases

# SHIP
/gsd-ship
```

---

## 6. Session Hygiene Rules

**Rule 1: Always Start with /gsd-progress**
It reads STATE.md and ROADMAP.md for you. Never start coding without knowing where you are.

**Rule 2: /gsd-pause-work Before Closing**
Never just close the chat. Run `/gsd-pause-work` first. It creates `.continue-here.md`
with your exact position, what's done, what's remaining, and any open decisions.

**Rule 3: One Phase at a Time**
Don't execute Phase 2 while planning Phase 3. State gets inconsistent.
Wait for verify-work to pass before starting discuss on the next phase.

**Rule 4: Use --note for Learnings**
Every time you discover something unexpected:

```
/gsd-capture --note "Babel standalone does not ship TS plugins — use babel-preset-typescript separately"
```

**Rule 5: Never Skip Verify**
`/gsd-verify-work` is the gate. The auto-generated gap plans make fixing cheap.
Skipping makes it expensive later.

**Rule 6: Let Subagents Do the Deep Work**
Each subagent gets a fresh 100% context window with exactly the files it needs.
Don't try to plan in the same context where you're chatting.

---

## 7. Flags Quick Reference

| Flag                          | Works With                    | What It Does                       |
| ----------------------------- | ----------------------------- | ---------------------------------- |
| `--research`                  | `plan-phase`                  | Force-refresh RESEARCH.md          |
| `--skip-research`             | `plan-phase`                  | Skip research entirely             |
| `--gaps`                      | `plan-phase`                  | Close verify-work gaps only        |
| `--skip-verify`               | `plan-phase`                  | Skip plan-checker                  |
| `--mvp`                       | `plan-phase`                  | Vertical feature slice mode        |
| `--prd FILE`                  | `plan-phase`                  | Use PRD file instead of CONTEXT.md |
| `--wave N`                    | `execute-phase`               | Execute only Wave N                |
| `--interactive`               | `execute-phase`, `autonomous` | Sequential with checkpoints        |
| `--gaps-only`                 | `execute-phase`               | Only gap-closure plans             |
| `--depth=quick/standard/deep` | `code-review`                 | Review thoroughness                |
| `--fix`                       | `code-review`                 | Auto-fix after reviewing           |
| `--fix --auto`                | `code-review`                 | Iterative fix loop (max 3 rounds)  |
| `--fix --all`                 | `code-review`                 | Fix Info findings too              |
| `--diagnose`                  | `debug`                       | Root cause report without fixing   |
| `--next`                      | `progress`                    | Auto-advance to next step          |
| `--forensic`                  | `progress`                    | Add 6-check integrity audit        |
| `--do "..."`                  | `progress`                    | Natural language command dispatch  |
| `--full`                      | `quick`                       | Full quality pipeline              |
| `--validate`                  | `quick`                       | Plan-check + verify only           |
| `--research`                  | `quick`                       | Research before planning           |
| `--discuss`                   | `quick`                       | Add discussion phase               |
| `--from N`                    | `autonomous`                  | Start from phase N                 |
| `--to N`                      | `autonomous`                  | Stop after phase N                 |
| `--only N`                    | `autonomous`                  | Run only phase N                   |
| `--dry-run`                   | `audit-fix`                   | Show findings without fixing       |

---

## 8. The Artifact Trail

```
.planning/
  config.json         <- Workflow settings
  PROJECT.md          <- Living project context + decisions
  REQUIREMENTS.md     <- REQ-IDs + traceability
  ROADMAP.md          <- 6 phases with success criteria
  STATE.md            <- Current phase + history

  phases/
    01/
      CONTEXT.md      <- discuss-phase output
      UI-SPEC.md      <- ui-phase output
      RESEARCH.md     <- plan-phase research
      PLAN.md         <- executable tasks in waves
      SUMMARY.md      <- what was built
      UAT.md          <- verify-work test results
      REVIEW.md       <- code-review findings

    02/ ... 06/       <- Same structure per phase

  quick/              <- /gsd-quick tasks (outside roadmap)
  debug/              <- /gsd-debug sessions

.continue-here.md     <- pause-work handoff (root level)
```

---

## 9. When Things Go Wrong

| Symptom                        | Command                                              |
| ------------------------------ | ---------------------------------------------------- |
| Don't know where you are       | `/gsd-progress`                                      |
| Something is broken            | `/gsd-debug "description"`                           |
| Planning files inconsistent    | `/gsd-progress --forensic`                           |
| Planning directory corrupt     | `/gsd-health`                                        |
| Need to undo a bad phase       | `/gsd-undo`                                          |
| Phase is going wrong direction | `/gsd-phase` (edit ROADMAP.md)                       |
| Bad code from execution agent  | `/gsd-code-review N --fix` then `/gsd-verify-work N` |
| Context ran out mid-phase      | `/gsd-resume-work`                                   |

---

_Last updated: 2026-10-09 | CodePrism Phase 1 — ready to build_
