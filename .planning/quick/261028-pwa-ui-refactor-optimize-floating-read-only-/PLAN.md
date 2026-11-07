# Quick Task: UI REFACTOR: OPTIMIZE FLOATING READ-ONLY CODE PANEL FOR DESKTOP DEBUGGING

## Task Description

Clean up redundant toggles and optimize the Floating Code Panel UX for desktop debugging while leaving mobile untouched.

1. **Clean Up Top-Right Toggles (`LinkedListVisualizer.tsx`)**:
   - Remove the separate Expand/Collapse (`toggleFullscreen`) arrow button next to the `</> Code` button in the canvas corner controls.
   - The single `</> Code` button toggles the floating code panel on desktop.
2. **Clean Up Panel Header Toggles (`FloatingCodePanel.tsx`)**:
   - In desktop view (`!isMobile`), remove the 'Variables' tab and tab bar switching logic from the panel header. Keep the header drag handle and close 'X' button.
   - Ensure the draggable function name pill (e.g., `isPalindrome()`) in the canvas acts strictly as a drag anchor. Remove its `onClick` toggle behavior so users don't accidentally close the panel while trying to drag it.
3. **Enhance Execution Line Visibility (Auto-Scroll)**:
   - In `FloatingCodePanel.tsx`, implement auto-scrolling to the active execution line when `currentStep` changes.
   - Use `editor.revealLineInCenter(lineNumber)` so the active line stays centered in view on desktop without requiring manual scrolling.
   - Keep mobile view logic completely untouched.

## Tasks

- [ ] Task 1: Update `src/components/visualizer/LinkedListVisualizer.tsx` to remove the redundant expand/collapse arrow button next to `</> Code`.
- [ ] Task 2: Refactor `src/components/visualizer/FloatingCodePanel.tsx` to remove the 'Variables' tab on desktop, convert the function name pill to a pure drag anchor (no `onClick`), and auto-scroll `editor.revealLineInCenter(lineNumber)` on `currentStep` changes.
- [ ] Task 3: Validate with `node node_modules/typescript/bin/tsc --noEmit` and `bun test`.
