import { describe, it, expect, beforeEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { FloatingHashMapPanel } from "@/components/visualizer/FloatingHashMapPanel";
import { PanelsDropdown } from "@/components/visualizer/PanelsDropdown";
import { useExecutionStore } from "@/lib/store/execution-store";
import { Frame } from "@/types";

describe("FloatingHashMapPanel and PanelsDropdown Components", () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  it("does not render when isOpen is false", () => {
    const html = renderToString(
      <FloatingHashMapPanel isDebugMode={true} isOpen={false} />,
    );
    expect(html).toBe("");
  });

  it("renders serialized HashMap entries with inline key and value types", () => {
    const mockFrame: Frame = {
      step: 1,
      line: 6,
      event: "mutation",
      nodes: {},
      pointers: {},
      variables: {},
      _maps: {
        numMap: [
          { key: "0", keyType: "str", val: 1, valType: "num" },
          { key: "5", keyType: "str", val: 12, valType: "num" },
        ],
      },
    };

    const rawHtml = renderToString(
      <FloatingHashMapPanel
        isDebugMode={true}
        isOpen={true}
        frames={[mockFrame]}
      />,
    );
    const html = rawHtml.replace(/<!--.*?-->/g, "");

    expect(html).toContain("HashMap");
    expect(html).toContain("0");
    expect(html).toContain("[str]");
    expect(html).toContain("1");
    expect(html).toContain("[num]");
    expect(html).toContain("5");
    expect(html).toContain("12");
    // Subtle badges for types
    expect(html).toContain("bg-zinc-800 text-zinc-400");
    // Top-left quadrant position (top: 60px, left: 20px)
    expect(html).toContain("top:60px");
    expect(html).toContain("left:20px");
  });

  it("renders sleek 'Map is empty' placeholder when active map has zero entries", () => {
    const emptyFrame: Frame = {
      step: 0,
      line: 1,
      event: "init",
      nodes: {},
      pointers: {},
      variables: {},
      _maps: {
        myMap: [],
      },
    };

    const rawHtml = renderToString(
      <FloatingHashMapPanel
        isDebugMode={true}
        isOpen={true}
        frames={[emptyFrame]}
      />,
    );
    expect(rawHtml).toContain("Map is empty");
    expect(rawHtml).toContain("No entries recorded in this execution step");
  });

  it("renders PanelsDropdown trigger button with active panel count badge", () => {
    const html = renderToString(
      <PanelsDropdown
        isFloatingCodeOpen={true}
        toggleFloatingCode={() => {}}
        isCallStackOpen={true}
        toggleCallStack={() => {}}
        isFloatingVariablesOpen={false}
        toggleFloatingVariables={() => {}}
        isFloatingHashMapOpen={true}
        toggleFloatingHashMap={() => {}}
        hasMaps={true}
      />,
    );

    expect(html).toContain("Panels");
    // Active count: Code (1) + Stack (1) + HashMaps (1) = 3
    expect(html).toContain("3");
  });
});
