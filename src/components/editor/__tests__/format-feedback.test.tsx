import { describe, it, expect } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { EditorToolbar } from "../EditorToolbar";

describe("EditorToolbar Format Button Visual Feedback", () => {
  it("renders default Format icon and label when not formatted, with stable min-width and smooth transition", () => {
    const html = renderToString(
      <EditorToolbar
        language="typescript"
        onLanguageChange={() => {}}
        onFormat={() => true}
        onReset={() => {}}
        isFormattedOverride={false}
      />,
    );

    expect(html).toContain('id="editor-format-btn"');
    expect(html).toContain('aria-label="Format Code"');
    expect(html).toContain("Format");
    expect(html).not.toContain("Formatted!");
    expect(html).toContain("transition-all duration-200");
    expect(html).toContain("xl:min-w-[108px]");
    expect(html).not.toContain("Code formatted");
  });

  it("renders Check icon, highlighted styling, stable width, and screen-reader confirmation when formatted", () => {
    const html = renderToString(
      <EditorToolbar
        language="typescript"
        onLanguageChange={() => {}}
        onFormat={() => true}
        onReset={() => {}}
        isFormattedOverride={true}
      />,
    );

    expect(html).toContain('id="editor-format-btn"');
    expect(html).toContain("lucide-check");
    expect(html).not.toContain(">Format<");
    expect(html).toContain("bg-easy/15");
    expect(html).toContain("text-easy");
    expect(html).toContain("border-easy/40");
    expect(html).toContain("transition-all duration-200");
    expect(html).toContain("xl:min-w-[108px]");
    expect(html).toContain("Code formatted");
    expect(html).toContain('role="status"');
  });
});
