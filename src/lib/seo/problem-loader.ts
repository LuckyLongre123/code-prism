import { cache } from "react";
import { fetchProblemBySlugFromDb } from "@/lib/db/repository";

/**
 * Per-request memoized problem loader shared between `generateMetadata`
 * and Server Component page rendering to avoid duplicate MongoDB lookups.
 */
export const getCachedProblemBySlugForSeo = cache(async (slug: string) => {
  return fetchProblemBySlugFromDb(slug);
});

