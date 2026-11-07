# Quick Task 86: JetBrains-Style Inline Variable Evaluation & Monaco Theme Persistence

## Task Objective

Address user reported UI/UX issues shown in reference screenshots:

1. Monaco Editor theme reset / text turning white on bottom panel tab switch ("after click or visualizer tab").
2. JetBrains IDE-style inline evaluation badges next to active execution line in both primary and floating Monaco editors.
3. Bottom timeline tracker redundant text cleanup (display only evaluation values next to BP badge without repeating "Breakpoint hit at line X").

## Requirements

- **Theme Resilience**:
  - `CodeEditor.tsx`: set explicit typed `path` prop (`file:///workspace-editor-${problem.id}-${language}.${ext}`), `keepCurrentModel={true}`, and `saveViewState={true}` to prevent model teardown and tokenization drops on tab switches.
  - `FloatingCodePanel.tsx`: ensure `keepCurrentModel={true}` and `saveViewState={true}`.
  - `setup.ts`: ensure `registerMonacoThemes` defineTheme and setTheme are always executed safely.
- **JetBrains Inline Variable Badges**:
  - `globals.css`: style `.algo-inline-eval-badge` with rounded corners (`border-radius: 4px`), subtle background, border, italic JetBrains Mono typography, and muted slate/teal/coral accents.
  - `CodeEditor.tsx` & `FloatingCodePanel.tsx`: attach `evalDecoration` via decorations collection ref.
- **Timeline Tracker Cleanup**:
  - `execution-tracker.ts`: ensure `message` is kept clean without redundant text concatenation in `getFrames()`.
  - `TimeTravelPlayer.tsx`: render strictly formatted evaluation text next to the red breakpoint badge when present.
