import { describe, it, expect } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import {
  ProblemDescriptionRenderer,
  parseExampleBlock,
} from "../ProblemDescriptionRenderer";
import catalogFallback from "@/problems/catalog-fallback.json";

describe("ProblemDescriptionRenderer (Dynamic LeetCode HTML Transformer)", () => {
  const mergeTwoSortedListsHtml =
    catalogFallback.find((p: any) => p.slug === "merge-two-sorted-lists")
      ?.description ||
    `<p>You are given the heads of two sorted linked lists <code>list1</code> and <code>list2</code>.</p>
<p>Merge the two lists into one <strong>sorted</strong> list.</p>
<p><strong class="example">Example 1:</strong></p>
<img alt="" src="https://assets.leetcode.com/uploads/2020/10/03/merge_ex1.jpg" style="width: 662px; height: 302px;" />
<pre>
<strong>Input:</strong> list1 = [1,2,4], list2 = [1,3,4]
<strong>Output:</strong> [1,1,2,3,4,4]
</pre>
<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> list1 = [], list2 = []
<strong>Output:</strong> []
</pre>
<p><strong>Constraints:</strong></p>
<ul>
  <li>The number of nodes in both lists is in the range <code>[0, 50]</code>.</li>
  <li><code>-100 &lt;= Node.val &lt;= 100</code></li>
</ul>`;

  describe("parseExampleBlock helper", () => {
    it("correctly extracts Input, Output, and Explanation", () => {
      const rawText = `
        Input: list1 = [1,2,4], list2 = [1,3,4]
        Output: [1,1,2,3,4,4]
        Explanation: The linked lists are spliced together.
      `;
      const parsed = parseExampleBlock(rawText);
      expect(parsed).not.toBeNull();
      expect(parsed?.input).toBe("list1 = [1,2,4], list2 = [1,3,4]");
      expect(parsed?.output).toBe("[1,1,2,3,4,4]");
      expect(parsed?.explanation).toBe(
        "The linked lists are spliced together.",
      );
    });

    it("returns null for non-example text", () => {
      expect(
        parseExampleBlock("Just some general code or instructions"),
      ).toBeNull();
    });
  });

  describe("1. Inline Code & Variables Styling", () => {
    it("intercepts <code> tags and applies difficulty text coloring without background pills", () => {
      const html = renderToString(
        <ProblemDescriptionRenderer content={mergeTwoSortedListsHtml} />,
      );

      // Verify difficulty text color on <code> and clean font-mono styling without background/border
      expect(html).toContain("text-[var(--theme-diff-text)]");
      expect(html).toContain("font-mono");
      expect(html).not.toContain("bg-[var(--theme-diff-bg");
      expect(html).not.toContain("border-[var(--theme-diff-border");
      expect(html).toContain("list1");
      expect(html).toContain("list2");
      expect(html).toContain("[0, 50]");
    });
  });

  describe("2. Examples & Code Block Formatting (Light & Dark Tokens)", () => {
    it("transforms Example <pre> blocks into theme-aware cards preserving dark-mode styling", () => {
      const html = renderToString(
        <ProblemDescriptionRenderer content={mergeTwoSortedListsHtml} />,
      );

      // Verify soft light-mode base + preserved dark-mode card styling
      expect(html).toContain(
        "bg-background dark:bg-zinc-900 border border-border dark:border-zinc-800 rounded-lg p-4 my-4",
      );

      // Verify theme-aware labels
      expect(html).toContain(
        "text-muted dark:text-zinc-400 font-sans select-none",
      );
      expect(html).toContain("Input:");
      expect(html).toContain("Output:");

      // Verify theme-aware mono font on values
      expect(html).toContain(
        "text-foreground dark:text-zinc-100 font-mono text-xs sm:text-[13.5px]",
      );
      expect(html).toContain("list1 = [1,2,4], list2 = [1,3,4]");
      expect(html).toContain("[1,1,2,3,4,4]");
    });

    it("renders generic HTML <pre> blocks and Markdown fenced code blocks with soft light tokens and dark overrides", () => {
      const genericHtml = renderToString(
        <ProblemDescriptionRenderer content="<pre>1 -&gt; 2 -&gt; 3</pre>" />,
      );
      expect(genericHtml).toContain("border-border dark:border-zinc-800");
      expect(genericHtml).toContain("bg-background dark:bg-zinc-900/90");
      expect(genericHtml).toContain("text-foreground dark:text-zinc-200");

      const markdownCode = renderToString(
        <ProblemDescriptionRenderer
          content={"```ts\nconst head = null;\n```"}
        />,
      );
      expect(markdownCode).toContain(
        "bg-background dark:bg-zinc-900 border border-border dark:border-zinc-800",
      );
      expect(markdownCode).toContain("text-foreground dark:text-zinc-100");
      expect(markdownCode).not.toContain("<pre><pre");
    });
  });

  describe("3. Images Handling", () => {
    it("applies max-w-full rounded-md mt-3 to <img> tags so they do not break layout", () => {
      const html = renderToString(
        <ProblemDescriptionRenderer content={mergeTwoSortedListsHtml} />,
      );

      // Image tag exists and has required responsive classes
      expect(html).toContain("<img");
      expect(html).toContain("max-w-full");
      expect(html).toContain("rounded-md");
      expect(html).toContain("mt-3");
      expect(html).toContain("max-width:100%");
      expect(html).toContain("merge_ex1.jpg");
    });
  });

  describe("4. Merge Two Sorted Lists Full Test", () => {
    it("renders the complete Merge Two Sorted Lists HTML description cleanly", () => {
      const html = renderToString(
        <ProblemDescriptionRenderer content={mergeTwoSortedListsHtml} />,
      );

      // Description text is rendered
      expect(html).toContain(
        "You are given the heads of two sorted linked lists",
      );
      expect(html).toContain("Merge the two lists into one");
      expect(html).toContain("the head of the merged linked list");

      // Examples 1, 2, 3 are rendered
      expect(html).toContain("Example 1:");
      expect(html).toContain("Example 2:");

      // Constraints list is rendered cleanly with bullet points
      expect(html).toContain("Constraints");
      expect(html).toContain(
        "The number of nodes in both lists is in the range",
      );
      expect(html).toContain("-100 &lt;= Node.val &lt;= 100");
    });
  });
});
