import type { MetadataRoute } from "next";
import { fetchAllProblemsFromDb } from "@/lib/db/repository";
import { buildSitemapEntries, getSiteUrl } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const problems = await fetchAllProblemsFromDb();
  return buildSitemapEntries(problems, getSiteUrl());
}

