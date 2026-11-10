---
status: complete
---

# Quick Task Summary: Global Brand Refactor (AlgoTrace -> CodePrism)

## Implemented
1. **Global Repository-Wide Rename**:
   - Replaced all `AlgoTrace` / `AlgoTracer` -> `CodePrism`, `algoTrace` -> `codePrism`, and lowercase `algotrace` -> `codeprism` occurrences across `src/`, `scripts/`, tests, storage keys (`codeprism_code_*`, `codeprism-*-store`), window events (`codeprism:*`), CSS IDs, and docs (`GEMINI.md`, `PRD.md`, `CONTEXT.md`, `.planning/PROJECT.md`, etc.).
2. **UI & Navigation Logos**:
   - Updated split-span logo text (`Code<span className="text-accent">Prism</span>`) with `font-extrabold tracking-tight` across [MainNavbar.tsx](file:///d:/DEV/mode-trace/src/components/navbar/MainNavbar.tsx), [WorkspaceNavbar.tsx](file:///d:/DEV/mode-trace/src/components/navbar/WorkspaceNavbar.tsx), and [Footer.tsx](file:///d:/DEV/mode-trace/src/components/footer/Footer.tsx), plus `Welcome to CodePrism` in [page.tsx](file:///d:/DEV/mode-trace/src/app/page.tsx).
   - Removed the `"AT"` monogram boxes from [opengraph-image.tsx](file:///d:/DEV/mode-trace/src/app/opengraph-image.tsx) and [problems/[slug]/opengraph-image.tsx](file:///d:/DEV/mode-trace/src/app/problems/[slug]/opengraph-image.tsx) in favor of crisp `CodePrism` wordmarks (flagged `"AT"`/`"A"` custom mark removal for future redesign).
3. **SEO & Metadata Refactor**:
   - Updated [layout.tsx](file:///d:/DEV/mode-trace/src/app/layout.tsx) with `title.template: "%s | CodePrism"`, `title.default: "CodePrism - The Premium Visual DSA Platform"`, matching description, and OpenGraph/Twitter tags.
   - Updated [metadata.ts](file:///d:/DEV/mode-trace/src/lib/seo/metadata.ts) (`WebSite` and `SoftwareApplication` JSON-LD `name: "CodePrism"`, canonical `https://codeprism.dev` fallback, `TechArticle` schema) and [problems/layout.tsx](file:///d:/DEV/mode-trace/src/app/problems/layout.tsx).
4. **Configuration & Documentation**:
   - Updated [package.json](file:///d:/DEV/mode-trace/package.json) `"name"` to `"codeprism"`.
   - Rewrote [README.md](file:///d:/DEV/mode-trace/README.md) for CodePrism and added [.env.example](file:///d:/DEV/mode-trace/.env.example) documenting `NEXT_PUBLIC_APP_URL=https://codeprism.dev` and `MONGODB_URI`.

## Verification
- Verified zero remaining `algotrace` / `algo-tracer` matches across `src/`, `scripts/`, and root files (`bun.lock` package resolution line untouched cleanly).
- Ran `bun test`, ESLint, and `tsc --noEmit` cleanly across all updated code, worker instrumentation, storage, UI components, and SEO modules.
