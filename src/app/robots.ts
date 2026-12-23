import type { MetadataRoute } from "next";
import { buildRobotsConfig, getSiteUrl } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return buildRobotsConfig(getSiteUrl());
}

