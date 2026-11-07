# Quick Plan: Scalable Problem Generation System

Establish a scalable, standardized Problem Generation System to effortlessly add LeetCode linked list problems to AlgoTrace.

## Components to Build

1. **Core Type Definition (`src/types/index.ts`)**:
   - Ensure `order?: number;` is explicitly defined on `ProblemDef`.

2. **Master Problem Template (`src/problems/_template.ts`)**:
   - Export a fully typed, well-documented `ProblemDef<LinkedListTestCaseInput, unknown>` object.
   - Include all mandatory fields: `id`, `title`, `order`, `dataStructureCategory`, `category`, `difficulty`, `visualizerType`, `description`, `examples`, `constraints`, `starterCode`, `starterCodes` (TS & JS), `testCases`, `buildInput`, and `validate`.
   - Provide concrete examples and guidance for explicit linked lists vs in-place mutation vs return nodes.

3. **CLI Generator Script (`scripts/add-problem.js`)**:
   - Cross-platform Node / Bun script.
   - Accepts a problem slug (e.g. `reverse-linked-list` or `palindrome-linked-list`).
   - Validates input, converts to kebab-case, Title Case, and camelCase.
   - Copies `_template.ts` to `src/problems/<slug>.ts` with substituted placeholders.
   - Supports `--register` flag to automatically append import and registry array entry in `src/problems/registry.ts`.
   - Add `"add-problem": "node scripts/add-problem.js"` script to `package.json`.

4. **AI Generation Instructions (`.planning/templates/ADD_PROBLEM_PROMPT.md`)**:
   - Step-by-step standard operating procedure for AI agents when tasked with adding a new LeetCode problem.
   - Covers research, metadata mapping, input proxying, validation design, registration, and strict type verification.

## Verification

- Run `node scripts/add-problem.js` without args to verify usage output.
- Run `node scripts/add-problem.js test-problem` to verify template copying and placeholder replacement.
- Clean up any test artifact.
- Run `bun x tsc --noEmit` to verify 0 TypeScript compiler errors.
- Run `bun test` to verify all 37 tests continue to pass.
