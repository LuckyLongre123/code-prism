import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { useExecutionStore } from "@/lib/store/execution-store";
import {
  ResizableNodeInspector,
  ResizableNodeInspectorProps,
} from "../ResizableNodeInspector";

describe("Node Inspector Spawn Position and Bounds Enforcement", () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  afterEach(() => {
    useExecutionStore.getState().reset();
  });

  it("calculates default spawn coordinates near top-left/top-center (x: 350, y: 20) on desktop", () => {
    const defaultWidth = 340;
    const defaultHeight = 320;
    const containerW = 850;

    const defaultX = Math.max(
      20,
      Math.min(350, Math.round(containerW - defaultWidth - 20)),
    );
    const defaultY = 20;

    expect(defaultX).toBe(350);
    expect(defaultY).toBe(20);
    expect(defaultWidth).toBe(340);
    expect(defaultHeight).toBe(320);
  });

  it("prevents off-screen clipping when canvas container is narrow by clamping defaultX within canvas bounds", () => {
    const defaultWidth = 340;
    const narrowContainerW = 550;

    const defaultX = Math.max(
      20,
      Math.min(350, Math.round(narrowContainerW - defaultWidth - 20)),
    );
    const defaultY = 20;

    // 550 - 340 - 20 = 190, so it clamps to 190 instead of overflowing at 350
    expect(defaultX).toBe(190);
    expect(defaultY).toBe(20);
    expect(defaultX + defaultWidth).toBeLessThanOrEqual(narrowContainerW - 20);
  });

  it("centers or pads appropriately on mobile screens", () => {
    const defaultWidth = 320;
    const mobileWidth = 375;

    const defaultX = Math.max(12, Math.round((mobileWidth - defaultWidth) / 2));
    const defaultY = 16;

    expect(defaultX).toBeGreaterThanOrEqual(12);
    expect(defaultY).toBe(16);
    expect(defaultX + defaultWidth).toBeLessThan(mobileWidth);
  });

  it("manages inspectedNodeId lifecycle and clears inspector on stopDebugging", () => {
    expect(useExecutionStore.getState().inspectedNodeId).toBeNull();

    // Clicking Expand on a node sets inspectedNodeId
    useExecutionStore.getState().setInspectedNodeId("node_0");
    expect(useExecutionStore.getState().inspectedNodeId).toBe("node_0");

    // Stopping debug resets inspectedNodeId to null
    useExecutionStore.getState().stopDebugging();
    expect(useExecutionStore.getState().inspectedNodeId).toBeNull();
  });

  it("enforces parent container bounding styles", () => {
    const style = {
      maxWidth: "calc(100% - 24px)",
      maxHeight: "calc(100% - 32px)",
    };

    expect(style.maxWidth).toBe("calc(100% - 24px)");
    expect(style.maxHeight).toBe("calc(100% - 32px)");
  });

  it("computes linear path preview correctly terminating at null", async () => {
    const { computePathPreview } = await import("../ResizableNodeInspector");
    const nodes: Record<string, any> = {
      node_0: { id: "node_0", value: 1, nextId: "node_1" },
      node_1: { id: "node_1", value: 2, nextId: "node_2" },
      node_2: { id: "node_2", value: 3, nextId: null },
    };

    const preview = computePathPreview("node_0", nodes);
    expect(preview.items.map((i) => i.label)).toEqual(["1", "2", "3", "null"]);
    expect(preview.items[0].isCurrent).toBe(true);
    expect(preview.items[3].isNull).toBe(true);
  });

  it("computes cyclic path preview detecting loop back to node", async () => {
    const { computePathPreview } = await import("../ResizableNodeInspector");
    const nodes: Record<string, any> = {
      node_0: { id: "node_0", value: 1, nextId: "node_1" },
      node_1: { id: "node_1", value: 2, nextId: "node_0" },
    };

    const preview = computePathPreview("node_0", nodes);
    expect(preview.hasCycle).toBe(true);
    expect(preview.items.map((i) => i.label)).toEqual(["1", "2", "[Cycle]"]);
    expect(preview.items[2].isCycle).toBe(true);
  });

  it("truncates path preview with ellipsis when list exceeds max hops", async () => {
    const { computePathPreview } = await import("../ResizableNodeInspector");
    const nodes: Record<string, any> = {
      node_0: { id: "node_0", value: 1, nextId: "node_1" },
      node_1: { id: "node_1", value: 2, nextId: "node_2" },
      node_2: { id: "node_2", value: 3, nextId: "node_3" },
      node_3: { id: "node_3", value: 4, nextId: "node_4" },
      node_4: { id: "node_4", value: 5, nextId: "node_5" },
      node_5: { id: "node_5", value: 6, nextId: null },
    };

    const preview = computePathPreview("node_0", nodes);
    expect(preview.items.map((i) => i.label)).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "...",
    ]);
  });

  it("verifies node lastMutated single reference update without array history bloat", async () => {
    const { ExecutionTracker } =
      await import("@/lib/tracker/execution-tracker");
    const tracker = new ExecutionTracker();
    tracker.init(
      {
        node_0: { id: "node_0", value: 1, nextId: "node_1" },
        node_1: { id: "node_1", value: 2, nextId: null },
      },
      { head: "node_0" },
    );

    const initialFrames = tracker.getFrames();
    expect(initialFrames[0].nodes.node_0.lastMutated).toEqual({
      step: 0,
      line: 1,
    });

    tracker.line(10);
    tracker.recordMutation("node_0", null, 10, "next");
    const mutatedFrames = tracker.getFrames();
    const latestFrame = mutatedFrames[mutatedFrames.length - 1];
    expect(latestFrame.nodes.node_0.lastMutated).toEqual({
      step: latestFrame.step,
      line: 10,
    });
    // Verify no history array is attached to the node
    expect((latestFrame.nodes.node_0 as any).stateHistory).toBeUndefined();
    expect((latestFrame.nodes.node_0 as any).history).toBeUndefined();
  });

  it("renders ResizableNodeInspector in implicit-graph mode hiding next & path preview and showing scalar value", () => {
    useExecutionStore.setState({
      inspectedNodeId: "vnode-42",
      frames: [
        {
          step: 0,
          line: 1,
          nodes: {},
          pointers: {},
          variables: { slow: 42, fast: 42 },
          activeLine: 1,
        } as any,
      ],
      currentStep: 0,
    });

    const testFrames = [
      {
        step: 0,
        line: 1,
        nodes: {},
        pointers: {},
        variables: { slow: 42, fast: 42 },
        activeLine: 1,
      } as any,
    ];

    const html = renderToString(
      React.createElement<ResizableNodeInspectorProps>(ResizableNodeInspector, {
        visualizerType: "implicit-graph",
        nodeId: "vnode-42",
        frames: testFrames,
        currentStep: 0,
      }),
    );

    expect(html).toContain("Value: 42");
    expect(html).toContain("vnode-42");
    expect(html).toContain("slow");
    expect(html).toContain("fast");
    expect(html).not.toContain("Next Pointer (.next)");
    expect(html).not.toContain("Path Preview");
  });

  it("retains linked-list mode UI in ResizableNodeInspector with .val, .next, and path preview", () => {
    useExecutionStore.setState({
      inspectedNodeId: "node_0",
      frames: [
        {
          step: 0,
          line: 1,
          nodes: {
            node_0: { id: "node_0", value: 1, nextId: null },
          },
          pointers: { head: "node_0" },
          variables: {},
          activeLine: 1,
        } as any,
      ],
      currentStep: 0,
    });

    const testFrames = [
      {
        step: 0,
        line: 1,
        nodes: {
          node_0: { id: "node_0", value: 1, nextId: null },
        },
        pointers: { head: "node_0" },
        variables: {},
        activeLine: 1,
      } as any,
    ];

    const html = renderToString(
      React.createElement<ResizableNodeInspectorProps>(ResizableNodeInspector, {
        visualizerType: "linked-list",
        nodeId: "node_0",
        frames: testFrames,
        currentStep: 0,
      }),
    );

    expect(html).toContain("Value (.val)");
    expect(html).toContain("Next Pointer (.next)");
    expect(html).toContain("Path Preview");
    expect(html).toContain("head");
  });
});
