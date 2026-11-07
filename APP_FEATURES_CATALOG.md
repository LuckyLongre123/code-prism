# AlgoTrace — Complete Application Features & Behavior Specification

This document provides an exhaustive, granular inventory of every feature, capability, subsystem, and micro-interaction in **AlgoTrace**, accompanied by the exact logic of how each feature operates and reacts to user inputs, system events, and state transitions.

---

## Table of Contents

1. [Global App Shell & System Infrastructure](#1-global-app-shell--system-infrastructure)
   - [1.1 Theme Engine (Dark / Light Mode)](#11-theme-engine-dark--light-mode)
   - [1.2 Custom Cursor Engine](#12-custom-cursor-engine)
   - [1.3 Click Ripple Effect System](#13-click-ripple-effect-system)
   - [1.4 Global Toast Notification System](#14-global-toast-notification-system)
   - [1.5 Safe LocalStorage Layer](#15-safe-localstorage-layer)
   - [1.6 Workspace Error Boundary & Crash Protection](#16-workspace-error-boundary--crash-protection)
2. [Navigation & Global Menus](#2-navigation--global-menus)
   - [2.1 Main Header Navbar](#21-main-header-navbar)
   - [2.2 Workspace Header Navbar](#22-workspace-header-navbar)
   - [2.3 Problem Selector Dropdown](#23-problem-selector-dropdown)
   - [2.4 Global Footer](#24-global-footer)
3. [Problem Catalog & Landing Page (`/`)](#3-problem-catalog--landing-page-)
   - [3.1 Hero Banner & Quick Launch](#31-hero-banner--quick-launch)
   - [3.2 Search & Multi-Criteria Filtering](#32-search--multi-criteria-filtering)
   - [3.3 Problem Cards Grid](#33-problem-cards-grid)
   - [3.4 Solved Status Persistence](#34-solved-status-persistence)
4. [Marketing & Informational Pages](#4-marketing--informational-pages)
   - [4.1 About Page (`/about`)](#41-about-page-about)
   - [4.2 Contact & Feedback Page (`/contact`)](#42-contact--feedback-page-contact)
   - [4.3 Settings Page (`/settings`)](#43-settings-page-settings)
5. [Workspace Shell & Panels (`/workspace/[id]`)](#5-workspace-shell--panels-workspaceid)
   - [5.1 Split Pane Layout & Resizing](#51-split-pane-layout--resizing)
   - [5.2 Problem Description Panel](#52-problem-description-panel)
   - [5.3 Markdown & Syntax Renderer](#53-markdown--syntax-renderer)
   - [5.4 Custom Testcase Manager](#54-custom-testcase-manager)
   - [5.5 Execution Test Results Panel](#55-execution-test-results-panel)
6. [Monaco Code Editor & Tooling](#6-monaco-code-editor--tooling)
   - [6.1 Monaco Editor Integration](#61-monaco-editor-integration)
   - [6.2 TypeScript / JavaScript IntelliSense & Autocomplete](#62-typescript--javascript-intellisense--autocomplete)
   - [6.3 C++ IntelliSense, Grammar & Snippet Engine](#63-c-intellisense-grammar--snippet-engine)
   - [6.4 Editor Action Toolbar](#64-editor-action-toolbar)
   - [6.5 Auto-Save & Manual Save Engine](#65-auto-save--manual-save-engine)
   - [6.6 Code Reset Modal](#66-code-reset-modal)
   - [6.7 Gutter Breakpoints](#67-gutter-breakpoints)
   - [6.8 Floating Code Panel (Debug Mode)](#68-floating-code-panel-debug-mode)
7. [Code Execution Sandbox & Web Worker](#7-code-execution-sandbox--web-worker)
   - [7.1 Dedicated Web Worker Execution Architecture](#71-dedicated-web-worker-execution-architecture)
   - [7.2 Main Thread Watchdog Timer (2000ms Hard Limit)](#72-main-thread-watchdog-timer-2000ms-hard-limit)
   - [7.3 Sliding-Window Rate Limiter Guard](#73-sliding-window-rate-limiter-guard)
   - [7.4 C++ Pre-Execution Interception](#74-c-pre-execution-interception)
   - [7.5 Payload Sanitization & Circular Reference Stripping](#75-payload-sanitization--circular-reference-stripping)
   - [7.6 Human-Friendly Error Translation Engine](#76-human-friendly-error-translation-engine)
8. [Babel AST Instrumentation & Tracking Engine](#8-babel-ast-instrumentation--tracking-engine)
   - [8.1 Dynamic Babel AST Transformation](#81-dynamic-babel-ast-transformation)
   - [8.2 AST Hook Injection Rules](#82-ast-hook-injection-rules)
   - [8.3 Multi-Language Comment & Directive Stripper](#83-multi-language-comment--directive-stripper)
   - [8.4 ListNode Proxy Tracking](#84-listnode-proxy-tracking)
   - [8.5 Array Proxy Tracking & Mutation Interception](#85-array-proxy-tracking--mutation-interception)
   - [8.6 Deterministic Snapshot Generator](#86-deterministic-snapshot-generator)
   - [8.7 Micro-Step Noise Filtering](#87-micro-step-noise-filtering)
   - [8.8 Implicit Scalar / Array Problem Support](#88-implicit-scalar--array-problem-support)
9. [Interactive Graph Visualizer (React Flow)](#9-interactive-graph-visualizer-react-flow)
   - [9.1 Interactive Canvas & Controls](#91-interactive-canvas--controls)
   - [9.2 Custom Linked List Node Component](#92-custom-linked-list-node-component)
   - [9.3 Pointer Badges & Stacking](#93-pointer-badges--stacking)
   - [9.4 Forward Edges & Smoothstep Routing](#94-forward-edges--smoothstep-routing)
   - [9.5 2D Circular Cycle Layout Engine](#95-2d-circular-cycle-layout-engine)
   - [9.6 Custom Cycle Edge (Curved Arc with Flow Particles)](#96-custom-cycle-edge-curved-arc-with-flow-particles)
   - [9.7 Null Terminal Node](#97-null-terminal-node)
   - [9.8 Smart Viewport Auto-Tracking](#98-smart-viewport-auto-tracking)
   - [9.9 Large Input Safeguard (20-Node Cutoff)](#99-large-input-safeguard-20-node-cutoff)
10. [Time-Travel Debugger & Playback Engine](#10-time-travel-debugger--playback-engine)
    - [10.1 Floating Player Dock](#101-floating-player-dock)
    - [10.2 60 FPS RequestAnimationFrame Playback Engine](#102-60-fps-requestanimationframe-playback-engine)
    - [10.3 Playback Speed Selector](#103-playback-speed-selector)
    - [10.4 Stepping & Navigation Controls](#104-stepping--navigation-controls)
    - [10.5 Timeline Scrubber & Event Milestone Markers](#105-timeline-scrubber--event-milestone-markers)
    - [10.6 Local Variables Inspector Panel](#106-local-variables-inspector-panel)
    - [10.7 Global Keyboard Shortcuts Manager](#107-global-keyboard-shortcuts-manager)

---

## 1. Global App Shell & System Infrastructure

### 1.1 Theme Engine (Dark / Light Mode)

- **Source:** [`src/lib/store/theme-store.ts`](file:///d:/DEV/mode-trace/src/lib/store/theme-store.ts)
- **What it does:** Provides app-wide dark and light mode synchronization. Supports `'dark'`, `'light'`, or `'system'` detection.
- **How it reacts:**
  - **On Initial Load:** Reads `localStorage.getItem('algotrace:theme')`. If missing or set to `'system'`, queries `window.matchMedia('(prefers-color-scheme: dark)')` to determine current OS preference.
  - **On Toggle (`toggleTheme()`):** Flips between `'dark'` and `'light'`. Toggles the CSS `.dark` class on `document.documentElement` immediately, setting `data-theme` attribute to match.
  - **Cross-Tab Synchronization:** Attaches a `window.addEventListener('storage', ...)` listener. If the user changes theme in another browser tab, the active page updates instantly without a page refresh.
  - **UI Transition:** All theme transitions execute with smooth 200ms CSS transitions on background and text colors.

### 1.2 Custom Cursor Engine

- **Source:** [`src/components/ui/CustomCursorEngine.tsx`](file:///d:/DEV/mode-trace/src/components/ui/CustomCursorEngine.tsx), [`src/lib/store/settings-store.ts`](file:///d:/DEV/mode-trace/src/lib/store/settings-store.ts)
- **What it does:** Replaces the standard browser arrow and pointer cursors with custom visual cursors across the entire app, including the Monaco code editor.
- **Preset Options:**
  - `default`: Native OS cursor.
  - `crosshair`: Minimal geometric SVG crosshair.
  - `code`: Custom IDE terminal caret cursor.
  - `custom`: User-uploaded image.
- **How it reacts:**
  - **DOM Ingestion:** Dynamically updates `--cursor-default` and `--cursor-pointer` CSS variables on `document.documentElement`.
  - **Monaco Editor Override:** Standard Monaco code editors resist global cursor changes by managing their own canvas styles. The engine injects a dynamic `<style id="algotrace-monaco-cursor">` into `<head>` that overrides `.monaco-editor, .monaco-editor .view-lines, .monaco-editor .cursors-layer` with `!important` cursors.
  - **Custom Image Upload:** When a user uploads a `.png`, `.jpg`, or `.svg` in Settings:
    - Reads file as dataURL via `FileReader`.
    - Spawns an offscreen HTML5 `HTMLCanvasElement` (32x32px).
    - Auto-scales image with proportional aspect ratio and transparent background padding.
    - Exports as a compact 32x32 PNG data URL and commits to `settings-store` with hotspot `auto`.
  - **Cleanup:** On unmount, removes style tags and restores system defaults.

### 1.3 Click Ripple Effect System

- **Source:** [`src/components/ui/ClickEffect.tsx`](file:///d:/DEV/mode-trace/src/components/ui/ClickEffect.tsx)
- **What it does:** Spawns an animated, expanding radial ripple ring wherever the user clicks or taps anywhere in the interface.
- **Configurable Attributes (Settings):**
  - Enable/Disable toggle.
  - Ripple Color (Hex color picker, default `#10B981` Easy Green).
  - Ripple Max Diameter (40px to 160px, default 70px).
- **How it reacts:**
  - **Event Trigger:** Listens via `window.addEventListener('pointerdown', ..., { capture: true })`.
  - **Canvas Touch Suppression:** If the user initiates a touch-drag or pan inside the React Flow visualizer canvas, ripple generation is suppressed to eliminate touch lag and visual distraction.
  - **Animation Execution:** Calculates click `clientX` and `clientY`. Dynamically generates an absolute positioned circle element with `radial-gradient(circle, ${hexToRgba(color, 0.45)} 0%, transparent 70%)`. Animates from `scale(0)` to `scale(1)` with opacity decaying from `1` to `0` over 450ms (`cubic-bezier(0.1, 0.8, 0.2, 1)`). Removes the DOM node on animation complete.

### 1.4 Global Toast Notification System

- **Source:** [`src/components/ui/Toast.tsx`](file:///d:/DEV/mode-trace/src/components/ui/Toast.tsx)
- **What it does:** Renders stacked, floating alert messages in the top-center of the viewport for user feedback, errors, and system events.
- **Message Types:** `info`, `success`, `warning`, `error`.
- **How it reacts:**
  - **Trigger Events:**
    - Manual code save (`Ctrl+S` / `Cmd+S`): Shows green success toast _"Code saved locally"_.
    - Rate Limit Hit: Shows yellow warning toast _"Execution rate limit reached. Please wait X seconds."_
    - C++ Run Attempt: Shows info toast _"C++ execution requires WASM runtime (coming in v2). Switch to TypeScript to execute."_
    - Testcase Input Validation Failure: Shows red error toast describing constraint violation.
  - **Visual Presentation:** Slides down from top with cubic spring bounce, displays icon corresponding to severity (Checkmark, AlertTriangle, Info, XCircle), and includes a manual close button.
  - **Auto-Dismiss:** Automatically fades out and unmounts after 3000ms. If the user hovers over the toast, the dismiss timer pauses.

### 1.5 Safe LocalStorage Layer

- **Source:** [`src/lib/storage/safe-storage.ts`](file:///d:/DEV/mode-trace/src/lib/storage/safe-storage.ts)
- **What it does:** Wraps browser `localStorage` in an exception-safe proxy with an in-memory fallback.
- **How it reacts:**
  - **Private Browsing / Quota Exceeded:** In incognito modes or when storage quotas are exceeded, standard `localStorage.setItem` throws exceptions. `safeLocalStorage` catches these silently, falls back to a memory `Map<string, string>`, and logs a debug notice.
  - **SSR Safety:** Returns fallback defaults when evaluated during Next.js server-side rendering without `window` present.
  - **Scoped Keys:** Standardizes application keys:
    - `algotrace:code:${problemId}:${language}` — user's code per problem and language.
    - `algotrace:solved:${problemId}` — problem solved state boolean.
    - `algotrace:settings` — user preferences (cursor, ripple, font size).
    - `workspace_crash_count` — crash recovery counter.

### 1.6 Workspace Error Boundary & Crash Protection

- **Source:** [`src/app/workspace/[id]/error.tsx`](file:///d:/DEV/mode-trace/src/app/workspace/[id]/error.tsx)
- **What it does:** Catches fatal client-side rendering crashes within the visualizer or editor without breaking the rest of the application.
- **How it reacts:**
  - **Automatic Self-Healing:** On crash, increments `localStorage.getItem('workspace_crash_count')`. If count $< 3$, performs an immediate silent reload to attempt auto-recovery.
  - **Loop Prevention:** If 3 consecutive crashes occur within 10 seconds, ceases reloading and renders a friendly recovery UI with two action buttons:
    - _Reset Problem & Cache:_ Wipes stored custom code for the current problem and reloads.
    - _Return to Library:_ Clears crash counters and redirects user safely to `/`.

---

## 2. Navigation & Global Menus

### 2.1 Main Header Navbar

- **Source:** [`src/components/navbar/MainNavbar.tsx`](file:///d:/DEV/mode-trace/src/components/navbar/MainNavbar.tsx)
- **What it does:** Primary top header across marketing and library pages (`/`, `/about`, `/contact`, `/settings`).
- **How it reacts:**
  - **Branding Link:** Displays the AlgoTrace logo with connected linked-list node icons. Clicking navigates to `/`.
  - **Active Route Highlighting:** Links to _Problems_, _About_, _Contact_, and _Settings_ apply accent colors and bottom indicator borders when matching the current path.
  - **Theme Toggle Pill:** Clicking the Moon/Sun icon toggles between dark and light themes with an icon rotation animation.
  - **GitHub Repository Link:** External link with GitHub octocat icon; opens in a secure new tab (`rel="noreferrer"`).
  - **Mobile Hamburger Drawer:** On screens $< 768\text{px}$, collapses links into a slide-over mobile drawer. Tapping outside the drawer or tapping any navigation link automatically closes it.

### 2.2 Workspace Header Navbar

- **Source:** [`src/components/navbar/WorkspaceNavbar.tsx`](file:///d:/DEV/mode-trace/src/components/navbar/WorkspaceNavbar.tsx)
- **What it does:** High-density, tool-centric navigation bar rendered exclusively on `/workspace/[id]` routes.
- **How it reacts:**
  - **Back Navigation Button:** Clicking the left arrow icon returns directly to the problem library `/`.
  - **Problem Selector Trigger:** Displays current problem title and difficulty badge. Clicking opens the problem switcher dropdown.
  - **Solved Indicator:** Renders a green pill badge (`Solved`) if the user has successfully passed all testcases for this problem.
  - **Reset Layout Button:** Tooltip button that resets split-pane divider positions and visualizer pan/zoom to default settings.
  - **Language Selector:** Dropdown offering `TypeScript` and `C++`. Switching languages updates the Monaco editor language and restores code from that language's storage slot.
  - **Run Button:**
    - Normal State: Green button with Play icon. Triggers complete testcase evaluation in worker.
    - Running State: Shows spinner with text _"Running..."_.
    - Rate Limited State: Disabled, shows countdown text _"Wait Xs"_.
  - **Debug Button:**
    - Normal State: Blue button with Bug icon. Executes code, launches floating player dock, and switches visualizer to full-view time-travel mode.
    - Active Debugging State: Amber button with text _"Stop Debug"_. Clicking stops playback, closes debugger dock, and restores split-pane view.

### 2.3 Problem Selector Dropdown

- **Source:** [`src/components/navbar/ProblemListDropdown.tsx`](file:///d:/DEV/mode-trace/src/components/navbar/ProblemListDropdown.tsx)
- **What it does:** Allows fast switching between problems without returning to the home page.
- **How it reacts:**
  - **Click Trigger:** Toggles a floating popup positioned directly beneath the problem title in the workspace header.
  - **Search Input:** Autofocused search field. Filters problem titles, categories, and tags in real time as the user types.
  - **Grouped Sections:** Categorizes problems by difficulty: _Easy_ (green header), _Medium_ (amber header), _Hard_ (red header).
  - **Item State:** The currently open problem is highlighted with an accent background and a checkmark. Solved problems display a small green checkmark icon.
  - **Keyboard Navigation:** Supports `ArrowUp` / `ArrowDown` to navigate results, `Enter` to open problem, and `Escape` to close dropdown. Clicking outside triggers click-away dismissal.

### 2.4 Global Footer

- **Source:** [`src/components/footer/Footer.tsx`](file:///d:/DEV/mode-trace/src/components/footer/Footer.tsx)
- **What it does:** Marketing footer rendered on library and documentation pages.
- **How it reacts:**
  - **Workspace Detection:** Uses `usePathname()`. If path starts with `/workspace/`, returns `null` to ensure maximum vertical screen space for the IDE and visualizer.
  - **Content:** Displays AlgoTrace mission, engineering stack tags (Next.js, Web Workers, Monaco, React Flow, Zustand), and quick links to documentation and contact.

---

## 3. Problem Catalog & Landing Page (`/`)

### 3.1 Hero Banner & Quick Launch

- **Source:** [`src/app/page.tsx`](file:///d:/DEV/mode-trace/src/app/page.tsx)
- **What it does:** High-impact introduction highlighting AlgoTrace's time-travel debugging value proposition.
- **How it reacts:**
  - **Metrics Counter:** Displays total number of curated Linked List problems and current solved count based on `localStorage`.
  - **Quick Start CTA:** High-contrast button _"Start Tracing (Reverse Linked List)"_ navigating directly to `/workspace/reverse-linked-list`.

### 3.2 Search & Multi-Criteria Filtering

- **Source:** [`src/app/page.tsx`](file:///d:/DEV/mode-trace/src/app/page.tsx)
- **What it does:** Instant client-side filtering for finding problems.
- **How it reacts:**
  - **Search Input:** Real-time query matching against problem title, slug, description, and keyword tags (e.g., "fast slow", "cycle", "reversal").
  - **Difficulty Filter Chips:** Buttons for `All`, `Easy`, `Medium`, and `Hard`. Selecting a difficulty filters the problem cards immediately.
  - **Status Filter:** Toggle for `All`, `Solved`, and `Unsolved`.
  - **Active Filter Reset:** If no problems match search criteria, displays an empty state illustration with a _"Clear all filters"_ button that resets inputs to defaults.

### 3.3 Problem Cards Grid

- **Source:** [`src/app/page.tsx`](file:///d:/DEV/mode-trace/src/app/page.tsx)
- **What it does:** Responsive grid (1 column on mobile, 2 on tablet, 3 on desktop) displaying interactive problem cards.
- **How it reacts:**
  - **Card Hover Effects:** Subtle scale up (`scale-[1.01]`), border illumination, and background glow.
  - **Tags & Badges:** Renders difficulty badge (Easy green, Medium yellow, Hard red), algorithm pattern tag (e.g., _Two Pointers_, _Fast & Slow_), and testcase count.
  - **Click Reaction:** Clicking any card opens `/workspace/[id]` with the starter code and default testcases preloaded.

### 3.4 Solved Status Persistence

- **Source:** [`src/lib/store/problem-store.ts`](file:///d:/DEV/mode-trace/src/lib/store/problem-store.ts)
- **What it does:** Tracks problem completion status across sessions.
- **How it reacts:**
  - When all testcases pass during a Run execution, marks `problem-store.setSolved(problemId, true)`.
  - Writes to `localStorage` under key `algotrace:solved:${problemId}`.
  - Updates problem cards on the home page with a green checkmark and updates the header counter.

---

## 4. Marketing & Informational Pages

### 4.1 About Page (`/about`)

- **Source:** [`src/app/about/page.tsx`](file:///d:/DEV/mode-trace/src/app/about/page.tsx)
- **What it does:** In-depth explanation of AlgoTrace's mental model and engineering architecture.
- **How it reacts:**
  - **Side-by-Side Comparison:** Interactive comparison between traditional "Blind Debugging" (null pointer guesswork, terminal log spam, browser freezing) and AlgoTrace "Visual Clarity" (real-time pointer tracking, line-by-line rewind, visual cycle paths).
  - **Engineering Pillars:** Explains the 4 core pillars: Live Graph Canvas, Isolated Web Worker, Time-Travel Snapshots, and Interview Pattern Mastery.
  - **Direct Sandbox Demo CTA:** Direct link to test the visualizer on _Middle of the Linked List_.

### 4.2 Contact & Feedback Page (`/contact`)

- **Source:** [`src/app/contact/page.tsx`](file:///d:/DEV/mode-trace/src/app/contact/page.tsx)
- **What it does:** Contact and user feedback form.
- **How it reacts:**
  - **Category Pills:** Selectors for `Feature Request`, `Bug Report`, `Problem Request`, `General Feedback`, and `Other`. Clicking toggles active pill styling.
  - **Live Character Counter:** Displays character count `X / 1000` under the message area. Textarea enforces `maxLength={1000}`.
  - **Form Validation & Submission:** Verifies name, email format, and message presence. Displays a spinner (`Loader2`) on submit button for 500ms, then transitions to an animated success card _"Message Sent!"_.
  - **Reset Action:** Success card features a _"Send another message"_ button that resets the form fields.
  - **Direct Links:** Sidebar links for GitHub Issues and direct email `support@algotrace.dev`.

### 4.3 Settings Page (`/settings`)

- **Source:** [`src/app/settings/page.tsx`](file:///d:/DEV/mode-trace/src/app/settings/page.tsx)
- **What it does:** Full configuration center for cursor styles, ripple effects, themes, and code editor defaults.
- **How it reacts:**
  - **Cursor Preset Cards:** Selectors for `Default`, `Crosshair`, `Code`, and `Custom Image`. Clicking updates the cursor across the app immediately.
  - **Live Cursor Testing Playground:** Interactive card with buttons and hover zones where the user can test how their selected cursor feels over interactive elements.
  - **Custom Image Upload:** File input accepting image files. Converts to 32x32 canvas data URL, stores in settings, and activates instantly.
  - **Click Ripple Customizer:**
    - Toggle switch to enable/disable ripples.
    - Hex color picker and quick preset swatches.
    - Range slider for ripple diameter (40px to 160px) with live numerical readout.
    - Interactive "Click Me" preview box to test ripple expansion in real time.
  - **Editor Preferences:** Font size selector (12px, 14px, 16px, 18px) and Minimap toggle.
  - **Reset to Defaults:** Single button restoring all preferences to factory configuration.

---

## 5. Workspace Shell & Panels (`/workspace/[id]`)

### 5.1 Split Pane Layout & Resizing

- **Source:** [`src/components/layout/WorkspaceLayout.tsx`](file:///d:/DEV/mode-trace/src/components/layout/WorkspaceLayout.tsx)
- **What it does:** Split-screen layout dividing Problem Description / Testcases (left) and Visualizer / Monaco Editor (right).
- **How it reacts:**
  - **Draggable Gutter:** Vertical divider with hover highlighting. Dragging with mouse or touch dynamically updates panel width percentages.
  - **Double-Click Reset:** Double-clicking the divider bar snaps layout back to default 50/50 proportion.
  - **Min/Max Constraints:** Left panel cannot be dragged below 25% or above 75% width.
  - **Debug Mode Maximization:** When Debug Mode starts, the layout automatically expands the visualizer to full width and collapses the editor into a compact floating code panel.

### 5.2 Problem Description Panel

- **Source:** [`src/components/workspace/ProblemDescriptionPanel.tsx`](file:///d:/DEV/mode-trace/src/components/workspace/ProblemDescriptionPanel.tsx)
- **What it does:** Left panel hosting problem requirements, examples, testcase editor, and execution results.
- **How it reacts:**
  - **Tabs Navigation:** Switch between `Description`, `Testcase`, and `Result` tabs.
  - **LeetCode External Deep-Link:** External link icon opening the exact problem on LeetCode in a new tab.
  - **Tags & Metadata:** Displays problem category, time complexity targets, and difficulty badges.

### 5.3 Markdown & Syntax Renderer

- **Source:** [`src/components/workspace/MarkdownRenderer.tsx`](file:///d:/DEV/mode-trace/src/components/workspace/MarkdownRenderer.tsx)
- **What it does:** Formats problem statements, mathematical expressions, and inline code blocks cleanly.
- **How it reacts:**
  - Formats variables, arrays, and complexity notations (`O(N)`) in styled monospace blocks.
  - Code snippet blocks feature a top-right _Copy to Clipboard_ button that changes to a checkmark for 2000ms upon successful copy.

### 5.4 Custom Testcase Manager

- **Source:** [`src/components/workspace/ProblemDescriptionPanel.tsx`](file:///d:/DEV/mode-trace/src/components/workspace/ProblemDescriptionPanel.tsx)
- **What it does:** Allows users to view, edit, add, or delete testcase inputs.
- **How it reacts:**
  - **Pill Switcher:** Displays pills `Case 1`, `Case 2`, etc. Clicking switches the active input view.
  - **Add Testcase (`+`):** Clicking creates a new custom testcase cloned from the current one. Automatically computes expected output for cycle detection based on `pos`.
  - **Delete Testcase (Trash Icon):** Visible on custom testcases. Prompts confirmation, then deletes testcase and switches active view to Case 1. Built-in testcases are protected from deletion.
  - **Array Input Editor:** Text input for list values (e.g., `[3, 2, 0, -4]`). Validates JSON array syntax in real time.
  - **Cycle Position Input (`pos`):** Number input specifying cycle target index (or `-1` for no cycle).
  - **Input Constraint Validation Banner:** As user types, validates input against problem constraints (`nodeCount`, `minVal`, `maxVal`). If violated, shows a clear warning banner explaining why the input is invalid.

### 5.5 Execution Test Results Panel

- **Source:** [`src/components/workspace/ExecutionResultCard.tsx`](file:///d:/DEV/mode-trace/src/components/workspace/ExecutionResultCard.tsx)
- **What it does:** Displays outcomes across all testcases after clicking _Run_.
- **How it reacts:**
  - **Status Header:** Displays big green `Accepted` banner if all cases pass, or red `Wrong Answer` / `Runtime Error`.
  - **Case Tab Pills:** Selectable tabs for each testcase showing green checkmark or red cross.
  - **Execution Metrics:** Displays total execution time in milliseconds and total execution steps taken.
  - **Input / Output Comparison:** Shows _Input_, _Expected Output_, and _Your Output_ with visual diff highlights showing where lists diverge.
  - **Error Traceback:** If an exception occurred, renders humanized error description with an _Inspect Line_ button that jumps Monaco editor cursor to the faulty line.

---

## 6. Monaco Code Editor & Tooling

### 6.1 Monaco Editor Integration

- **Source:** [`src/components/editor/CodeEditor.tsx`](file:///d:/DEV/mode-trace/src/components/editor/CodeEditor.tsx), [`src/lib/monaco/setup.ts`](file:///d:/DEV/mode-trace/src/lib/monaco/setup.ts)
- **What it does:** Professional in-browser code editor using Monaco (VS Code core) loaded dynamically.
- **How it reacts:**
  - **LeetCode Theme:** Uses custom dark theme matching LeetCode color tokens (`#1e1e1e` background, vibrant token colors).
  - **Dynamic Bundle Loading:** Loaded via `@monaco-editor/react` with SSR disabled, ensuring zero hydration mismatches.
  - **Read-Only Locking:** Automatically locks editor (`readOnly: true`) when Debug Mode is running to prevent editing code mid-execution. Restores editability when debug mode exits.

### 6.2 TypeScript / JavaScript IntelliSense & Autocomplete

- **Source:** [`src/lib/monaco/setup.ts`](file:///d:/DEV/mode-trace/src/lib/monaco/setup.ts)
- **What it does:** Full type safety, auto-completion, and method signature tips.
- **How it reacts:**
  - **ListNode Injected Definition:** Injects global declaration:
    ```typescript
    declare class ListNode {
      val: number;
      next: ListNode | null;
      constructor(val?: number, next?: ListNode | null);
    }
    ```
  - Typing `node.` instantly displays completions for `.val` and `.next`.
  - Full syntax error squiggles and compiler warnings powered by Monaco's built-in TypeScript language worker.

### 6.3 C++ IntelliSense, Grammar & Snippet Engine

- **Source:** [`src/lib/monaco/cpp-support.ts`](file:///d:/DEV/mode-trace/src/lib/monaco/cpp-support.ts)
- **What it does:** Provides syntax highlighting, auto-completion, and snippets for C++ code.
- **How it reacts:**
  - **Trigger Completion on Arrow (`->`):** Typing `->` after any pointer triggers an auto-complete popup suggesting `next` and `val`.
  - **Scope Operator Completion (`::`):** Suggests `nullptr`, standard library methods, and definitions.
  - **Built-In Snippets:** Includes tab completions for `while (fast && fast->next)`, `for`, `reverseList`, and `ListNode* dummy = new ListNode(0);`.
  - **Hover Tooltips:** Hovering over `ListNode`, `nullptr`, or keywords displays documentation tooltips explaining pointer mechanics and memory behavior.

### 6.4 Editor Action Toolbar

- **Source:** [`src/components/editor/EditorToolbar.tsx`](file:///d:/DEV/mode-trace/src/components/editor/EditorToolbar.tsx)
- **What it does:** Header bar directly above the code editor containing language switches, font size controls, and status indicators.
- **How it reacts:**
  - **Language Selector:** Switching updates editor grammar and switches active code buffer.
  - **Font Size Zoom:** Buttons for `A-` and `A+` that dynamically resize editor font between 12px and 20px.
  - **Save Indicator:**
    - Shows spinning indicator _"Saving..."_ during keystrokes.
    - Shows green text _"Auto-saved"_ once debounced save completes.
  - **Reset Code Button:** Tooltip button with circular undo icon; triggers the Reset Confirmation Modal.

### 6.5 Auto-Save & Manual Save Engine

- **Source:** [`src/components/editor/CodeEditor.tsx`](file:///d:/DEV/mode-trace/src/components/editor/CodeEditor.tsx)
- **What it does:** Persists code continuously without risking data loss.
- **How it reacts:**
  - **Debounced Auto-Save:** Keystrokes are debounced at 500ms. Once typing pauses, writes to `safeLocalStorage` under `algotrace:code:${problemId}:${language}`.
  - **Manual Save Interception (`Ctrl+S` / `Cmd+S`):** Intercepts standard browser save dialog, immediately commits code to storage, flashes the toolbar indicator, and spawns a brief green toast _"Code saved locally"_.

### 6.6 Code Reset Modal

- **Source:** [`src/components/editor/ResetConfirmModal.tsx`](file:///d:/DEV/mode-trace/src/components/editor/ResetConfirmModal.tsx)
- **What it does:** Confirmation dialog preventing accidental destruction of user code.
- **How it reacts:**
  - Clicking the Reset icon in the toolbar opens this modal over a blurred backdrop.
  - Warns that custom edits will be lost and restored to the default starter template.
  - Clicking _Cancel_ or pressing `Escape` dismisses without changes.
  - Clicking _Reset Code_ wipes stored code for this problem/language, repopulates starter code, and closes modal.

### 6.7 Gutter Breakpoints

- **Source:** [`src/components/editor/CodeEditor.tsx`](file:///d:/DEV/mode-trace/src/components/editor/CodeEditor.tsx), [`src/lib/store/execution-store.ts`](file:///d:/DEV/mode-trace/src/lib/store/execution-store.ts)
- **What it does:** Allows users to set visual debugging breakpoints on any line of code.
- **How it reacts:**
  - **Margin Click:** Clicking Monaco's glyph margin next to a line number toggles a red circular breakpoint indicator.
  - **Store Synchronization:** Adds/removes the line number from `executionStore.breakpoints[]`.
  - **Timeline Scrubber Integration:** Red breakpoint markers appear directly on the playback timeline scrubber track at every step corresponding to that line.
  - **Debugger Jumping:** In Debug Mode, clicking the _Next Breakpoint_ button in the player jumps playback forward directly to the next frame that hit a breakpoint line.

### 6.8 Floating Code Panel (Debug Mode)

- **Source:** [`src/components/visualizer/FloatingCodePanel.tsx`](file:///d:/DEV/mode-trace/src/components/visualizer/FloatingCodePanel.tsx)
- **What it does:** Movable floating window displaying the active source code and local variables when the visualizer is expanded.
- **How it reacts:**
  - **Draggable Window:** Clicking and dragging the header allows repositioning anywhere over the visualizer canvas.
  - **Active Line Highlighting:** As time-travel frames change, the exact line of code currently executing is highlighted in amber with an arrow indicator in the gutter.
  - **Tabs:** Toggle between `[Code]` view and `[Variables]` view showing current pointer addresses and values.
  - **Minimization Button:** Minimizes floating panel to a small floating badge in the corner.

---

## 7. Code Execution Sandbox & Web Worker

### 7.1 Dedicated Web Worker Execution Architecture

- **Source:** [`src/lib/worker/executor.worker.ts`](file:///d:/DEV/mode-trace/src/lib/worker/executor.worker.ts)
- **What it does:** Completely isolates user code execution off the main browser thread.
- **How it reacts:**
  - Code execution never blocks UI rendering, animations, or user interactions.
  - Infinite loops (`while (true)`) run inside the worker without freezing the browser tab or crashing dev tools.
  - Evaluates user code using dynamic constructor wrapping: `new Function(...)` inside the isolated worker context.

### 7.2 Main Thread Watchdog Timer (2000ms Hard Limit)

- **Source:** [`src/lib/worker/executor-client.ts`](file:///d:/DEV/mode-trace/src/lib/worker/executor-client.ts)
- **What it does:** Enforces a strict 2000ms maximum execution duration.
- **How it reacts:**
  - Main thread sets a 2000ms `setTimeout` immediately upon dispatching a worker task.
  - If the worker does not return within 2000ms, the main thread terminates the worker instance immediately via `worker.terminate()`.
  - Spawns a fresh worker instance to replace it, resets execution loading state, and generates a human-readable `TimeLimitExceeded` error.

### 7.3 Sliding-Window Rate Limiter Guard

- **Source:** [`src/lib/worker/executor-client.ts`](file:///d:/DEV/mode-trace/src/lib/worker/executor-client.ts)
- **What it does:** Prevents execution spam and system overload.
- **How it reacts:**
  - Enforces a maximum of 2 execution runs within any 5000ms sliding window.
  - If a 3rd run is attempted, rejects the request immediately before dispatching to the worker.
  - Dispatches `algotrace:rate-limit` window event, displays the warning toast, and starts the countdown timer on the navbar Run button.

### 7.4 C++ Pre-Execution Interception

- **Source:** [`src/lib/worker/executor-client.ts`](file:///d:/DEV/mode-trace/src/lib/worker/executor-client.ts)
- **What it does:** Intercepts C++ runs gracefully while client-side WASM compilation is under active development.
- **How it reacts:**
  - If the user selects C++ and clicks Run or Debug, execution is intercepted before invoking the worker.
  - Dispatches `algotrace:cpp-notice` event, displays a compilation status note in the test result tab, and toasts a friendly notice that full C++ WASM compilation is scheduled for v2.

### 7.5 Payload Sanitization & Circular Reference Stripping

- **Source:** [`src/lib/worker/executor.worker.ts`](file:///d:/DEV/mode-trace/src/lib/worker/executor.worker.ts)
- **What it does:** Serializes complex linked list structures safely for `postMessage`.
- **How it reacts:**
  - Linked lists with cycles cannot be serialized with standard `JSON.stringify` (throws `TypeError: Converting circular structure to JSON`).
  - The worker uses a visited-node `Set` to traverse and flatten objects into a decoupled list of node snapshots and pointer maps, guaranteeing failure-free IPC transmission.

### 7.6 Human-Friendly Error Translation Engine

- **Source:** [`src/lib/worker/error-translator.ts`](file:///d:/DEV/mode-trace/src/lib/worker/error-translator.ts)
- **What it does:** Translates cryptic JavaScript engine errors into educational explanations.
- **How it reacts:**
  - `Cannot read property 'next' of null` $\rightarrow$ _"Null Pointer Dereference: You tried to access .next on a node that was null. Check your loop termination condition (e.g., while (curr && curr.next))."_
  - `Step limit exceeded` $\rightarrow$ _"Step Limit Reached (1000 steps): Your code likely has an infinite loop that did not terminate."_
  - `Maximum call stack size exceeded` $\rightarrow$ _"Stack Overflow: Your recursive function exceeded the call stack limit. Check your base case."_

---

## 8. Babel AST Instrumentation & Tracking Engine

### 8.1 Dynamic Babel AST Transformation

- **Source:** [`src/lib/instrumentation/babel-transformer.ts`](file:///d:/DEV/mode-trace/src/lib/instrumentation/babel-transformer.ts)
- **What it does:** Uses `@babel/standalone` loaded in the worker to parse and instrument user code before evaluation.
- **How it reacts:**
  - Strips TypeScript type annotations and interfaces using the `@babel/preset-typescript` transform.
  - Injects tracking callbacks seamlessly without altering algorithmic behavior or variable scopes.

### 8.2 AST Hook Injection Rules

- **Source:** [`src/lib/instrumentation/babel-transformer.ts`](file:///d:/DEV/mode-trace/src/lib/instrumentation/babel-transformer.ts)
- **What it does:** Detects every point of interest in user code to generate time-travel frames.
- **How it reacts:**
  - **Variable Declarations:** Instruments `let curr = head;` into `let curr = __trace.setVar('curr', head, line);`.
  - **Assignments:** Instruments `curr = curr.next;` into `__trace.setVar('curr', (curr = curr.next), line);`.
  - **Loop Conditions:** Wraps loop conditions in sequence expressions `while ((__trace.line(line), condition))` to capture every iteration check.
  - **Return Statements:** Instruments `return slow;` into `return __trace.returnVal(slow, line);`.

### 8.3 Multi-Language Comment & Directive Stripper

- **Source:** [`src/lib/instrumentation/babel-transformer.ts`](file:///d:/DEV/mode-trace/src/lib/instrumentation/babel-transformer.ts)
- **What it does:** Strips non-JS directives like C++ `#include <iostream>` or `using namespace std;` if pasted into the JS execution pipe.

### 8.4 ListNode Proxy Tracking

- **Source:** [`src/lib/tracker/proxy-node.ts`](file:///d:/DEV/mode-trace/src/lib/tracker/proxy-node.ts)
- **What it does:** Wraps every `ListNode` instance in a JavaScript `Proxy`.
- **How it reacts:**
  - **Setter Interception (`set`):** When user code executes `node.next = prev;`, the proxy intercepts the mutation, records the change as a `pointer-change` event, notes the mutation timestamp, and returns `true`.
  - **Getter Interception (`get`):** Intercepts `.val` and `.next` reads to track traversal operations.

### 8.5 Array Proxy Tracking & Mutation Interception

- **Source:** [`src/lib/tracker/proxy-node.ts`](file:///d:/DEV/mode-trace/src/lib/tracker/proxy-node.ts)
- **What it does:** Monitors array reads and writes for problems operating on array inputs.
- **How it reacts:**
  - Intercepts indexing operations `nums[i]`.
  - For problems where modifying input arrays is prohibited, detects unauthorized array writes and flags a validation warning.

### 8.6 Deterministic Snapshot Generator

- **Source:** [`src/lib/tracker/execution-tracker.ts`](file:///d:/DEV/mode-trace/src/lib/tracker/execution-tracker.ts)
- **What it does:** Assembles complete, immutable state frames at each step.
- **How it reacts:**
  - Each frame captures:
    - `step`: Frame index.
    - `line`: Source code line number.
    - `nodes`: Map of all existing nodes (`Record<string, NodeData>`) with their `.val` and `.next` targets.
    - `pointers`: Active variable names (`head`, `slow`, `fast`, `curr`, `prev`) and which node ID they reference.
    - `eventType`: `'init' | 'step' | 'pointer-change' | 'mutation' | 'return' | 'error'`.
    - `description`: English text explanation of the action taking place (e.g., _"slow advanced to Node 2"_).

### 8.7 Micro-Step Noise Filtering

- **Source:** [`src/lib/tracker/execution-tracker.ts`](file:///d:/DEV/mode-trace/src/lib/tracker/execution-tracker.ts)
- **What it does:** Eliminates redundant intermediate frames that clutter playback without providing visual insight.
- **How it reacts:**
  - If consecutive AST events do not change any pointer locations, node values, or lines of code, the tracker collapses them into a single step to keep playback clean and responsive.

### 8.8 Implicit Scalar / Array Problem Support

- **Source:** [`src/lib/tracker/execution-tracker.ts`](file:///d:/DEV/mode-trace/src/lib/tracker/execution-tracker.ts)
- **What it does:** Allows problems without explicit `ListNode` instances (e.g., _Happy Number_ or _Linked List Cycle II_ array variants) to be visualized as dynamic nodes on the graph.
- **How it reacts:**
  - Generates virtual nodes dynamically as new scalar values are produced by the algorithm's iteration.

---

## 9. Interactive Graph Visualizer (React Flow)

### 9.1 Interactive Canvas & Controls

- **Source:** [`src/components/visualizer/LinkedListVisualizer.tsx`](file:///d:/DEV/mode-trace/src/components/visualizer/LinkedListVisualizer.tsx)
- **What it does:** High-performance graph canvas rendering nodes, edges, and pointers.
- **How it reacts:**
  - **Pan & Zoom:** Smooth mouse drag, touch drag, and trackpad pinch-to-zoom.
  - **Fit View Button:** Snaps the graph to fit perfectly within the viewport with 50px padding.
  - **Minimap Overlay:** Optional interactive overview in the bottom right corner showing full graph topography.
  - **Dot Grid Background:** Subtle grid background aligning with theme colors.

### 9.2 Custom Linked List Node Component

- **Source:** [`src/components/visualizer/LinkedListNode.tsx`](file:///d:/DEV/mode-trace/src/components/visualizer/LinkedListNode.tsx)
- **What it does:** Renders individual linked list nodes.
- **How it reacts:**
  - **Value Presentation:** Prominently displays integer value in a circular node bubble.
  - **Index Tag:** Subscript tag showing the 0-indexed position of the node in the initial list.
  - **Mutation Animation:** When a node's `.next` or `.val` changes, the node pulses with an amber glow for 400ms.
  - **Cycle Highlighting:** If a node is identified as the entry point or member of a cycle, its border highlights in vibrant red.

### 9.3 Pointer Badges & Stacking

- **Source:** [`src/components/visualizer/PointerBadge.tsx`](file:///d:/DEV/mode-trace/src/components/visualizer/PointerBadge.tsx)
- **What it does:** Renders color-coded pill labels for active pointer variables pointing to a node.
- **How it reacts:**
  - **Color Palette:**
    - `head`: Purple
    - `slow` / `curr`: Blue
    - `fast` / `next`: Amber
    - `prev`: Emerald Green
  - **Multiple Pointer Stacking:** When multiple pointers point to the exact same node (e.g., `slow` and `fast` meet at node 3), badges stack cleanly above the node with distinct vertical offsets, preventing text overlap.

### 9.4 Forward Edges & Smoothstep Routing

- **Source:** [`src/lib/graph/layout.ts`](file:///d:/DEV/mode-trace/src/lib/graph/layout.ts)
- **What it does:** Connects sequential nodes using directional smoothstep bezier edges.
- **How it reacts:**
  - Arrowheads indicate directional flow from parent node to `.next` child.
  - Edge stroke animates with flowing particles when active traversal occurs across that link.

### 9.5 2D Circular Cycle Layout Engine

- **Source:** [`src/lib/graph/frame-layout.ts`](file:///d:/DEV/mode-trace/src/lib/graph/frame-layout.ts)
- **What it does:** Automatically detects cycles and computes optimal geometric layouts.
- **How it reacts:**
  - **Linear Lead-In:** Nodes preceding the cycle entry are arranged in a horizontal row $(X_i = i \times 160\text{px}, Y = 0)$.
  - **Cycle Ring ($K \ge 3$ nodes):** Nodes in the cycle are arranged in an equidistant circle:
    $$\theta_i = \frac{2\pi \cdot i}{K}, \quad X_i = X_{\text{center}} + R \cos(\theta_i), \quad Y_i = Y_{\text{center}} + R \sin(\theta_i)$$
  - **Cycle Flip ($K = 2$ nodes):** Nodes are arranged in a compact vertical stack with curved forward and return edges.
  - **Self-Loop ($K = 1$ node):** Renders a looping teardrop edge returning directly to itself.

### 9.6 Custom Cycle Edge (Curved Arc with Flow Particles)

- **Source:** [`src/components/visualizer/CycleEdge.tsx`](file:///d:/DEV/mode-trace/src/components/visualizer/CycleEdge.tsx)
- **What it does:** Custom SVG edge path specifically for the closing edge of a cycle.
- **How it reacts:**
  - Arcs above or below the node layout using a cubic bezier curve to avoid crossing intervening nodes.
  - Rendered in bright accent color with animated dashing to emphasize the presence of a loop.

### 9.7 Null Terminal Node

- **Source:** [`src/lib/graph/layout.ts`](file:///d:/DEV/mode-trace/src/lib/graph/layout.ts)
- **What it does:** Renders a special terminal node for linked lists ending in `null`.
- **How it reacts:**
  - Styled as a distinct dashed rectangular box labeled `null`.
  - Connects to the tail node with a dashed gray edge.
  - If a cycle is formed and `tail.next` points to a valid node, the `null` node dynamically vanishes from the canvas.

### 9.8 Smart Viewport Auto-Tracking

- **Source:** [`src/components/player/useSmartViewport.ts`](file:///d:/DEV/mode-trace/src/components/player/useSmartViewport.ts)
- **What it does:** Automatically centers the camera on the active node during stepping without user intervention.
- **How it reacts:**
  - **Safe Margin Calculation:** Checks if the currently active node falls within an 80px safe padding inside the canvas bounds.
  - **Smooth Camera Pan:** If the active pointer moves outside the safe boundary, smoothly pans the React Flow camera to keep the pointer centered.
  - **User Override Lock:** If the user manually clicks and drags the canvas to inspect a specific area, auto-tracking automatically pauses for 5 seconds to avoid fighting user control.

### 9.9 Large Input Safeguard (20-Node Cutoff)

- **Source:** [`src/lib/graph/layout.ts`](file:///d:/DEV/mode-trace/src/lib/graph/layout.ts)
- **What it does:** Protects canvas performance on massive testcase inputs ($N > 20$).
- **How it reacts:**
  - Renders the first 20 nodes normally.
  - Replaces subsequent nodes with a styled ellipsis node (`... +X more nodes`).
  - Prevents canvas lag and SVG rendering slowdowns.

---

## 10. Time-Travel Debugger & Playback Engine

### 10.1 Floating Player Dock

- **Source:** [`src/components/player/TimeTravelPlayer.tsx`](file:///d:/DEV/mode-trace/src/components/player/TimeTravelPlayer.tsx)
- **What it does:** Glassmorphism control dock floating over the bottom of the visualizer during execution and debugging.
- **How it reacts:**
  - **Draggable Handle:** Can be repositioned or docked to the bottom center of the canvas.
  - **Step Counter:** Displays exact position: `Step X of Y` (e.g., `Step 14 of 42`).
  - **Frame Description:** Displays current action explanation: e.g., _"Line 8: curr advanced to Node 3"_.

### 10.2 60 FPS RequestAnimationFrame Playback Engine

- **Source:** [`src/components/player/usePlaybackEngine.ts`](file:///d:/DEV/mode-trace/src/components/player/usePlaybackEngine.ts)
- **What it does:** High-precision playback loop driving smooth animations across frames.
- **How it reacts:**
  - Uses `requestAnimationFrame` delta-time accumulation instead of drift-prone `setInterval`.
  - Computes frame step interval based on active playback speed (default: 500ms per step at 1x).
  - **Auto-Pause on End:** When playback reaches the final frame (`currentStep === totalFrames - 1`), pauses automatically and switches the Play icon back to Pause.
  - **Background Tab Throttling:** Detects `document.hidden` via visibility API; pauses playback automatically if the user switches browser tabs to save battery and memory.

### 10.3 Playback Speed Selector

- **Source:** [`src/components/player/TimeTravelPlayer.tsx`](file:///d:/DEV/mode-trace/src/components/player/TimeTravelPlayer.tsx)
- **What it does:** Controls playback speed rate.
- **Options:** `0.5x`, `1x`, `2x`, `4x`.
- **How it reacts:**
  - Clicking any speed pill updates playback timing immediately without resetting current position or interrupting active playback.

### 10.4 Stepping & Navigation Controls

- **Source:** [`src/components/player/TimeTravelPlayer.tsx`](file:///d:/DEV/mode-trace/src/components/player/TimeTravelPlayer.tsx)
- **What it does:** Granular manual stepping controls.
- **Buttons & Behaviors:**
  - **First Step (`|<`):** Jumps immediately to `step = 0`. Disabled if already at start.
  - **Step Back (`<`):** Decrements `currentStep` by 1. Disabled if at `step = 0`.
  - **Play / Pause (`▶` / `⏸`):** Toggles continuous playback.
  - **Step Forward (`>`):** Increments `currentStep` by 1. Disabled if at final step.
  - **Last Step (`>|`):** Jumps immediately to final step. Disabled if already at end.
  - **Prev Breakpoint (`*<-`):** Scans backward through previous frames; jumps to the nearest frame matching any breakpoint line.
  - **Next Breakpoint (`->*`):** Scans forward through upcoming frames; jumps to the next frame matching any breakpoint line.

### 10.5 Timeline Scrubber & Event Milestone Markers

- **Source:** [`src/components/player/TimelineScrubber.tsx`](file:///d:/DEV/mode-trace/src/components/player/TimelineScrubber.tsx)
- **What it does:** Interactive scrub bar allowing instant random-access seeking across execution history.
- **How it reacts:**
  - **Dragging & Clicking:** Clicking or dragging the scrubber thumb updates `currentStep` instantly and pauses playback.
  - **Color-Coded Event Milestones:** Small vertical tick marks indicate key algorithm events:
    - Amber tick: Node mutation (`.next` or `.val` reassignment).
    - Blue tick: Return statement.
    - Red tick: Error or exception.
  - **Hover Preview:** Hovering over any point on the scrubber displays a floating tooltip with the target line number and action description.

### 10.6 Local Variables Inspector Panel

- **Source:** [`src/components/player/LocalVariablesPanel.tsx`](file:///d:/DEV/mode-trace/src/components/player/LocalVariablesPanel.tsx)
- **What it does:** Live table showing all in-scope variables at the current execution step.
- **How it reacts:**
  - **Variable Names:** Displays variable identifiers (`head`, `slow`, `fast`, `dummy`, `count`).
  - **Values & Targets:** For scalar variables, shows numerical value. For `ListNode` pointers, shows `Node(val: X)` badge linking to that node.
  - **Change Highlight:** If a variable changed value during the current step, its row illuminates with a subtle blue transition highlight for 300ms.

### 10.7 Global Keyboard Shortcuts Manager

- **Source:** [`src/components/player/useKeyboardShortcuts.ts`](file:///d:/DEV/mode-trace/src/components/player/useKeyboardShortcuts.ts)
- **What it does:** Full keyboard control of the debugger without touching the mouse.
- **Key Mappings:**
  - `Space`: Toggle Play / Pause.
  - `ArrowLeft`: Step Backward 1 frame.
  - `ArrowRight`: Step Forward 1 frame.
  - `ArrowUp`: Jump to Previous Breakpoint.
  - `ArrowDown`: Jump to Next Breakpoint.
  - `r`: Reset playback to step 0.
  - `Escape`: Exit Debug Mode and restore standard split view.
- **Input Guard:** Shortcuts are automatically ignored when the user is focused on an `<input>`, `<textarea>`, or inside the Monaco editor to prevent conflicts while typing.

---

_Catalog verified against the complete AlgoTrace codebase._
