# Plan: Quick Task 122 — Full-Stack SEO & AIO Implementation

1. **Shared SEO & JSON-LD Utilities (`src/lib/seo/metadata.ts` + `src/lib/db/repository.ts`)**:
   - Add `getSiteUrl`, `stripHtmlToText`, `buildSeoExcerpt`, `getCachedProblemBySlugForSeo` (React `cache()`), `buildProblemMetadata`, `buildSiteSoftwareJsonLd`, `buildProblemJsonLd`, `buildSitemapEntries`, `buildRobotsConfig`, and XSS-safe `serializeJsonLd`.
   - Expose optional `updatedAt` in `repository.ts` `fetchAllProblemsFromDb` / `fetchProblemBySlugFromDb` for accurate `lastModified` timestamps in sitemap/JSON-LD.
2. **Global Metadata, JSON-LD & Root OG Image**:
   - Update `src/app/layout.tsx` with full `metadata` (`metadataBase`, `title.template`, `title.default`, `description`, `keywords`, `authors`, `openGraph`, `twitter`, `robots`) and inline `<script type="application/ld+json">` (`SoftwareApplication` + `WebSite`).
   - Add `src/app/opengraph-image.tsx` (`1200x630` PNG via `ImageResponse`) and `src/app/problems/layout.tsx` (without touching `src/app/problems/page.tsx`).
3. **Dynamic Problem Metadata, JSON-LD & Dynamic OG Image**:
   - Update `src/app/problems/[slug]/page.tsx` and `src/app/workspace/[id]/page.tsx` to export `generateMetadata` and inject `TechArticle` JSON-LD (canonicalized to `/problems/${slug}`).
   - Add `src/app/problems/[slug]/opengraph-image.tsx` generating per-problem preview cards.
4. **Dynamic Sitemap & Robots**:
   - Create `src/app/sitemap.ts` (strictly `/`, `/problems`, and `/problems/${slug}` where `isImplemented === true`).
   - Create `src/app/robots.ts` allowing `*`, `GPTBot`, `Google-Extended` and emitting `${siteUrl}/sitemap.xml`.
5. **Tests & Verification**:
   - Add comprehensive unit tests in `src/lib/seo/__tests__/seo-aio.test.ts` testing base URL fallback, HTML stripping, `generateMetadata`, JSON-LD escaping, strict sitemap filtering (`isImplemented === true`, no `/about`), and robots config.
   - Run Bun test suite, Prettier, ESLint, and `tsc --noEmit`.
