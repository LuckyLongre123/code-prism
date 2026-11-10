# CodePrism — The Premium Visual DSA Platform

CodePrism is an interactive Data Structures & Algorithms visualizer and time-travel debugger built with Next.js App Router, React Flow, Monaco Editor, Web Workers, and Babel AST instrumentation.

## Core Features

- **Time-Travel Debugger**: Step forward and backward through execution frames (`MAX_FRAMES = 1000`), inspect variable states, call stacks, and HashMaps at any line.
- **Interactive Graph Visualizer**: Real-time linked list and implicit sequence topology rendering with cycle detection and pointer tracking (`slow`, `fast`, `head`, `curr`, `prev`).
- **Isolated Web Worker Sandbox**: User TypeScript/JavaScript executes safely off the main thread inside a Web Worker with hard execution step and timeout guards (`2000ms`).
- **Workspace Productivity**: Focus mode (suppressing autocomplete distractions), built-in Stopwatch/Timer popover, format confirmation feedback, and responsive layouts.
- **SEO & AIO Ready**: Dynamic `generateMetadata`, schema.org `SoftwareApplication` & `TechArticle` JSON-LD, `ImageResponse` OpenGraph previews, dynamic `sitemap.xml`, and AI-bot-friendly `robots.txt`.

## Getting Started

1. Copy `.env.example` to `.env.local` and configure your environment variables:

```bash
cp .env.example .env.local
```

2. Install dependencies and start the development server:

```bash
bun install
bun dev
```

Open [http://localhost:3000](http://localhost:3000) to launch CodePrism.

## Environment Variables

- `NEXT_PUBLIC_APP_URL` — Public site base URL (used for `metadataBase`, `sitemap.xml`, `robots.txt`, and OpenGraph tags; defaults to `https://codeprism.dev`).
- `MONGODB_URI` — MongoDB connection string for problem persistence (falls back gracefully to the bundled problem catalog when unavailable).

## Scripts

- `bun dev` — Start the Next.js development server
- `bun build` — Build for production
- `bun test` — Run the unit and worker test suites
- `bun run lint` — Run ESLint
- `bun run sync:descriptions` — Sync problem descriptions from LeetCode
