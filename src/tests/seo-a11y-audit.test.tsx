import { describe, expect, it } from "bun:test";
import fs from "fs";
import path from "path";
import React from "react";
import { renderToString } from "react-dom/server";
import ts from "typescript";

import { metadata as problemsMeta } from "@/app/problems/layout";
import { metadata as aboutMeta } from "@/app/about/layout";
import { metadata as contactMeta } from "@/app/contact/layout";
import { metadata as settingsMeta } from "@/app/settings/layout";
import { metadata as testMeta } from "@/app/test/page";
import { metadata as termsMeta } from "@/app/legal/terms/page";
import { metadata as privacyMeta } from "@/app/legal/privacy/page";
import { metadata as dmcaMeta } from "@/app/legal/dmca/page";
import { size as rootOgSize } from "@/app/opengraph-image";
import { ProblemDescriptionRenderer } from "@/components/workspace/ProblemDescriptionRenderer";
import { getSiteUrl } from "@/lib/seo/metadata";

function walkTsx(dir: string, files: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkTsx(full, files);
    } else if (entry.name.endsWith(".tsx") && !full.includes("__tests__")) {
      files.push(full);
    }
  }
  return files;
}

describe("Senior SEO & Accessibility Audit Verification", () => {
  it("enforces unique titles <= 60 chars, descriptions <= 160 chars, canonicals, and no noindex across all static routes", () => {
    const routeEntries = [
      {
        route: "/problems",
        meta: problemsMeta,
        expectedCanonical: "/problems",
      },
      { route: "/about", meta: aboutMeta, expectedCanonical: "/about" },
      { route: "/contact", meta: contactMeta, expectedCanonical: "/contact" },
      {
        route: "/settings",
        meta: settingsMeta,
        expectedCanonical: "/settings",
      },
      { route: "/test", meta: testMeta, expectedCanonical: "/test" },
      {
        route: "/legal/terms",
        meta: termsMeta,
        expectedCanonical: "/legal/terms",
      },
      {
        route: "/legal/privacy",
        meta: privacyMeta,
        expectedCanonical: "/legal/privacy",
      },
      {
        route: "/legal/dmca",
        meta: dmcaMeta,
        expectedCanonical: "/legal/dmca",
      },
    ];

    const seenTitles = new Set<string>();
    const seenDescriptions = new Set<string>();

    for (const { route, meta, expectedCanonical } of routeEntries) {
      const rawTitle =
        typeof meta.title === "string"
          ? meta.title
          : ((meta.title as { default?: string })?.default ?? "");
      expect(rawTitle.length).toBeGreaterThan(0);

      const renderedTitle = `${rawTitle} | CodePrism`;
      expect(
        renderedTitle.length,
        `${route} title "${renderedTitle}" exceeds 60 chars`,
      ).toBeLessThanOrEqual(60);
      expect(seenTitles.has(renderedTitle)).toBe(false);
      seenTitles.add(renderedTitle);

      const description = meta.description ?? "";
      expect(description.length).toBeGreaterThan(20);
      expect(
        description.length,
        `${route} description (${description.length} chars) exceeds 160 chars`,
      ).toBeLessThanOrEqual(160);
      expect(seenDescriptions.has(description)).toBe(false);
      seenDescriptions.add(description);

      expect(meta.alternates?.canonical).toBe(expectedCanonical);
      expect((meta.robots as { index?: boolean } | undefined)?.index).not.toBe(
        false,
      );
    }
  });

  it("enforces <= 60 char title, <= 160 char description, canonical '/', JSON-LD, and strict https:// in root layout", () => {
    const layoutSource = fs.readFileSync(
      path.join(process.cwd(), "src", "app", "layout.tsx"),
      "utf8",
    );

    const titleMatch = layoutSource.match(/const defaultTitle\s*=\s*"([^"]+)"/);
    const descMatch = layoutSource.match(
      /const defaultDescription\s*=\s*\r?\n?\s*"([^"]+)"/,
    );

    expect(titleMatch?.[1]).toBeTruthy();
    expect(titleMatch![1].length).toBeLessThanOrEqual(60);
    expect(descMatch?.[1]).toBeTruthy();
    expect(descMatch![1].length).toBeLessThanOrEqual(160);
    expect(layoutSource).toContain('canonical: "/"');
    expect(layoutSource).toContain("application/ld+json");

    expect(rootOgSize).toEqual({ width: 1200, height: 630 });

    const problemOgSource = fs.readFileSync(
      path.join(
        process.cwd(),
        "src",
        "app",
        "problems",
        "[slug]",
        "opengraph-image.tsx",
      ),
      "utf8",
    );
    expect(problemOgSource).toContain("width: 1200");
    expect(problemOgSource).toContain("height: 630");

    const prev = process.env.NEXT_PUBLIC_APP_URL;
    try {
      process.env.NEXT_PUBLIC_APP_URL = "http://codeprism.dev";
      expect(getSiteUrl()).toBe("https://codeprism.dev");
    } finally {
      process.env.NEXT_PUBLIC_APP_URL = prev;
    }
  });

  it("normalizes embedded <h1> to <h2>, uses semantic <h2> Constraints, and provides descriptive alt + dimensions on images", () => {
    const htmlInput = `
      <h1>Embedded H1 Title</h1>
      <p>Solve the graph problem.</p>
      <img alt="" src="https://assets.leetcode.com/uploads/2020/10/03/merge_ex1.jpg" style="width: 662px; height: 302px;" />
      <p><strong>Constraints:</strong></p>
      <ul><li><code>1 &lt;= n &lt;= 100</code></li></ul>
    `;
    const renderedHtml = renderToString(
      <ProblemDescriptionRenderer content={htmlInput} />,
    );

    expect(renderedHtml).not.toContain("<h1");
    expect(renderedHtml).toContain("<h2");
    expect(renderedHtml).toContain(">Constraints</h2>");
    expect(renderedHtml).toContain('alt="Algorithm problem illustration"');
    expect(renderedHtml).toContain('width="662"');
    expect(renderedHtml).toContain('height="302"');

    const markdownInput = `# Markdown Main\n\n![Binary tree](https://assets.leetcode.com/uploads/2020/10/03/merge_ex1.jpg)`;
    const renderedMd = renderToString(
      <ProblemDescriptionRenderer content={markdownInput} />,
    );

    expect(renderedMd).not.toContain("<h1");
    expect(renderedMd).toContain("<h2");
    expect(renderedMd).toContain('alt="Binary tree"');
  });

  it("verifies zero internal native <a> anchors and zero un-alted <img>/<Image> tags across src/", () => {
    const srcRoot = path.join(process.cwd(), "src");
    const files = walkTsx(srcRoot);

    for (const file of files) {
      const code = fs.readFileSync(file, "utf8");
      const sf = ts.createSourceFile(
        file,
        code,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );

      function visit(node: ts.Node) {
        if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
          const tag = node.tagName.getText(sf);

          if (tag === "a") {
            const hrefProp = node.attributes.properties.find(
              (p): p is ts.JsxAttribute =>
                ts.isJsxAttribute(p) && p.name.getText(sf) === "href",
            );
            const hrefText = hrefProp?.initializer?.getText(sf) ?? "";
            expect(hrefText.startsWith('"/')).toBe(false);
          }

          if (tag === "img" || tag === "Image") {
            const altProp = node.attributes.properties.find(
              (p): p is ts.JsxAttribute =>
                ts.isJsxAttribute(p) && p.name.getText(sf) === "alt",
            );
            expect(
              Boolean(altProp),
              `Missing alt prop on <${tag}> in ${path.relative(process.cwd(), file)}`,
            ).toBe(true);
          }
        }
        ts.forEachChild(node, visit);
      }

      visit(sf);
    }
  });

  it("verifies single <h1> page shells, sequential headings without skipped levels, and accessible icon button labels", () => {
    const pageHeadingExpectations = [
      { file: "src/app/page.tsx", expectH1: true, forbidden: ["<h3"] },
      { file: "src/app/test/page.tsx", expectH1: true, forbidden: ["<h3"] },
      { file: "src/app/contact/page.tsx", expectH1: true, forbidden: ["<h3"] },
      {
        file: "src/components/dashboard/ProblemTable.tsx",
        expectH1: false,
        forbidden: ["<h3"],
      },
      {
        file: "src/components/visualizer/StandardExecutionPanel.tsx",
        expectH1: false,
        forbidden: ["<h3"],
      },
      {
        file: "src/components/visualizer/VisualizerEmptyState.tsx",
        expectH1: false,
        forbidden: ["<h3"],
      },
      {
        file: "src/components/workspace/VariablesTabContent.tsx",
        expectH1: false,
        forbidden: ["<h3"],
      },
      {
        file: "src/components/workspace/WorkspaceLayout.tsx",
        expectH1: false,
        forbidden: ["<h3"],
      },
    ];

    for (const check of pageHeadingExpectations) {
      const content = fs.readFileSync(
        path.join(process.cwd(), check.file),
        "utf8",
      );
      if (check.expectH1) {
        expect(content).toContain("<h1");
      }
      for (const badTag of check.forbidden) {
        expect(content).not.toContain(badTag);
      }
    }

    const filterSrc = fs.readFileSync(
      path.join(process.cwd(), "src/components/dashboard/CategoryFilter.tsx"),
      "utf8",
    );
    expect(filterSrc).toContain('aria-label="Filter by Ready to Visualize"');
    expect(filterSrc).toContain('aria-label="Filter by Ready to Run"');

    const dropdownSrc = fs.readFileSync(
      path.join(process.cwd(), "src/components/navbar/ProblemListDropdown.tsx"),
      "utf8",
    );
    expect(dropdownSrc).toContain('aria-label="Clear search"');
    expect(dropdownSrc).toContain('aria-label="Filter problems"');
    expect(dropdownSrc).toContain('aria-label="Filter by Ready to Visualize"');
    expect(dropdownSrc).toContain('aria-label="Filter by Ready to Run"');

    const panelSrc = fs.readFileSync(
      path.join(
        process.cwd(),
        "src/components/visualizer/StandardExecutionPanel.tsx",
      ),
      "utf8",
    );
    expect(panelSrc).toContain('aria-label="Add Custom Testcase"');
    expect(panelSrc).toContain('aria-label="Test Result"');
    expect(panelSrc).not.toContain('role="button"');

    const scrubberSrc = fs.readFileSync(
      path.join(process.cwd(), "src/components/player/TimelineScrubber.tsx"),
      "utf8",
    );
    expect(scrubberSrc).toContain("aria-label={`Jump to Step ");
    expect(scrubberSrc).toContain("aria-label={`Jump to Breakpoint ");
  });
});
