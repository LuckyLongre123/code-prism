# Quick Task 16: Fix Global Navbar Context, Mobile Responsive Layouts, and Default Component States

**Task Directory:** `.planning/quick/261016-nav-navbar-context-mobile-layout-default-tab/`  
**Target Scope:** Global Navbar context routing, Workspace mobile navbar buttons, Workspace mobile 3-row layout ordering, Mobile skeleton loader, and Visualizer default tab state.

## Tasks

### Task 1: Context-Aware Navbars (MainNavbar vs WorkspaceNavbar)

- **Files**:
  - `src/components/navbar/MainNavbar.tsx` (new)
  - `src/components/navbar/WorkspaceNavbar.tsx` (new / extracted)
  - `src/components/navbar/Navbar.tsx` (route dispatcher with `usePathname`)
- **Actions**:
  - Create `MainNavbar`:
    - Renders on `/` and non-workspace routes.
    - Contains AlgoTrace logo linking to `/`.
    - Contains text navigation links: 'Home' (`href="/"`), 'About' (`href="/#about"` or `/about`), 'Contact' (`href="/#contact"` or `/contact`).
    - Contains Theme Toggle (light/dark switch).
    - Mobile menu for small viewports showing Home, About, Contact, Theme Toggle.
    - Excludes Run, Debug, and Problem List.
  - Create `WorkspaceNavbar`:
    - Renders on `/workspace/*` routes.
    - Contains Logo, Problem List dropdown with navigation arrows, Run button, Debug button, and Theme Toggle.
    - On mobile screens (`< sm`), adjust flex layout so the Debug button sits directly next to the Run button.
    - The three-dots mobile drawer contains the Theme Toggle for future-proofing.
  - Update `Navbar`:
    - Inspects `usePathname()`.
    - If `pathname?.startsWith('/workspace')`, renders `<WorkspaceNavbar />`.
    - Otherwise, renders `<MainNavbar />`.
    - Re-exports `MainNavbar` and `WorkspaceNavbar`.

### Task 2: Mobile Layout Ordering in Workspace

- **Files**:
  - `src/components/workspace/WorkspaceLayout.tsx`
  - `src/app/workspace/[id]/WorkspaceContent.tsx`
- **Actions**:
  - Update the responsive fallback (`< lg`) layout:
    - Stack the panels vertically in exact order:
      1. Top (`order-1`): Problem Description Panel
      2. Middle (`order-2`): Monaco Editor Panel
      3. Bottom (`order-3`): Visualizer / Testcases Panel
    - Ensure DOM structure and Tailwind `order-1`, `order-2`, `order-3` classes reinforce this order.
    - Maintain existing mobile panel maximize/collapse state handling so collapsing/maximizing visualizer works properly.

### Task 3: Mobile Workspace Skeleton Loader

- **Files**:
  - `src/app/workspace/[id]/loading.tsx` (new)
  - `src/app/workspace/[id]/page.tsx`
- **Actions**:
  - Create or update workspace skeleton using responsive Tailwind classes:
    - `flex lg:hidden flex-col`: Mobile 3-row vertical skeleton:
      1. Top: Problem Description skeleton
      2. Middle: Editor skeleton
      3. Bottom: Visualizer/Testcases skeleton
    - `hidden lg:flex flex-1`: Desktop 3-panel split skeleton (40% left, 60% right divided into editor & visualizer).
  - Export `loading.tsx` for Next.js App Router streaming and use in `page.tsx` Suspense boundary.

### Task 4: Default Tab State to 'Testcases'

- **Files**:
  - `src/components/visualizer/LinkedListVisualizer.tsx`
- **Actions**:
  - Change initial `activeTab` state from `'visualizer'` to `'testcases'` so test case inputs and pills are visible by default on page load.

## Verification

- Run `bun test` to verify all unit tests pass.
- Run `bun run build` to verify Next.js production build and TypeScript compilation pass with 0 errors.
- Test routes `/` and `/workspace/[id]` in browser to verify context-aware navbar, mobile navbar layout, panel ordering, and default tab state.
