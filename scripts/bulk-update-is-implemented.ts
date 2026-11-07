import fs from "fs";
import path from "path";

// 1. Manually parse .env.local before any other imports
const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const [key, ...vals] = trimmed.split("=");
    if (key && vals.length > 0) {
      process.env[key.trim()] = vals
        .join("=")
        .trim()
        .replace(/^["']|["']$/g, "");
    }
  }
}

// 2. Import polyfill for Bun v8 snapshot
import "../src/lib/db/polyfill-v8.js";

import mongoose from "mongoose";
import { connectToDatabase } from "../src/lib/db/connect";
import { ProblemModel } from "../src/lib/db/models/Problem";

async function runBulkUpdate() {
  console.log("Connecting to MongoDB...");
  const conn = await connectToDatabase();
  if (!conn) {
    console.error("Failed to connect to MongoDB. Check MONGODB_URI.");
    process.exit(1);
  }

  console.log("Successfully connected to MongoDB.");

  const totalBefore = await ProblemModel.countDocuments();
  console.log(`Total problems in collection: ${totalBefore}`);

  // Step 1: Set isImplemented: false for ALL problems in Problem collection
  console.log("Step 1: Setting isImplemented: false for ALL problems...");
  const resetResult = await ProblemModel.updateMany(
    {},
    { $set: { isImplemented: false } },
  );
  console.log(
    `Reset matched: ${resetResult.matchedCount}, modified: ${resetResult.modifiedCount}`,
  );

  // Step 2: Set isImplemented: true ONLY for 'valid-palindrome' and 'palindrome-linked-list'
  const targetSlugs = ["valid-palindrome", "palindrome-linked-list"];
  console.log(
    `Step 2: Setting isImplemented: true for ${JSON.stringify(targetSlugs)}...`,
  );
  const updateResult = await ProblemModel.updateMany(
    { slug: { $in: targetSlugs } },
    { $set: { isImplemented: true } },
  );
  console.log(
    `Target matched: ${updateResult.matchedCount}, modified: ${updateResult.modifiedCount}`,
  );

  // Ensure valid-palindrome has visualizerConfig.type: 'none' (Global Debugger)
  await ProblemModel.updateOne(
    { slug: "valid-palindrome" },
    { $set: { "visualizerConfig.type": "none" } },
  );

  // Verification query
  const implementedProblems = await ProblemModel.find(
    { isImplemented: true },
    { slug: 1, title: 1, isImplemented: 1, _id: 0 },
  ).lean();

  console.log(
    "Verification: Problems currently marked with isImplemented: true:",
  );
  console.dir(implementedProblems, { depth: null });

  await mongoose.disconnect();
  console.log("Disconnected from MongoDB. Bulk update complete.");
}

runBulkUpdate().catch((err) => {
  console.error("Error during bulk update:", err);
  process.exit(1);
});
