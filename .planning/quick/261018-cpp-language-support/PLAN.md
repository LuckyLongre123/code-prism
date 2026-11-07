# Quick Task 38: Scalable Architecture C++ Language Integration

## Goal

Add 'C++' as a first-class supported language in the Monaco Code Editor to validate AlgoTrace's multi-language scalable architecture. Include C++ types, templates, active problem starter codes, language switching, localStorage persistence, editor features (Ctrl+S, zoom, custom cursor), and a graceful execution fallback informing the user that C++ execution requires WebAssembly and is planned for v2.

## Key Changes

1. **Types & Problem Definitions**:
   - `src/types/index.ts`: Update `ProblemDef.starterCodes` to explicitly support `cpp?: string`.
   - `src/problems/_template.ts`: Add C++ starter code template (`class Solution { public: ... };`).
   - `src/problems/linked-list-cycle.ts`, `src/problems/happy-number.ts`, `src/problems/middle-of-the-linked-list.ts`, `src/problems/reorder-list.ts`: Add LeetCode C++ starter code definitions.

2. **Language Selector & Editor Integration**:
   - `src/components/editor/EditorToolbar.tsx`: Add `'cpp'` to `EditorLanguage` and `SUPPORTED_LANGUAGES` with label `'C++'`.
   - `src/components/editor/CodeEditor.tsx`:
     - Update `getStarterForLang` to handle `'cpp'`.
     - When switching to `'cpp'`, Monaco sets model language to `'cpp'` for native C++ syntax highlighting and bracket matching.
     - Synchronize `activeLanguage` in `useExecutionStore`.

3. **Storage & Persistence**:
   - `src/lib/storage/safe-storage.ts`: Update `SupportedLanguage` union to `'typescript' | 'javascript' | 'cpp'`.
   - Ensure debounced auto-save and Ctrl+S handle `cpp` code safely under `algotrace_code_{id}`.

4. **Execution Engine Graceful Fallback**:
   - `src/lib/store/execution-store.ts`:
     - Track `activeLanguage: 'typescript' | 'javascript' | 'cpp'`.
     - In `triggerRun` and `runExecution`, if `activeLanguage === 'cpp'`, intercept execution before posting to the Web Worker.
     - Switch to Result tab and set themed error message:
       `"C++ execution requires WebAssembly and is coming in v2. Editor and auto-save are fully active."`
     - Also dispatch toast / notice to provide immediate feedback.
   - `src/components/visualizer/ExecutionResultCard.tsx`:
     - Render clean themed notice for C++ WebAssembly v2 requirement with amber/info badge instead of generic crash.

5. **Testing & Verification**:
   - Update `code-storage.test.ts` to test C++ persistence and language switching.
   - Update `execution-store.test.ts` to test C++ execution interception fallback.
   - Run `bun test`, `bun x tsc --noEmit`, and `bun run build`.
