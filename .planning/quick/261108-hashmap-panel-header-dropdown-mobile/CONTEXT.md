# Quick Task 114: Draggable HashMap Panel, Panels Header Dropdown & Mobile Responsiveness

## Discussion Decisions (Locked)

1. **Map Mutation Interception & Serialization**:
   - **Decision**: Wrap `Map` in worker sandbox to intercept mutations (`set`, `delete`, `clear`) and snapshot entries on every step.
   - **Serialization Format**: `_maps: { [mapVarName]: [{ key: string, keyType: string, val: string | number | boolean | null | object, valType: string }] }`.
   - **Scope Inspection**: On every statement execution (`line()` and `setVar()`), also scan active scopes for `Map` instances so both assignments and method mutations are captured in `_maps`.

2. **HashMapPanel Auto-Open Behavior**:
   - **Decision**: Auto-open the Floating HashMap Panel when a `Map` is first detected in scope.
   - **Manual Control**: Accessible and toggleable anytime via the new 'Panels' dropdown.
   - **Display Design**: Glassmorphic card displaying `Key (type) | Value (type)` inline without hover tooltips (e.g., `12 [str] -> 1 [num]`) with subtle muted text colors for types.

3. **Panels Header Dropdown**:
   - **Decision**: Consolidate individual inline buttons (`Code`, `Stack`, `Vars`) in the max-size / visualizer header into a single sleek `Panels` dropdown menu with layout/grid icon.
   - **Checklist Items**:
     - `[x] Code Editor`
     - `[x] Call Stack`
     - `[x] Variables`
     - `[x] Hash Maps` (active/badged when maps exist)
   - Tapping any item toggles the corresponding floating panel.

4. **Mobile & All-Screen Responsiveness (< 768px)**:
   - **Decision**: Single active bottom-sheet. On screens `< 768px`, floating panels dock as bottom-sheets (`width: 100%`, restricted height `max-h-[45vh]`) with drag disabled. Opening or selecting a panel closes previously open panels to avoid cluttering the small screen.
   - Bottom `TimeTravelPlayer` and visualizer canvas remain completely intact and unobstructed with strict z-index layering (`TimeTravelPlayer`: `z-[60]`, bottom-sheets: `z-[55]`, header dropdown: `z-[70]`).

