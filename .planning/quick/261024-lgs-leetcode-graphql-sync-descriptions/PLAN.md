---
task: 261024-lgs-leetcode-graphql-sync-descriptions
type: quick
status: planned
date: 2026-10-24
---

# Quick Task: LeetCode GraphQL Sync for Problem Descriptions

## Purpose

Fetch official HTML problem descriptions for the 303 problems in the catalog using LeetCode's public GraphQL API (`https://leetcode.com/graphql`) and update each problem directly in MongoDB with rate-limiting delay.

## Plan

1. **Step 1: Test the API First (`scripts/test-lc-api.ts`)**
   - Create test script sending a POST to `https://leetcode.com/graphql`.
   - Query: `query questionData($titleSlug: String!) { question(titleSlug: $titleSlug) { content } }`.
   - Test with `titleSlug: 'two-sum'`.
   - Execute with `bun scripts/test-lc-api.ts` and verify HTML response.

2. **Step 2: Create and Execute Sync Script (`scripts/sync-descriptions.ts`)**
   - Connect to MongoDB using `connectToDatabase()`.
   - Fetch all problem documents (slug, _id).
   - Sequentially iterate with `for...of` loop.
   - For each problem:
     - Fetch HTML content from GraphQL endpoint.
     - If content exists, run `ProblemModel.updateOne({ slug }, { $set: { description: content } })`.
     - Log success message.
     - Wait 2000ms before next request to respect rate limits.
   - Also sync/update `catalog-fallback.json` so offline fallback has updated descriptions as well.

3. **Step 3: Verification & Commit**
   - Verify script execution.
   - Commit changes and update `STATE.md`.
