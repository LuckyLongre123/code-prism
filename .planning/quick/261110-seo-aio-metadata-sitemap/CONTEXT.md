# Quick Task 122: Full-Stack SEO & AIO Implementation - Context

**Gathered:** 2026-11-10
**Status:** Ready for planning

<domain>
## Task Boundary

CRITICAL FULL-STACK SEO & AIO IMPLEMENTATION: Implement comprehensive Next.js metadata, OpenGraph, JSON-LD structured data, dynamic sitemap, and robots configuration for Google and LLM Search optimization across root layout, dynamic problem pages, sitemap, and robots.

</domain>

<decisions>
## Implementation Decisions

### Fallback Base URL Resolution
- Resolve canonical site URL in strict priority order: `process.env.NEXT_PUBLIC_APP_URL` -> `VERCEL_PROJECT_PRODUCTION_URL` -> `VERCEL_URL` -> `https://codeprism.dev`.
- Automatically normalize bare Vercel hostnames with `https://` and strip trailing slashes.

### `/problems/[slug]` vs `/workspace/[id]` Route SEO Sync
- Implement `generateMetadata` and Schema.org `TechArticle` JSON-LD on BOTH `/problems/[slug]/page.tsx` and `/workspace/[id]/page.tsx` via shared helpers.
- Canonicalize both routes strictly to `/problems/${slug}` (`alternates.canonical`) so search engines and LLMs consolidate authority without duplicate-content penalties.

### OpenGraph & Twitter Preview Images
- Generate dynamic 1200x630 PNG social cards using Next.js `ImageResponse` (`next/og`):
  - Root branded card at `src/app/opengraph-image.tsx`
  - Per-problem dynamic card (number, title, difficulty color badge, topic/category) at `src/app/problems/[slug]/opengraph-image.tsx`.

### Sitemap & Robots Configuration (STRICT SCOPE)
- Create dynamic `src/app/sitemap.ts` returning **strictly ONLY**:
  - `/`
  - `/problems`
  - `/problems/${slug}` for problems where `isImplemented === true` (excluding `/about`, `/contact`, `/settings`, `/workspace/*`, and incomplete problems where `isImplemented !== true`).
- Create dynamic `src/app/robots.ts` serving `/robots.txt` allowing User-Agents `*`, `GPTBot`, and `Google-Extended` on `/` and referencing `${siteUrl}/sitemap.xml`.

</decisions>

<specifics>
## Specific Ideas

- Deduplicate DB reads between `generateMetadata` and `ProblemWorkspace` using React `cache()`.
- Strip HTML tags cleanly from MongoDB HTML descriptions for SEO meta descriptions and LLM JSON-LD summaries, and escape `<` as `\u003c` in serialized JSON-LD payloads.
- Do not overwrite or modify owner's uncommitted files (`src/app/page.tsx`, `src/app/problems/page.tsx`, `src/components/dashboard/__tests__/catalog-redesign.test.tsx`, `TODO.md`).

</specifics>

<canonical_refs>
## Canonical References

- Next.js 16.4.3 Metadata Docs: `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md`
- Next.js 16.4.3 JSON-LD Guide: `node_modules/next/dist/docs/01-app/02-guides/json-ld.md`
- Next.js 16.4.3 Sitemap Docs: `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/sitemap.md`
- Next.js 16.4.3 Robots Docs: `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/robots.md`
- Next.js 16.4.3 OpenGraph Image Docs: `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/opengraph-image.md`

</canonical_refs>
