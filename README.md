<div align="center">
  <img src="public/brand/prism-icon.png" alt="CodePrism logo" width="72" height="72" />
  <h1>CodePrism</h1>
  <p>
    Time-travel visual debugger for DSA. Run real TypeScript and JavaScript in your browser and scrub pointers, cycles, and call stacks step by step.
  </p>
  <p>
    <a href="#visual-preview">Visual Preview</a> &bull;
    <a href="#what-works-today--roadmap">What Works Today</a> &bull;
    <a href="#how-it-works-under-the-hood">Architecture</a> &bull;
    <a href="#getting-started">Local Setup</a> &bull;
    <a href="#deployment-vercel">Deployment</a>
  </p>
</div>

---

## Visual Preview

![CodePrism React Flow canvas showing HEAD, SLOW, and FAST pointer badges, a cycle back-edge, and the Step 12 of 16 time-travel scrubber](public/features/scrubber.png)
*Interactive graph canvas with live pointer badges, cycle detection edges, and frame-by-frame time-travel scrubbing.*

| Split-Pane IDE Workspace | Inline Variable Evaluation |
| --- | --- |
| ![CodePrism split-pane workspace with Monaco TypeScript editor and Accepted Case 1 through Case 4 test results](public/features/workspace.png) | ![CodePrism floating debugger panel highlighting the active line with inline pointer evaluation](public/features/inline-eval.png) |
| Monaco Editor with custom test cases, run/debug controls, and instant case diffs. | Live variable annotations rendered directly on the executing line without `console.log`. |

---

## What Works Today & Roadmap

### Available Today

- **Fast & Slow Pointers (`8` full visualizers):** Interactive linked list and cycle-detection visualizers with curved back-edges and tracked `HEAD`, `SLOW`, `FAST`, `CURR`, and `PREV` badges.
- **Arrays & Kadane's (`21` runnable problems):** Ready-to-run algorithm problems with line breakpoints, call stack frames, and variable inspection across a 303-problem browsable catalog.
- **Browser-Native Workspace:** Monaco Editor with TypeScript and JavaScript support, custom test case editing, Soft Light and Dark themes, and local-first `localStorage` persistence for drafts and progress.

### In Progress

- **Sliding Window:** Visual window-bounds expansion and shrinking across arrays and strings.
- **Trees & Recursion:** Hierarchical binary tree canvases paired with live recursive call-stack frames.
- **Graphs (BFS / DFS):** Step-by-step adjacency traversal and visited-state visualization.
- **Structured Roadmaps:** Phase, topic, and subtopic tracks backed by traced solutions.

---

## How It Works Under the Hood

Unlike static algorithm animations, CodePrism instruments and runs your actual code inside the browser:

1. **Parse:** `@babel/standalone` strips TypeScript types and injects `__trace()` instrumentation hooks across loops and assignments.
2. **Wrap:** JavaScript `Proxy` wrappers intercept heap object reads and pointer reassignments deterministically.
3. **Isolate:** Execution runs off the main thread inside a sandboxed Web Worker protected by a `2000ms` timeout guard so infinite loops never freeze the tab.
4. **Snapshot & Render:** Up to `1,000` immutable execution frames are captured and scrubbed on a `@xyflow/react` canvas with inline code evaluations.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js `16.5.3` (App Router, Turbopack), React `19.3.0`, TypeScript `5` |
| Styling & Motion | Tailwind CSS `4`, Framer Motion `14` |
| Code Editor & AST | `@monaco-editor/react` `4.7`, `@babel/standalone` `8` |
| Graph Canvas & Panes | `@xyflow/react` `12`, `allotment` `1.20`, `@tanstack/react-virtual` |
| State Management | Zustand `5` |
| Storage & Forms | `localStorage`, Upstash Redis (REST API), Web3Forms, Mongoose `9` (optional catalog sync) |
| Runtime & Tooling | Bun `1.3.13`, ESLint `9` (`eslint-config-next` `16.5.3`) |

