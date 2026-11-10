import type { Metadata, MetadataRoute } from "next";

export interface SeoProblemSummary {
  slug: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard" | string;
  category: string;
  topic?: string;
  subTopic?: string;
  description?: string;
  questionNumber?: number;
  leetcodeId?: number | null;
  isImplemented?: boolean;
  updatedAt?: Date | string;
}

const DEFAULT_SITE_URL = "https://codeprism.dev";

/**
 * Resolves the canonical public origin for metadataBase, OpenGraph, sitemap, and robots.
 * Priority: NEXT_PUBLIC_APP_URL -> VERCEL_PROJECT_PRODUCTION_URL -> VERCEL_URL -> https://codeprism.dev
 */
export function getSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
  ];

  for (const raw of candidates) {
    const trimmed = raw?.trim();
    if (!trimmed) continue;
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    try {
      const parsed = new URL(withProtocol);
      return `https://${parsed.host}`;
    } catch {
      // Ignore malformed candidate and try next fallback
    }
  }

  return DEFAULT_SITE_URL;
}

/**
 * Safely serializes JSON-LD for inline `<script type="application/ld+json">` injection
 * per Next.js XSS hardening guidance (escapes `<` to `\u003c`).
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/**
 * Converts HTML problem descriptions into normalized plain text suitable for meta tags and JSON-LD.
 */
export function stripHtmlToText(html: string): string {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Produces a concise SEO/OG summary within standard SERP character budgets without mid-word clipping.
 */
export function buildSeoExcerpt(
  rawDescription: string | undefined,
  fallbackText: string,
  maxLength = 158,
): string {
  const clean = stripHtmlToText(rawDescription || "");
  const source = clean.length > 0 ? clean : fallbackText;
  if (source.length <= maxLength) return source;

  const sliced = source.slice(0, maxLength - 3);
  const lastSpace = sliced.lastIndexOf(" ");
  const bounded = lastSpace > 60 ? sliced.slice(0, lastSpace) : sliced;
  return `${bounded.trimEnd()}...`;
}

/**
 * Converts a URL slug into a readable title when a problem record is unavailable.
 */
export function formatSlugToTitle(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const TITLE_TEMPLATE_SUFFIX = " | CodePrism";
const MAX_SEO_TITLE_LENGTH = 60;

/**
 * Truncates a title segment cleanly on a word boundary so rendered titles
 * stay within the 60-character SERP display budget.
 */
export function clampSeoTitleSegment(text: string, maxLength: number): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  const sliced = normalized.slice(0, Math.max(1, maxLength - 3));
  const lastSpace = sliced.lastIndexOf(" ");
  const bounded =
    lastSpace > Math.floor(maxLength * 0.5)
      ? sliced.slice(0, lastSpace)
      : sliced;
  return `${bounded.trimEnd()}...`;
}

/**
 * Builds Next.js `Metadata` for `/problems/[slug]` and `/workspace/[id]`.
 * Both routes canonicalize to `/problems/${slug}` to prevent duplicate indexing.
 */
export function buildProblemMetadata({
  slug,
  problem,
  siteUrl = getSiteUrl(),
}: {
  slug: string;
  problem: SeoProblemSummary | null;
  siteUrl?: string;
}): Metadata {
  const displayTitle = problem?.title || formatSlugToTitle(slug);
  const difficulty = problem?.difficulty || "DSA";
  const category = problem?.category || problem?.topic || "Algorithms";
  const subTopic =
    problem?.subTopic && problem.subTopic !== category
      ? problem.subTopic
      : undefined;

  const canonicalUrl = `${siteUrl}/problems/${slug}`;
  const ogImageUrl = `${siteUrl}/problems/${slug}/opengraph-image`;

  const fallbackSummary = `Interactive DSA visualizer and debugger for ${displayTitle} (${difficulty} — ${category}). Step through pointers and call stacks live.`;
  const description = buildSeoExcerpt(
    problem?.description,
    fallbackSummary,
    158,
  );

  const keywords = Array.from(
    new Set(
      [
        displayTitle,
        `${displayTitle} visualizer`,
        `${displayTitle} solution`,
        category,
        problem?.topic,
        subTopic,
        difficulty,
        "DSA",
        "DSA visualizer",
        "LeetCode visualizer",
        "algorithm tracker",
        "time-travel debugger",
        "CodePrism",
      ].filter((k): k is string => Boolean(k && k.trim())),
    ),
  );

  const maxTemplateTopicLen =
    MAX_SEO_TITLE_LENGTH - TITLE_TEMPLATE_SUFFIX.length;
  const pageTitle = clampSeoTitleSegment(displayTitle, maxTemplateTopicLen);

  const socialSuffix = ` (${difficulty})${TITLE_TEMPLATE_SUFFIX}`;
  const maxSocialTopicLen = MAX_SEO_TITLE_LENGTH - socialSuffix.length;
  const socialTitle = `${clampSeoTitleSegment(displayTitle, Math.max(12, maxSocialTopicLen))}${socialSuffix}`;

  return {
    title: pageTitle,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "article",
      title: socialTitle,
      description,
      url: canonicalUrl,
      siteName: "CodePrism",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${displayTitle} — Interactive DSA Visualizer on CodePrism`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [ogImageUrl],
    },
  };
}

/**
 * Builds global JSON-LD graph (`SoftwareApplication` + `WebSite`) for Google Rich Results and LLMs.
 */
export function buildSiteSoftwareJsonLd(siteUrl = getSiteUrl()) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "CodePrism",
        alternateName: "CodePrism - The Premium Visual DSA Platform",
        url: siteUrl,
        description:
          "CodePrism - The Premium Visual DSA Platform. Interactive Data Structures & Algorithms visualizer and time-travel debugger for coding interview preparation.",
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${siteUrl}/#application`,
        name: "CodePrism",
        applicationCategory: "EducationalApplication",
        applicationSubCategory: "DeveloperApplication",
        operatingSystem: "Web",
        url: siteUrl,
        description:
          "CodePrism - The Premium Visual DSA Platform. Web-based interactive algorithm visualizer and time-travel debugger covering pointer mutations, heap allocations, call stacks, and cycles inside a sandboxed Web Worker.",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        featureList: [
          "Interactive graph visualization for linked lists and implicit sequences",
          "Time-travel step-by-step execution replay with pointer and HashMap tracking",
          "Sandboxed Web Worker TypeScript and JavaScript instrumentation",
          "Interactive Monaco editor with focus mode and inline variable inspection",
        ],
        isAccessibleForFree: true,
      },
    ],
  };
}

