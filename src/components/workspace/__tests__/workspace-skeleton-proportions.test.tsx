import { describe, it, expect } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import {
  WorkspaceSkeleton,
  WorkspaceRightSkeleton,
  DescriptionSkeleton,
  EditorSkeleton,
  BottomPanelSkeleton,
} from "../WorkspaceSkeletons";
import { WorkspaceLayout } from "../WorkspaceLayout";

describe("Workspace Skeleton Proportions & Layout Alignment Contract", () => {
  it("renders primary WorkspaceSkeleton with exact 40% Left / 60% Right split", () => {
    const html = renderToString(<WorkspaceSkeleton />);

    // Must have 40% width for left description card
    expect(html).toContain("w-[40%]");

    // Must have gap-2 and p-2 for floating card gaps
    expect(html).toContain("p-2 gap-2");

    // Right column must have h-[60%] editor and h-[40%] bottom panel
    expect(html).toContain("h-[60%]");
    expect(html).toContain("h-[40%]");
  });

  it("renders WorkspaceRightSkeleton with exact 60% Top / 40% Bottom vertical split", () => {
    const html = renderToString(<WorkspaceRightSkeleton />);

    // Editor card must be 60% height
    expect(html).toContain("h-[60%]");
    // Bottom panel must be 40% height
    expect(html).toContain("h-[40%]");
    // Must maintain gap-2 between cards
    expect(html).toContain("gap-2");
  });

  it("renders WorkspaceLayout pre-mounted state matching exact 40/60 and 60/40 proportions", () => {
    const html = renderToString(
      <WorkspaceLayout
        leftPanel={<div id="test-left">Left Content</div>}
        topRightPanel={<div id="test-top-right">Top Right Content</div>}
        bottomRightPanel={
          <div id="test-bottom-right">Bottom Right Content</div>
        }
      />,
    );

    // Left panel must be w-[40%] in pre-mounted state to prevent layout shift
    expect(html).toContain("w-[40%]");

    // Must NOT contain mismatched w-[50%]
    expect(html).not.toContain("w-[50%]");

    // Right column in pre-mounted state must have h-[60%] for top panel and h-[40%] for bottom panel
    expect(html).toContain("h-[60%]");
    expect(html).toContain("h-[40%]");

    // Must render real panel contents without flashing secondary skeletons
    expect(html).toContain("test-left");
    expect(html).toContain("test-top-right");
    expect(html).toContain("test-bottom-right");
  });

  it("individual panel skeletons render cleanly with full dimensions and no conflicting margins", () => {
    const descHtml = renderToString(<DescriptionSkeleton />);
    expect(descHtml).toContain("h-full w-full");

    const editorHtml = renderToString(<EditorSkeleton />);
    expect(editorHtml).toContain("h-full w-full");

    const editorNoToolbarHtml = renderToString(
      <EditorSkeleton showToolbar={false} />,
    );
    expect(editorNoToolbarHtml).toContain("h-full w-full");
    expect(editorNoToolbarHtml).toContain("bg-background");

    const bottomHtml = renderToString(<BottomPanelSkeleton />);
    expect(bottomHtml).toContain("h-full w-full");
  });
});