---

## Getting Started

### Prerequisites

- [Bun](https://bun.sh) `1.3+`
- Node.js `20.9+`

### Installation

```bash
git clone https://github.com/LuckyLongre123/code-prism.git
cd code-prism
bun install
cp .env.example .env.local
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> [!NOTE]
> Core code compilation, Web Worker execution, and visualization run **100% client-side** with zero backend services required. When Upstash Redis environment variables are omitted, the Study Portal voting (`/api/portal-interest`) and waitlist (`/api/portal-waitlist`) routes fall back gracefully to in-memory storage, and the problem catalog reads from the bundled local fallback.

### Environment Variables

| Variable | Required / Optional | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Optional | Canonical base URL for `metadataBase`, `sitemap.xml`, `robots.txt`, and OpenGraph tags (`VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` / `https://codeprism.dev` fallback). |
| `UPSTASH_REDIS_REST_URL` | Optional | Upstash Redis REST endpoint for persistent Study Portal feature votes and deduplicated waitlist emails. |
| `UPSTASH_REDIS_REST_TOKEN` | Optional | Upstash Redis REST bearer token paired with `UPSTASH_REDIS_REST_URL`. |
| `NEXT_PUBLIC_WEB3FORMS_KEY` | Optional | Public Web3Forms access key enabling `/contact` submissions and Study Portal waitlist notifications. |
| `MONGODB_URI` | Optional | MongoDB connection string for external problem storage; falls back automatically to `src/problems/catalog-fallback.json` when unset. |

### Available Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start the Next.js development server. |
| `bun run build` | Create an optimized production build with Turbopack and run TypeScript checking. |
| `bun run start` | Serve the production build locally. |
| `bun test` | Run unit, worker sandbox, API route, and UI tests via Bun. |
| `bunx eslint .` | Run ESLint `9` flat-config checks across the repository (replaces `next lint` removed in Next.js 16). |
| `bunx tsc --noEmit` | Run standalone TypeScript type checking. |
| `bun run format` | Format repository files with Prettier. |
| `bun run add-problem` | Scaffold a new problem definition with `scripts/add-problem.js`. |
| `bun run sync:descriptions` | Sync problem descriptions via `scripts/sync-descriptions.ts`. |

---

## Deployment (Vercel)

1. Push your repository to GitHub and import the project into [Vercel](https://vercel.com).
2. Configure Vercel to use **Bun** (`bun install` / `bun run build`, detected automatically via `packageManager` and `bun.lock`) with Node.js `20.9+`.
3. Add **Upstash Redis** (Free tier) via the Vercel Marketplace so `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are provisioned automatically.
4. Set `NEXT_PUBLIC_APP_URL` and `NEXT_PUBLIC_WEB3FORMS_KEY` (plus `MONGODB_URI` only if using external MongoDB storage) in Vercel **Project Settings -> Environment Variables**, then deploy.

> [!TIP]
> Because user algorithm code executes locally in a browser Web Worker, serverless backend load on Vercel stays minimal—Upstash Redis only stores lightweight vote counters and deduplicated waitlist emails.

---

## Project Structure

```text
.
├── public/
│   ├── brand/            # App icon assets (prism-icon.png)
│   ├── demo/             # Homepage video preview and poster assets
│   └── features/         # Feature showcase screenshots (scrubber, workspace, inline-eval)
├── scripts/              # Problem scaffolding and catalog sync utilities
└── src/
    ├── app/              # App Router pages (/problems, /workspace/[id], /about, /contact, /legal/*, /api/*)
    ├── components/       # UI components (editor, visualizer, player, navbar, home, legal, contact)
    ├── lib/              # Babel AST instrumentation, Proxy tracker, Web Worker runner, Zustand stores, Redis/DB helpers
    ├── problems/         # Curated problem configs, registry, and catalog-fallback.json
    └── types/            # Shared TypeScript interfaces for frames, problems, and inputs
```
