# Quick Task: Critical Mobile UX - Rebuild Mobile Editor with Native Textarea Feel

## Overview

Rebuild the mobile code editor experience for mobile screens (< 768px) and when `editorBehavior === 'phone'` usin ga native `<textarea>` overlay architecture. This eliminates Monaco touch/scroll traps on mobile, restores native momentum scrolling, prevents accidental text selection during pan/swiping, and maintains pixel-perfect syntax highlighting, exact LeetCode dark theme colors, line numbers, error highlights, and intelligent auto-indent / mobile quick symbols & suggestions.

## Requirements & Scope

1. **`MobileNativeEditor.tsx`**:
   - Dedicated component at `src/components/editor/MobileNativeEditor.tsx`.
   - Textarea Overlay Architecture:
     - Bottom layer: Syntax-highlighted `<pre>` matching LeetCode dark theme (`#1A1A1A` background, `#EFF1F6` text, `#FFA116` keywords, `#0A84FF` types, `#2CBB5D` strings, `#00B8A3` numbers, `#8A8A8A` comments).
     - Top layer: Transparent native `<textarea>` (`color: transparent`, `caret-color: #EFF1F6`, `background: transparent`).
     - Line numbers gutter (`#595959`, active/error highlights).
     - Exact typography alignment: `fontFamily`, `fontSize: 14px`, `lineHeight: 20px`, `padding: 12px`, `tabSize: 2`.
   - Native scrolling:
     - `-webkit-overflow-scrolling: touch;`, `overflow-y: auto;`, `touch-action: auto !important;`.
   - Smart mobile editing features:
     - Tab key inserts 2 spaces.
     - Enter key auto-indents to match previous line (plus extra 2 spaces if line ends with `{` or `(`).
     - Mobile quick-access symbol & suggestion bar (e.g., `Tab`, `{`, `}`, `(`, `)`, `;`, `=>`, `.` and matching keyword suggestions like `ListNode`, `head`, `val`, `next`, `return`, `null`).
2. **Integration into `CodeEditor.tsx`**:
   - In `CodeEditor.tsx`, when `isPhoneMode` is active (`editorBehavior === 'phone'` or `'auto'` on `< 768px`), conditionally render `MobileNativeEditor` instead of Monaco `<Editor />`.
   - Completely unmount Monaco on phone mode to prevent background touch-trapping, memory leaks, and CPU overhead.
   - Synchronize with `useExecutionStore` (`currentCode`, `setCurrentCode`, `saveProblemCode`, `resetProblemCode`, error lines, debugging active lines).
3. **Verification**:
   - TypeScript check with `bunx tsc --noEmit`.
   - Unit tests with `bun test`.
   - Production build with `bun run build`.

## Tasks

- [ ] Task 1: Create `src/components/editor/MobileNativeEditor.tsx` with syntax highlighter, synchronized overlay, line numbers, auto-indent, and mobile symbol bar.
- [ ] Task 2: Integrate `MobileNativeEditor` into `src/components/editor/CodeEditor.tsx` when `isPhoneMode` is true, ensuring complete unmount of Monaco and 100% store synchronization.
- [ ] Task 3: Verify TypeScript (`bunx tsc --noEmit`), test suite (`bun test`), and Next.js production build (`bun run build`).
