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

async function checkTargets() {
  await connectToDatabase();

  const candidates = [
    "linked-list-cycle",
    "linked-list-cycle-ii",
    "happy-number",
    "find-the-duplicate-number",
    "middle-of-the-linked-list",
    "middle-of-linked-list",
    "reorder-list",
    "circular-array-loop",
  ];

  const found = await ProblemModel.find(
    { slug: { $in: candidates } },
    { slug: 1, title: 1, isImplemented: 1, questionNumber: 1, order: 1 },
  );
  console.log("Found problems by slug:", JSON.stringify(found, null, 2));

  // Also search for "middle" or "cycle" or "circular" in title
  const regexFound = await ProblemModel.find(
    {
      title: { $regex: /middle|cycle|happy|duplicate|reorder|circular/i },
    },
    { slug: 1, title: 1, isImplemented: 1 },
  );
  console.log("Regex found titles/slugs:", JSON.stringify(regexFound, null, 2));

  await mongoose.disconnect();
}

checkTargets().catch(console.error);
