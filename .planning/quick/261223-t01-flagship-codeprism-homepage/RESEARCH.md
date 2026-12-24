# Research — Verified Codebase Tokens, Routes & Counts

- **Theme Architecture ([globals.css](file:///d:/DEV/CodePrism/src/app/globals.css))**:
  - `:root` (Soft Light): `--background: #eef0f3`, `--panel: #f7f8fa`, `--panel-hover: #e6e9ee`, `--border: #d6dae0`, `--foreground: #1f2328`, `--muted-fg: #4b5563`, `--muted: #636b78`, `--accent: #ffa116`, `--accent-fg: #1f2328`, `--accent-text: #9a5200`, `--easy: #00b8a3`, `--easy-text: #007a6c`, `--lc-blue: #0066cc`, `--error-surface: #f8e9e9`, `--error-border: #e6c3c2`, `--error-fg: #a62624`.
  - `.dark` (Dark Mode): `--background: #1a1a1a`, `--panel: #262626`, `--panel-hover: #323232`, `--border: #303030`, `--foreground: #eff1f6`, `--muted-fg: #b3b3b3`, `--muted: #8a8a8a`, `--accent: #ffa116`, `--accent-fg: #1a1a1a`, `--accent-text: #ffa116`, `--easy: #00b8a3`, `--easy-text: #00b8a3`, `--lc-blue: #0a84ff`, `--error-surface: #281414`, `--error-border: #482020`, `--error-fg: #f87171`.
  - Inline Eval CSS vars: `--inline-eval-*`, `--inline-eval-true-*`, `--inline-eval-false-*`.
- **Layout & Navigation**:
  - [layout.tsx](file:///d:/DEV/CodePrism/src/app/layout.tsx) renders `<Footer />` globally; each top-level page renders `<Navbar />` (`MainNavbar` when on `/`).
- **Routes & Real Counts**:
  - `getProblemById('linked-list-cycle')`: `questionNumber: 39`, `slug: "linked-list-cycle"`, route `/workspace/linked-list-cycle`.
  - Counts: `8` Ready to Visualize (`isProblemReadyToVisualize`), `21` Ready to Run (`isCatalogProblemReadyToRun`), `303` Catalogued (`getAllProblems()`).
- **Dependencies**: `framer-motion` `^14.6.0`, `lucide-react` `^1.55.0`.
