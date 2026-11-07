# Quick Task 17: Implement Global Top-Loading Progress Bar & Optimize Route Transition UX for Slow Networks

**Task Directory:** `.planning/quick/261016-ux-top-loader-route-transition-feedback/`  
**Target Scope:** Global NextTopLoader integration, Next.js streaming loading UI, and React useTransition inline feedback.

## Tasks

### Task 1: Global Top Loader Integration

- **Files**:
  - `src/app/layout.tsx`
  - `package.json`
- **Actions**:
  - Install `nextjs-toploader`.
  - Add `<NextTopLoader />` to RootLayout configured with primary teal accent `#00B8A3`, crawl speed, easing, and sleek glowing shadow.
  - Automatically binds to `<Link>` clicks and Next.js router transitions.

### Task 2: Next.js Loading UI for Route Streaming

- **Files**:
  - `src/app/loading.tsx` (new)
  - `src/app/workspace/[id]/loading.tsx`
- **Actions**:
  - Create `src/app/loading.tsx` for instantaneous dashboard streaming on slow 3G/4G connections.
  - Ensure `src/app/workspace/[id]/loading.tsx` provides zero-delay skeleton fallback during workspace navigation.

### Task 3: Elegant Inline Feedback (No Blocking Popups)

- **Files**:
  - `src/components/dashboard/ProblemTable.tsx`
  - `src/components/navbar/ProblemListDropdown.tsx`
- **Actions**:
  - Replace blocking transitions or raw static links with React's `useTransition` and `useRouter`.
  - In `ProblemTable`:
    - When "Solve" or problem title is clicked, immediately show inline `Loader2` spinner and "Loading..." state with `opacity-60`.
  - In `ProblemListDropdown`:
    - When a problem item is clicked, immediately show an inline `Loader2` spinner replacing the right arrow and apply `opacity-60` to indicate pending transition.

## Verification

- Run `bun test` to verify test suite.
- Run `bun run build` to verify clean Next.js build.
- Browser test with simulated network throttling to confirm top loader and inline spinners.
