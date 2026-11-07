# Quick Task 111: Global Debugger UX Polish, Loked Breakpoints, Flcoating Variables Panel & Mobile Touch Fix

## Goals
1. **Global Debugger Default Layout (For `isVisualizable: false`)**:
   - For non-visualizable problems entering Debug/Max-Size mode, open both 'Floating Code Panel' and 'Call Stack Panel' by default.
   - Dynamically calculate initial `x, y` of `FloatingCodePanel` centered on container/screen like a modal while preserving drag and resize.
2. **Lock Breakpoints in Debug Mode**:
   - In `FloatingCodePanel` and `CodeEditor`, ignore `onMouseDown` on Monaco's glyph margin when `isDebugMode` is active or inside the floating panel.
3. **New Floating Variables Panel**:
   - Create `src/components/visualizer/FloatingVariablesPanel.tsx` with drag, resize, minimize, and scrollable `VariablesTabContent`.
   - Add store actions: `isFloatingVariablesOpen`, `setIsFloatingVariablesOpen`, `toggleFloatingVariables`.
   - Add `{x} Vars` toggle buttons in `StandardExecutionPanel` max-size and fullscreen headers.
   - Automatically reset visibility on exiting debug or max-size mode.
4. **Fix Mobile Breakpoint Addition (Code Editor)**:
   - Apply `touch-action: pan-y !important` and wider glyph margin on small screens in `globals.css`.
   - Attach touch event listeners (`touchstart`, `touchend`) to Monaco's margin DOM node to reliably toggle breakpoints on mobile.
   - In `MobileNativeEditor`, add `onTouchEnd` with `touchAction: "manipulation"` to gutter buttons.
5. **Code Quality Pipeline**:
   - Run `npx eslint src --fix`
   - Run `tsc --noEmit` and `bun test`
   - Run `npx prettier --write .`
   - Commit cleanly with descriptive message.
