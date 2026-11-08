# Quick Task 115: Responsive Architecture, Slider Alignment, Panel Sync, Code Unification & Tracker Toggle

## 1. Context & Objectives
Address critical UI polish, responsive layout architecture, and bug fixes across the visualizer and global debugger:
1. **TimeTravelPlayer Scrubber Alignment**: Center step and mutation tick pips vertically using `top: 50%` and `transform: translate(-50%, -50%)`.
2. **Panel Close Button & State Sync**: Ensure 'X' close buttons on all floating panels (`CallStackPanel`, `FloatingVariablesPanel`, `FloatingHashMapPanel`) update store state (`setIs...Open(false)`), auto-unchecking their corresponding items in the `Panels` dropdown.
3. **Unify Code Panel Component**: Remove outdated mobile code editor / local variables switcher in `FloatingCodePanel`. Use the unified Monaco `FloatingCodePanel` globally; on mobile (`< 768px`), dock at top (`w-full`, fixed height, no drag/resize).
4. **Strict Mobile View Rules (< 768px)**:
   - Hide the `Panels` dropdown in the header.
   - Only render `FloatingCodePanel` and bottom `TimeTravelPlayer` (no auxiliary panels).
   - Display a dismissible note: *"Note: Advanced debugging panels are disabled on mobile for an optimal experience."*
5. **Medium Screen Logic (768px - 1024px)**:
   - Keep `Panels` dropdown visible and allow full drag/resize.
   - Enforce mutual exclusivity among auxiliary panels (`Call Stack`, `Variables`, `Hash Maps`): opening one auto-closes the other two. `FloatingCodePanel` remains independent.
6. **HashMap Panel Polish & Positioning**:
   - Add a sleek *"Map is empty"* placeholder when size is 0.
   - Use badge styling for types: `bg-zinc-800 text-zinc-400 text-xs px-1 rounded`.
   - Default initial coordinates to top-left quadrant (`defaultX = 20, defaultY = 60`), preventing overlap with the center Code panel.
7. **TimeTravelPlayer Close/Toggle Mechanics**:
   - Fix `isOpen` prop logic in `StandardExecutionPanel` so clicking 'X' on `TimeTravelPlayer` properly unmounts it and displays the floating 'Show Tracker' pill.
   - Clicking 'Show Tracker' restores the player and hides the pill.

## 2. Execution Plan
- Edit `src/components/player/TimelineScrubber.tsx` for exact track centering.
- Edit `src/components/workspace/CallStackPanel.tsx`, `src/components/visualizer/FloatingVariablesPanel.tsx`, `src/components/visualizer/FloatingHashMapPanel.tsx` for responsive position, badge styling, empty state, and reliable close synchronization.
- Edit `src/components/visualizer/FloatingCodePanel.tsx` to remove outdated mobile variables tab and ensure unified mobile top-dock layout.
- Edit `src/lib/store/execution-store.ts` for medium-screen auxiliary mutual exclusivity.
- Edit `src/components/visualizer/StandardExecutionPanel.tsx` and `PanelsDropdown.tsx` for strict mobile rules, dismissible mobile banner, and fixed player `isOpen` gating.
- Run tests (`bun test`) and TypeScript checks (`tsc --noEmit`).
- Document in `SUMMARY.md` and commit.

