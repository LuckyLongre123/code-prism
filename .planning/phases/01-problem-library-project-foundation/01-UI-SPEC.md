---
phase: 1
slug: problem-library-project-foundation
status: approved
reviewed_at: 2026-10-09
shadcn_initialized: false
preset: none
created: 2026-10-09
---

# Phase 1 — UI Design Contract (Problem Library Dashboard)

> Visual and interaction contract for Phase 1: Problem Library & Project Foundation. Generated in response to LeetCode-style problem set requirements, verified against GSD UI dimensions.

---

## Design System

| Property          | Value                                                                    |
| ----------------- | ------------------------------------------------------------------------ |
| Tool              | none                                                                     |
| Preset            | not applicable                                                           |
| Component library | none (Native HTML + Tailwind CSS components)                             |
| Icon library      | inline SVG / Lucide React                                                |
| Font              | Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif |

---

## Layout & Responsive Architecture

### Desktop Layout (>= 768px)

- **Top Navbar (h-14 / 56px)**: Sticky header with AlgoTrace brand logo on the left and Theme Toggle switch on the right.
- **Header Section (pt-8 pb-4)**: Category filter tabs (`All Problems`, `Pointer Tracking`, `Mutation/Reordering`, `Implicit Lists`) and Search filter input.
- **Problem Table (`max-w-6xl mx-auto`)**: Full-width structured data table inspired by the LeetCode Problem Set:
  - Columns:
    1. **Status** (48px width, centered icon: Solved / Unsolved)
    2. **Title** (flex-1, problem title linking to `/workspace/[id]`)
    3. **Category** (180px, category pill)
    4. **Difficulty** (100px, color-coded badge: Easy / Medium / Hard)
    5. **Action** (120px, right-aligned "Solve Problem" primary CTA)
  - Rows feature subtle border separators and interactive hover highlight.

### Mobile Layout (< 768px)

- **Navbar**: Maintained at top with compact spacing.
- **Controls**: Horizontally scrollable category filter pills + full-width search input.
- **Problem Cards**: Table transforms into responsive cards:
  - Header: Problem Title + Difficulty badge
  - Metadata row: Status indicator + Category tag
  - Action: Full-width "Solve Problem" button with touch target >= 44px
- **Zero-Lag Guarantee**: Rendered as static React server or pure client components with zero heavy dependencies or layout shifts.

---

## Spacing Scale

Declared values (strictly multiples of 4):

| Token | Value | Usage                                                 |
| ----- | ----- | ----------------------------------------------------- |
| xs    | 4px   | Icon gaps, badge inner padding                        |
| sm    | 8px   | Button padding-y, compact filter gaps                 |
| md    | 16px  | Table cell padding, card inner padding, input padding |
| lg    | 24px  | Section gaps, mobile page padding                     |
| xl    | 32px  | Header-to-table vertical gap                          |
| 2xl   | 48px  | Major container breaks                                |
| 3xl   | 64px  | Page bottom padding                                   |

Exceptions: none

---

## Typography

Constrained to exactly 4 sizes and 2 weights to eliminate visual clutter:

| Role    | Size | Weight         | Line Height | Usage                                           |
| ------- | ---- | -------------- | ----------- | ----------------------------------------------- |
| Display | 24px | 600 (SemiBold) | 1.25        | Page title / Logo branding                      |
| Heading | 18px | 600 (SemiBold) | 1.3         | Problem titles, table header                    |
| Body    | 14px | 400 (Regular)  | 1.5         | Table rows, search input, filter tab text       |
| Label   | 12px | 600 (SemiBold) | 1.4         | Difficulty badges, status labels, metadata tags |

Font sizes: 12px, 14px, 18px, 24px  
Font weights: 400, 600

---

## Color Contract (60 / 30 / 10 Split)

Heavily optimized for **Dark Mode** by default, with seamless **Light Mode** support.

| Role                | Dark Mode (Default)                       | Light Mode                             | Usage                                                   |
| ------------------- | ----------------------------------------- | -------------------------------------- | ------------------------------------------------------- |
| **Dominant (60%)**  | `#0B0F17` (Deep Slate)                    | `#F8FAFC` (Slate-50)                   | Main background, body canvas                            |
| **Secondary (30%)** | `#131B2A` (Surface) / `#1E293B` (Borders) | `#FFFFFF` (Card) / `#E2E8F0` (Borders) | Navbar, table container, card backgrounds, row dividers |
| **Accent (10%)**    | `#3B82F6` (Blue-500)                      | `#2563EB` (Blue-600)                   | Primary CTA, active filter pill, input focus ring       |
| **Destructive**     | `#EF4444` (Rose-500)                      | `#DC2626` (Rose-600)                   | Error banners, connection alerts                        |

### Accent Reserved For:

The 10% accent color is strictly reserved for:

1. Primary CTA button ("Solve Problem") background & hover state
2. Active category filter pill background
3. Focus ring on search input (`focus:ring-2 focus:ring-blue-500`)

### Semantic Indicators (Functional Only):

- **Difficulty - Easy**: `#10B981` (Emerald-500 text with 10% opacity pill background)
- **Difficulty - Medium**: `#F59E0B` (Amber-500 text with 10% opacity pill background)
- **Difficulty - Hard**: `#EF4444` (Rose-500 text with 10% opacity pill background)
- **Status - Solved**: `#10B981` (Checkmark icon)
- **Status - Unsolved**: `#64748B` (Neutral slate circle icon)

---

## Copywriting Contract

| Element                      | Copy                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------ |
| **Primary CTA**              | `Solve Problem`                                                                |
| **Empty State Heading**      | `No matching problems found`                                                   |
| **Empty State Body**         | `Try selecting a different category or clearing your search filter.`           |
| **Error State**              | `Unable to load problem library. Refresh the page to retry.`                   |
| **Destructive Confirmation** | `none` (Phase 1 contains no destructive actions; problem library is read-only) |
| **Search Placeholder**       | `Search linked list problems...`                                               |
| **Category Filters**         | `All Problems`, `Pointer Tracking`, `Mutation/Reordering`, `Implicit Lists`    |
| **Theme Toggle Label**       | `Switch to light mode` / `Switch to dark mode` (`aria-label`)                  |

---

## Visuals & Accessibility

- **Primary Visual Anchor**: The problem table row list with clear difficulty badges and "Solve Problem" buttons.
- **Row Hover State**: Subtle background shift (`hover:bg-slate-800/40` in dark, `hover:bg-slate-100/70` in light) gives instant tactile feedback without lag.
- **Accessibility**:
  - Theme toggle switch includes explicit `aria-label` attribute.
  - Difficulty badges convey information with both color and visible text ("Easy", "Medium", "Hard").
  - Status icons include accessible text or `aria-label` ("Solved", "Unsolved").
  - Keyboard navigable (`Tab`, `Enter` on problem rows and buttons).

---

## Registry Safety

| Registry        | Blocks Used | Safety Gate  |
| --------------- | ----------- | ------------ |
| shadcn official | none        | not required |
| third-party     | none        | not required |

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS

**Approval:** approved 2026-10-09