/**
 * Builds per-problem JSON-LD structured data (`TechArticle` + `EducationalOccupationalProgram` context)
 * detailing problem name, difficulty, and topic taxonomy for search engines and LLMs.
 */
export function buildProblemJsonLd({
  slug,
  problem,
  siteUrl = getSiteUrl(),
}: {
  slug: string;
  problem: SeoProblemSummary | null;
  siteUrl?: string;
}) {
  const displayTitle = problem?.title || formatSlugToTitle(slug);
  const difficulty = problem?.difficulty || "Medium";
  const category = problem?.category || problem?.topic || "Algorithms";
  const canonicalUrl = `${siteUrl}/problems/${slug}`;
  const cleanDescription = buildSeoExcerpt(
    problem?.description,
    `Step-by-step visual trace, pointer analysis, and interactive debugging sandbox for ${displayTitle} (${difficulty} - ${category}).`,
    420,
  );

  const topics = Array.from(
    new Set(
      [
        category,
        problem?.topic,
        problem?.subTopic,
        "Data Structures and Algorithms",
      ].filter((t): t is string => Boolean(t && t.trim())),
    ),
  );

  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "@id": `${canonicalUrl}#article`,
    name: displayTitle,
    headline: `${displayTitle} — Interactive DSA Trace & Debugger`,
    description: cleanDescription,
    url: canonicalUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
    proficiencyLevel: difficulty,
    educationalLevel: difficulty,
    about: topics.map((topic) => ({
      "@type": "Thing",
      name: topic,
    })),
    keywords: [displayTitle, difficulty, ...topics, "CodePrism", "DSA"].join(
      ", ",
    ),
    image: `${siteUrl}/problems/${slug}/opengraph-image`,
    isPartOf: {
      "@type": "EducationalOccupationalProgram",
      name: "CodePrism Visual DSA & Coding Interview Curriculum",
      provider: {
        "@type": "Organization",
        name: "CodePrism",
        url: siteUrl,
      },
    },
    author: {
      "@type": "Organization",
      name: "CodePrism",
      url: siteUrl,
    },
    publisher: {
      "@type": "Organization",
      name: "CodePrism",
      url: siteUrl,
    },
    ...(problem?.updatedAt
      ? { dateModified: new Date(problem.updatedAt).toISOString() }
      : {}),
  };
}

/**
 * Generates sitemap entries strictly scoped to `/`, `/problems`, and implemented problem pages (`isImplemented === true`).
 */
export function buildSitemapEntries(
  problems: Pick<SeoProblemSummary, "slug" | "isImplemented" | "updatedAt">[],
  siteUrl = getSiteUrl(),
  now = new Date(),
): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/problems`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
  ];

  const seenSlugs = new Set<string>();
  const problemRoutes: MetadataRoute.Sitemap = [];

  for (const problem of problems) {
    if (problem.isImplemented !== true || !problem.slug) continue;
    const slug = problem.slug.trim();
    if (!slug || seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const parsedDate = problem.updatedAt ? new Date(problem.updatedAt) : now;
    const lastModified = Number.isNaN(parsedDate.getTime()) ? now : parsedDate;

    problemRoutes.push({
      url: `${siteUrl}/problems/${slug}`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  return [...staticRoutes, ...problemRoutes];
}

/**
 * Builds crawler & LLM bot rules (`*`, `GPTBot`, `Google-Extended`) paired with absolute sitemap URL.
 */
export function buildRobotsConfig(
  siteUrl = getSiteUrl(),
): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
      },
      {
        userAgent: "GPTBot",
        allow: "/",
      },
      {
        userAgent: "Google-Extended",
        allow: "/",
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
