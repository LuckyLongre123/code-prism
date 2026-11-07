/**
 * Test script to verify LeetCode GraphQL API connectivity and description fetching.
 *
 * Query:
 *   query questionData($titleSlug: String!) {
 *     question(titleSlug: $titleSlug) {
 *       content
 *     }
 *   }
 */

const LEETCODE_GRAPHQL_URL = "https://leetcode.com/graphql";

const QUESTION_DATA_QUERY = `
query questionData($titleSlug: String!) {
  question(titleSlug: $titleSlug) {
    content
  }
}
`;

async function testLeetCodeAPI(titleSlug: string = "two-sum") {
  console.log(
    `[Test] Fetching description for slug: "${titleSlug}" from ${LEETCODE_GRAPHQL_URL}...`,
  );

  try {
    const response = await fetch(LEETCODE_GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Referer: `https://leetcode.com/problems/${titleSlug}/`,
        Origin: "https://leetcode.com",
      },
      body: JSON.stringify({
        query: QUESTION_DATA_QUERY,
        variables: { titleSlug },
      }),
    });

    if (!response.ok) {
      console.error(`[Error] HTTP ${response.status}: ${response.statusText}`);
      const text = await response.text();
      console.error(`Response body:`, text);
      return;
    }

    const json = (await response.json()) as {
      data?: {
        question?: {
          content?: string;
        };
      };
      errors?: Array<{ message: string }>;
    };

    if (json.errors && json.errors.length > 0) {
      console.error("[GraphQL Error]:", json.errors);
      return;
    }

    const content = json.data?.question?.content;
    if (!content) {
      console.warn(
        `[Warning] No content found for slug "${titleSlug}". Response:`,
        json,
      );
      return;
    }

    console.log(
      `\n✅ [Success] Successfully fetched description for "${titleSlug}"!`,
    );
    console.log(`\n--- HTML Content Preview (First 500 characters) ---`);
    console.log(content.slice(0, 500));
    console.log(
      `\n--- Total Content Length: ${content.length} characters ---\n`,
    );
  } catch (err) {
    console.error("[Fatal Error] Failed to connect to LeetCode API:", err);
  }
}

testLeetCodeAPI("two-sum");
