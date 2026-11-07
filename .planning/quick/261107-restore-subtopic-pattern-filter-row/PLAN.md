# Quick Task 107: Restore Secondary Sub-Topic / Pattern Filter Row on Home Page

## Objective
Restore the secondary row of filter pills that displays sub-topics (e.g., 'Kadane's Algo', 'Intervals', 'Pointer Tracking') when a main Pillar/Category (e.g., 'Arrays & Strings', 'Linked Lists') is selected.

## Implementation Details
1. **Dynamic Rendering in CategoryFilter.tsx**:
   - Compute `currentPillar = DSA_PILLARS.find((p) => p.id === selectedPillar)`.
   - Extract `subCategories = currentPillar?.categories ?? []`.
   - Strictly render the sub-topic row ONLY when `selectedPillar !== "all" && subCategories.length > 0`.
2. **Horizontal Scroll & Minimalist Pill Buttons**:
   - Add a scrollable horizontal container below primary pillars and above the action/search bar.
   - Include an initial "All" pill button to allow resetting category to all sub-topics within the active pillar.
   - Map each sub-topic into a sleek pill button with active (`bg-zinc-800 text-foreground font-semibold border-zinc-600/80 shadow-xs ring-1 ring-white/5`) and inactive (`bg-zinc-800/40 text-muted border-zinc-700/40 hover:bg-zinc-800/70 hover:text-foreground hover:border-zinc-600/60`) styling matching the LeetCode aesthetic.
3. **Verification**:
   - Automated unit tests in `src/components/dashboard/__tests__/catalog-redesign.test.tsx`.
   - Full test suite passing via `bun test` (479 passed).
   - TypeScript 0 errors via `tsc --noEmit`.
   - ESLint 0 errors, 0 warnings.
