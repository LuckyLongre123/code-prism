/**
 * Sync script to fetch official LeetCode problem HTML descriptions via GraphQL
 * and immediately update them in MongoDB one-by-one with strict rate-limiting delays.
 */

import "@/lib/db/polyfill-v8.js";
import path from "path";
import fs from "fs";
import { connectToDatabase } from "@/lib/db/connect";
import { ProblemModel as Problem } from "@/lib/db/models/Problem";

const LEETCODE_GRAPHQL_URL = "https://leetcode.com/graphql";

const QUESTION_DATA_QUERY = `
query questionData($titleSlug: String!) {
  question(titleSlug: $titleSlug) {
    content
  }
}
`;

const DELAY_MS = 2000; // Strict 2000ms delay between iterations to avoid rate limits and IP bans

interface GraphQLResponse {
  data?: {
    question?: {
      content?: string;
    };
  };
  errors?: Array<{ message: string }>;
}

/**
 * Fetch HTML problem content for a given titleSlug from LeetCode GraphQL API.
 */
async function fetchLeetCodeDescription(slug: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(LEETCODE_GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Referer: `https://leetcode.com/problems/${slug}/`,
        Origin: "https://leetcode.com",
      },
      body: JSON.stringify({
        query: QUESTION_DATA_QUERY,
        variables: { titleSlug: slug },
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.warn(
        `⚠️ [HTTP ${response.status}] Failed to fetch "${slug}": ${response.statusText}`,
      );
      return null;
    }

    const json = (await response.json()) as GraphQLResponse;
    if (json.errors && json.errors.length > 0) {
      console.warn(`⚠️ [GraphQL Error] "${slug}":`, json.errors[0]?.message);
      return null;
    }

    const content = json.data?.question?.content;
    return content || null;
  } catch (err: any) {
    console.error(
      `❌ [Fetch Error] Exception fetching "${slug}":`,
      err?.message || err,
    );
    return null;
  }
}

