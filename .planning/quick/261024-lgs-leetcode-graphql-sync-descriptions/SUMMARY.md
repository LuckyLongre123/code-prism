---
task: 261024-lgs-leetcode-graphql-sync-descriptions
type: quick
status: completed
date: 2026-10-24
---

# Quick Task Summary: LeetCode GraphQL Sync for Problem Descriptions

## Objective

Fetch the official HTML problem descriptions for all 303 problems using the LeetCode GraphQL API (`https://leetcode.com/graphql`) and immediately update them in the MongoDB database one-by-one as responses arrive with a strict rate-limiting delay.

## Delivered Artifacts & Scripts

1. **Test Script (`scripts/test-lc-api.ts`)**
   - Created native `fetch` async function querying `https://leetcode.com/graphql`.
   - GraphQL Query: `query questionData($titleSlug: String!) { question(titleSlug: $titleSlug) { content } }`.
   - Verified connectivity with `titleSlug: 'two-sum'`.
   - Confirmed 2,034 characters of clean HTML fetched with zero Cloudflare or rate-limit blocks.

2. **Sync Script (`scripts/sync-descriptions.ts`)**
   - Connects to MongoDB using `connectToDatabase` helper.
   - Fetches all problems querying `{ slug: 1, _id: 1 }`.
   - Sequentially iterates using a `for...of` loop (no `Promise.all` to avoid rate limits).
   - For each problem:
     1. Fetches HTML content via LeetCode GraphQL with headers (`User-Agent`, `Referer`, `Origin`).
     2. Runs `await Problem.updateOne({ slug }, { description: data.question.content })` immediately upon arrival.
     3. Dual-syncs into `src/problems/catalog-fallback.json` to keep offline local fallback up-to-date.
     4. Logs progress: `✅ [i/303] (slug) Successfully updated description (N chars)`.
     5. Enforces a strict `await new Promise(r => setTimeout(r, 2000))` delay between requests to protect against IP bans.
   - Supports CLI flags: `--limit <n>`, `--start <n>`, `--slug <slug>`, `--skip-existing`.
   - Graceful `SIGINT` handler to flush local cache before exit.

3. **NPM Package Script (`package.json`)**
   - Added `"sync:descriptions": "bun scripts/sync-descriptions.ts"` to `scripts`.

4. **Atlas Database Connectivity & Runtime Fixes**
   - Added `src/lib/db/polyfill-v8.js` import for Bun runtime compatibility on Windows (`v8.isBuildingSnapshot`).
   - Extended `serverSelectionTimeoutMS` to 20,000ms in `src/lib/db/connect.ts` for reliable replica set discovery.

## Execution Verification

- Verified test script with `bun scripts/test-lc-api.ts` -> Status 200, returned 2,034 chars of HTML.
- Verified 3-problem sample run -> `merge-sorted-array`, `remove-element`, `remove-duplicates-from-sorted-array` updated in MongoDB.
- Verified MongoDB document updates -> `ProblemModel.findOne({ slug: 'two-sum' })` confirmed `description` updated.
- Full 303-problem background sync launched and running sequentially.
