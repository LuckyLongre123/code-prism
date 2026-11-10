import { afterEach, describe, expect, it } from "bun:test";
import fs from "fs";
import path from "path";
import robots from "@/app/robots";
import {
  buildProblemJsonLd,
  buildProblemMetadata,
  buildRobotsConfig,
  buildSeoExcerpt,
  buildSiteSoftwareJsonLd,
  buildSitemapEntries,
  getSiteUrl,
  serializeJsonLd,
  stripHtmlToText,
} from "../metadata";

describe("Full-Stack SEO & AIO Metadata, JSON-LD, Sitemap & Robots", () => {
  const origAppUrl = process.env.NEXT_PUBLIC_APP_URL;
  const origProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const origVercelUrl = process.env.VERCEL_URL;

  afterEach(() => {
    process.env.NEXT_PUBLIC_APP_URL = origAppUrl;
    process.env.VERCEL_PROJECT_PRODUCTION_URL = origProdUrl;
    process.env.VERCEL_URL = origVercelUrl;
  });

  it("resolves site URL in strict priority order: NEXT_PUBLIC_APP_URL -> VERCEL_PROJECT_PRODUCTION_URL -> VERCEL_URL -> https://codeprism.dev", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://custom.codeprism.io///";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "prod.vercel.app";
    process.env.VERCEL_URL = "preview.vercel.app";
    expect(getSiteUrl()).toBe("https://custom.codeprism.io");

    delete process.env.NEXT_PUBLIC_APP_URL;
    expect(getSiteUrl()).toBe("https://prod.vercel.app");

    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    expect(getSiteUrl()).toBe("https://preview.vercel.app");

    delete process.env.VERCEL_URL;
    expect(getSiteUrl()).toBe("https://codeprism.dev");

    // Enforces strict https:// protocol even if env var uses http://
    process.env.NEXT_PUBLIC_APP_URL = "http://codeprism.dev";
    expect(getSiteUrl()).toBe("https://codeprism.dev");
  });

  it("strips HTML tags cleanly and escapes '<' in JSON-LD to prevent XSS injection", () => {
    const html =
      "<p>Given <code>head</code>, determine if <strong>head-&gt;next</strong> has a cycle &amp; return boolean.</p>";
    expect(stripHtmlToText(html)).toBe(
      "Given head , determine if head->next has a cycle & return boolean.",
    );

    const excerpt = buildSeoExcerpt(html, "Fallback", 60);
    expect(excerpt.length).toBeLessThanOrEqual(60);
    expect(excerpt.endsWith("...")).toBe(true);

    const serialized = serializeJsonLd({
      headline: "<script>alert(1)</script>",
    });
    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003cscript>");
  });

  it("builds SoftwareApplication + WebSite global JSON-LD schema", () => {
    const jsonLd = buildSiteSoftwareJsonLd("https://codeprism.dev");
    const graph = jsonLd["@graph"] as Array<Record<string, any>>;

    expect(jsonLd["@context"]).toBe("https://schema.org");
    expect(graph).toHaveLength(2);
    expect(graph[0]["@type"]).toBe("WebSite");
    expect(graph[0].name).toBe("CodePrism");
    expect(graph[0].alternateName).toBe(
      "CodePrism - The Premium Visual DSA Platform",
    );
    expect(graph[0].url).toBe("https://codeprism.dev");
    expect(graph[1]["@type"]).toBe("SoftwareApplication");
    expect(graph[1].name).toBe("CodePrism");
    expect(graph[1].applicationCategory).toBe("EducationalApplication");
    expect(graph[1].isAccessibleForFree).toBe(true);
  });

  it("generates dynamic problem Metadata, OpenGraph, Twitter card & canonical /problems/[slug] link", () => {
    const metadata = buildProblemMetadata({
      slug: "linked-list-cycle",
      problem: {
        slug: "linked-list-cycle",
        title: "Linked List Cycle",
        difficulty: "Easy",
        category: "Fast & Slow Pointers",
        topic: "Linked List",
        subTopic: "Cycle Detection",
        description:
          "<p>Given <code>head</code>, the head of a linked list, determine if the linked list has a cycle in it.</p>",
      },
      siteUrl: "https://codeprism.dev",
    });

    expect(metadata.title).toBe("Linked List Cycle");
    expect(metadata.description).toContain(
      "determine if the linked list has a cycle",
    );
    expect(metadata.description).not.toContain("<code>");
    expect(metadata.alternates?.canonical).toBe(
      "https://codeprism.dev/problems/linked-list-cycle",
    );
    expect(metadata.keywords).toContain("Linked List Cycle");
    expect(metadata.keywords).toContain("Fast & Slow Pointers");
    expect(metadata.keywords).toContain("Easy");
    expect((metadata.openGraph as any)?.type).toBe("article");
    expect((metadata.openGraph as any)?.images?.[0]?.url).toBe(
      "https://codeprism.dev/problems/linked-list-cycle/opengraph-image",
    );
    expect((metadata.twitter as any)?.card).toBe("summary_large_image");
  });

  it("falls back cleanly in buildProblemMetadata when problem is null", () => {
    const metadata = buildProblemMetadata({
      slug: "reverse-linked-list",
      problem: null,
      siteUrl: "https://codeprism.dev",
    });

    expect(metadata.title).toBe("Reverse Linked List");
    expect(metadata.description).toContain("Reverse Linked List");
    expect(metadata.alternates?.canonical).toBe(
      "https://codeprism.dev/problems/reverse-linked-list",
    );

    // Enforces <= 60 char full rendered SERP title budget and <= 160 char description budget
    const longMetadata = buildProblemMetadata({
      slug: "maximum-number-of-vowels-in-a-substring-of-given-length",
      problem: {
        slug: "maximum-number-of-vowels-in-a-substring-of-given-length",
        title: "Maximum Number of Vowels in a Substring of Given Length",
        difficulty: "Medium",
        category: "Sliding Window",
        description: "<p>" + "x ".repeat(150) + "</p>",
      },
      siteUrl: "https://codeprism.dev",
    });
    expect(`${longMetadata.title} | CodePrism`.length).toBeLessThanOrEqual(60);
    expect(
      (longMetadata.openGraph?.title as string).length,
    ).toBeLessThanOrEqual(60);
    expect((longMetadata.description || "").length).toBeLessThanOrEqual(160);
  });

  it("builds LLM & Search-optimized TechArticle JSON-LD with difficulty and topics", () => {
    const jsonLd = buildProblemJsonLd({
      slug: "detect-cycle-ii",
      problem: {
        slug: "detect-cycle-ii",
        title: "Linked List Cycle II",
        difficulty: "Medium",
        category: "Fast & Slow Pointers",
        subTopic: "Floyd Tortoise & Hare",
        description: "<p>Return the node where the cycle begins.</p>",
        updatedAt: "2026-11-10T10:00:00.000Z",
      },
      siteUrl: "https://codeprism.dev",
    });

    expect(jsonLd["@type"]).toBe("TechArticle");
    expect(jsonLd.name).toBe("Linked List Cycle II");
    expect(jsonLd.proficiencyLevel).toBe("Medium");
    expect(jsonLd.educationalLevel).toBe("Medium");
    expect(jsonLd.about).toEqual(
      expect.arrayContaining([
        { "@type": "Thing", name: "Fast & Slow Pointers" },
        { "@type": "Thing", name: "Floyd Tortoise & Hare" },
      ]),
    );
    expect((jsonLd.isPartOf as any)["@type"]).toBe(
      "EducationalOccupationalProgram",
    );
    expect(jsonLd.dateModified).toBe("2026-11-10T10:00:00.000Z");
  });

  it("strictly generates sitemap entries ONLY for /, /problems, and problems with isImplemented === true", () => {
    const sampleProblems = [
      {
        slug: "linked-list-cycle",
        isImplemented: true,
        updatedAt: "2026-11-10T00:00:00.000Z",
      },
      { slug: "incomplete-stub", isImplemented: false },
      { slug: "missing-flag-stub" },
      { slug: "linked-list-cycle", isImplemented: true }, // duplicate guard
      { slug: "middle-of-the-linked-list", isImplemented: true },
    ];

    const entries = buildSitemapEntries(
      sampleProblems,
      "https://codeprism.dev",
    );
    const urls = entries.map((e) => e.url);

    expect(urls).toEqual([
      "https://codeprism.dev/",
      "https://codeprism.dev/problems",
      "https://codeprism.dev/problems/linked-list-cycle",
      "https://codeprism.dev/problems/middle-of-the-linked-list",
    ]);

    // Explicitly verify forbidden/generic/incomplete URLs are excluded
    expect(urls.some((u) => u.includes("/about"))).toBe(false);
    expect(urls.some((u) => u.includes("/contact"))).toBe(false);
    expect(urls.some((u) => u.includes("/settings"))).toBe(false);
    expect(urls.some((u) => u.includes("/workspace/"))).toBe(false);
    expect(urls.some((u) => u.includes("incomplete-stub"))).toBe(false);
    expect(urls.some((u) => u.includes("missing-flag-stub"))).toBe(false);

    // Verify catalog-fallback.json integration filters strictly to implemented items
    const fallbackPath = path.join(
      process.cwd(),
      "src",
      "problems",
      "catalog-fallback.json",
    );
    const catalog = JSON.parse(fs.readFileSync(fallbackPath, "utf8")) as Array<{
      slug: string;
      isImplemented?: boolean;
    }>;
    const expectedImplementedCount = catalog.filter(
      (p) => p.isImplemented === true,
    ).length;
    const catalogEntries = buildSitemapEntries(
      catalog,
      "https://codeprism.dev",
    );
    expect(catalogEntries.length).toBe(2 + expectedImplementedCount);
  });

  it("generates robots config allowing '*', GPTBot, and Google-Extended with absolute /sitemap.xml URL", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://codeprism.dev";
    const config = robots();
    const directConfig = buildRobotsConfig("https://codeprism.dev");

    expect(config).toEqual(directConfig);
    expect(config.sitemap).toBe("https://codeprism.dev/sitemap.xml");
    expect(config.rules).toEqual([
      { userAgent: "*", allow: "/" },
      { userAgent: "GPTBot", allow: "/" },
      { userAgent: "Google-Extended", allow: "/" },
    ]);
  });
});