async function syncDescriptions() {
  console.log("🌐 Connecting to MongoDB...");
  const conn = await connectToDatabase();
  if (!conn) {
    console.error(
      "❌ Could not connect to MongoDB. Ensure MONGODB_URI is set.",
    );
    process.exit(1);
  }
  console.log("⚡ Connected to MongoDB!\n");

  // Parse optional CLI arguments: --limit <n>, --start <n>, --slug <slug>, --slugs <s1,s2>, --ready, --skip-existing
  const args = process.argv.slice(2);
  let limit = Infinity;
  let startIndex = 0;
  let targetSlug: string | null = null;
  let targetSlugs: string[] | null = null;
  let skipExisting = false;

  const READY_SLUGS = [
    "reverse-linked-list",
    "middle-of-the-linked-list",
    "palindrome-linked-list",
    "linked-list-cycle",
    "linked-list-cycle-ii",
    "reorder-list",
    "happy-number",
    "find-the-duplicate-number",
  ];

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--limit" && args[i + 1]) {
      limit = parseInt(args[i + 1], 10);
      i++;
    } else if (args[i] === "--start" && args[i + 1]) {
      startIndex = parseInt(args[i + 1], 10);
      i++;
    } else if (args[i] === "--slug" && args[i + 1]) {
      targetSlug = args[i + 1];
      i++;
    } else if (args[i] === "--slugs" && args[i + 1]) {
      targetSlugs = args[i + 1].split(",").map((s) => s.trim());
      i++;
    } else if (args[i] === "--ready") {
      targetSlugs = READY_SLUGS;
    } else if (args[i] === "--skip-existing") {
      skipExisting = true;
    }
  }

  // Fetch problems from database (fetching slug and _id as requested)
  let query: any = {};
  if (targetSlug) {
    query = { slug: targetSlug };
  } else if (targetSlugs && targetSlugs.length > 0) {
    query = { slug: { $in: targetSlugs } };
  }
  const projection = skipExisting
    ? { slug: 1, _id: 1, description: 1 }
    : { slug: 1, _id: 1 };
  const allProblems = await Problem.find(query, projection)
    .sort({ order: 1, questionNumber: 1 })
    .lean()
    .exec();

  const problemsToProcess = allProblems.slice(startIndex, startIndex + limit);
  const total = problemsToProcess.length;

  console.log(`📋 Found ${allProblems.length} total problems in database.`);
  console.log(
    `🚀 Starting sync for ${total} problems (start index: ${startIndex}, delay: ${DELAY_MS}ms)...`,
  );
  if (skipExisting) {
    console.log(
      `ℹ️  Skipping problems that already have HTML descriptions (>50 chars).`,
    );
  }
  console.log("------------------------------------------------------------\n");

  // Load fallback cache for dual-syncing
  const fallbackPath = path.join(
    process.cwd(),
    "src",
    "problems",
    "catalog-fallback.json",
  );
  let fallbackData: any[] = [];
  if (fs.existsSync(fallbackPath)) {
    try {
      fallbackData = JSON.parse(fs.readFileSync(fallbackPath, "utf8"));
    } catch {
      // Fallback data loading is best-effort
    }
  }

  let updatedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  let currentIndex = 0;

  // Flush fallback changes periodically or upon exit
  const saveFallbackCache = () => {
    if (updatedCount > 0 && fallbackData.length > 0) {
      try {
        fs.writeFileSync(
          fallbackPath,
          JSON.stringify(fallbackData, null, 2),
          "utf8",
        );
      } catch (err) {
        console.warn("⚠️ Could not save catalog-fallback.json:", err);
      }
    }
  };

  process.on("SIGINT", () => {
    console.log(
      "\n\n🛑 Received SIGINT! Saving cached progress before exit...",
    );
    saveFallbackCache();
    console.log(`Saved ${updatedCount} descriptions. Exiting.`);
    process.exit(0);
  });

  // Iterate through problems sequentially using for...of loop (NO Promise.all)
  for (const problem of problemsToProcess) {
    currentIndex++;
    const slug = problem.slug;
    const prefix = `[${currentIndex}/${total}] (${slug})`;

    if (
      skipExisting &&
      (problem as any).description &&
      (problem as any).description.length > 50 &&
      (problem as any).description.includes("<")
    ) {
      console.log(
        `⏭️  ${prefix} Already has HTML description (${(problem as any).description.length} chars). Skipping.`,
      );
      skippedCount++;
      continue;
    }

    // 1. Fetch description from LeetCode GraphQL using its slug
    const content = await fetchLeetCodeDescription(slug);

    // 2. If data.question.content exists, IMMEDIATELY update DB
    if (content) {
      await Problem.updateOne({ slug }, { description: content });

      // Also update local fallback cache item if available
      const fallbackItem = fallbackData.find((item: any) => item.slug === slug);
      if (fallbackItem) {
        fallbackItem.description = content;
      }

      // 3. console.log success message for that specific slug
      console.log(
        `✅ ${prefix} Successfully updated description (${content.length} chars)`,
      );
      updatedCount++;

      // Periodically persist fallback every 10 updates
      if (updatedCount % 10 === 0) {
        saveFallbackCache();
      }
    } else {
      console.warn(`⚠️ ${prefix} No content returned for slug "${slug}".`);
      failedCount++;
    }

    // 4. Strict 2000ms delay before next iteration to prevent IP bans
    if (currentIndex < total) {
      await new Promise((r) => setTimeout(r, DELAY_MS));
    }
  }

  // Final flush of fallback cache
  saveFallbackCache();

  console.log("\n============================================================");
  console.log("🎉 Description Sync Complete!");
  console.log(`   Updated: ${updatedCount}`);
  console.log(`   Skipped: ${skippedCount}`);
  console.log(`   Failed/Empty: ${failedCount}`);
  console.log(`   Total Processed: ${total}`);
  console.log("============================================================\n");

  process.exit(0);
}

syncDescriptions().catch((err) => {
  console.error("Fatal sync error:", err);
  process.exit(1);
});
