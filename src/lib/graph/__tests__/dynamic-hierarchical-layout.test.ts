import { describe, it, expect } from "bun:test";
import { Frame } from "@/types";
import {
  computeFrameGraph,
  extractTopologicalChains,
  computeDynamicHierarchicalGraph,
} from "../frame-layout";

describe("Dynamic-Hierarchical Layout Engine (LinkedListVisualizer)", () => {
  it("extracts topological chains from in-degree 0 heads and orders reversed sublists logically", () => {
    // Reversed sublist: 4 -> 3 -> null (node_3.val = 4, node_2.val = 3)
    const reversedSublistMap = {
      node_2: { id: "node_2", value: 3, nextId: null },
      node_3: { id: "node_3", value: 4, nextId: "node_2" },
    };

    const chains = extractTopologicalChains(reversedSublistMap, {
      prev: "node_3",
    });
    expect(chains).toHaveLength(1);
    expect(chains[0].headId).toBe("node_3");
    expect(chains[0].nodes.map((n) => n.id)).toEqual(["node_3", "node_2"]);
  });

  it("physically repositions reversed sublist nodes left-to-right on canvas (REQ-4: 4 -> 3 -> null)", () => {
    // Frame where second half is reversed: node_3 (4) -> node_2 (3) -> null
    const frame: Frame = {
      step: 10,
      line: 20,
      event: "mutation",
      nodes: {
        node_2: { id: "node_2", value: 3, nextId: null },
        node_3: { id: "node_3", value: 4, nextId: "node_2" },
      },
      pointers: {
        prev: "node_3",
      },
      variables: {},
    };

    const graph = computeDynamicHierarchicalGraph(frame);
    const n3 = graph.nodes.find((n) => n.id === "node_3")!;
    const n2 = graph.nodes.find((n) => n.id === "node_2")!;
    const nullNode = graph.nodes.find((n) => n.id === "node-null")!;

    expect(n3).toBeDefined();
    expect(n2).toBeDefined();
    expect(nullNode).toBeDefined();

    // Node 4 physically appears before Node 3: n3.x < n2.x < nullNode.x
    expect(n3.position.x).toBe(40);
    expect(n2.position.x).toBe(260);
    expect(nullNode.position.x).toBe(480);

    // Both are on Row 0 (y = 80)
    expect(n3.position.y).toBe(80);
    expect(n2.position.y).toBe(80);
    expect(nullNode.position.y).toBe(80);

    // Edge between node_3 and node_2 is a linear forward edge (not a backwards cycle edge)
    const edge = graph.edges.find(
      (e) => e.source === "node_3" && e.target === "node_2",
    );
    expect(edge).toBeDefined();
    expect(edge?.type).toBe("smoothstep");
    expect(edge?.sourceHandle).toBe("source-right");
    expect(edge?.targetHandle).toBe("target-left");
  });

  it("arranges disjoint split sublists into clean parallel rows during Reorder List (List 1 on Row 0, List 2 on Row 1)", () => {
    // Reorder list split & reverse state:
    // First half: 1 -> 2 -> null
    // Second half reversed: 4 -> 3 -> null
    const frame: Frame = {
      step: 12,
      line: 25,
      event: "line",
      nodes: {
        node_0: { id: "node_0", value: 1, nextId: "node_1" },
        node_1: { id: "node_1", value: 2, nextId: null },
        node_2: { id: "node_2", value: 3, nextId: null },
        node_3: { id: "node_3", value: 4, nextId: "node_2" },
      },
      pointers: {
        head: "node_0",
        p1: "node_0",
        prev: "node_3",
        p2: "node_3",
      },
      variables: {},
    };

    const graph = computeDynamicHierarchicalGraph(frame);

    const n0 = graph.nodes.find((n) => n.id === "node_0")!;
    const n1 = graph.nodes.find((n) => n.id === "node_1")!;
    const n3 = graph.nodes.find((n) => n.id === "node_3")!;
    const n2 = graph.nodes.find((n) => n.id === "node_2")!;

    // First half (1 -> 2) on Row 0 (y = 80)
    expect(n0.position.y).toBe(80);
    expect(n1.position.y).toBe(80);
    expect(n0.position.x).toBe(40);
    expect(n1.position.x).toBe(260);

    // Second half (4 -> 3) on Row 1 (y = 260)
    expect(n3.position.y).toBe(260);
    expect(n2.position.y).toBe(260);
    expect(n3.position.x).toBe(40);
    expect(n2.position.x).toBe(260);

    // Intra-chain edges are forward smoothstep arrows
    const e01 = graph.edges.find(
      (e) => e.source === "node_0" && e.target === "node_1",
    );
    expect(e01?.type).toBe("smoothstep");
    expect(e01?.sourceHandle).toBe("source-right");

    const e32 = graph.edges.find(
      (e) => e.source === "node_3" && e.target === "node_2",
    );
    expect(e32?.type).toBe("smoothstep");
    expect(e32?.sourceHandle).toBe("source-right");
  });

  it("renders merged Reorder List (1 -> 4 -> 2 -> 3 -> null) as a single horizontal chain without overlapping edges", () => {
    // Reorder List fully merged state: 1 -> 4 -> 2 -> 3 -> null
    const frame: Frame = {
      step: 25,
      line: 35,
      event: "return",
      nodes: {
        node_0: { id: "node_0", value: 1, nextId: "node_3" },
        node_3: { id: "node_3", value: 4, nextId: "node_1" },
        node_1: { id: "node_1", value: 2, nextId: "node_2" },
        node_2: { id: "node_2", value: 3, nextId: null },
      },
      pointers: {
        head: "node_0",
      },
      variables: {},
    };

    const graph = computeDynamicHierarchicalGraph(frame);

    const n0 = graph.nodes.find((n) => n.id === "node_0")!;
    const n3 = graph.nodes.find((n) => n.id === "node_3")!;
    const n1 = graph.nodes.find((n) => n.id === "node_1")!;
    const n2 = graph.nodes.find((n) => n.id === "node_2")!;
    const nullNode = graph.nodes.find((n) => n.id === "node-null")!;

    // All on Row 0 (y = 80)
    expect(n0.position.y).toBe(80);
    expect(n3.position.y).toBe(80);
    expect(n1.position.y).toBe(80);
    expect(n2.position.y).toBe(80);
    expect(nullNode.position.y).toBe(80);

    // Ordered strictly left to right: 1, 4, 2, 3, null
    expect(n0.position.x).toBe(40);
    expect(n3.position.x).toBe(260);
    expect(n1.position.x).toBe(480);
    expect(n2.position.x).toBe(700);
    expect(nullNode.position.x).toBe(920);

    // All edges are linear forward arrows
    const e03 = graph.edges.find(
      (e) => e.source === "node_0" && e.target === "node_3",
    );
    const e31 = graph.edges.find(
      (e) => e.source === "node_3" && e.target === "node_1",
    );
    const e12 = graph.edges.find(
      (e) => e.source === "node_1" && e.target === "node_2",
    );
    const e2null = graph.edges.find(
      (e) => e.source === "node_2" && e.target === "node-null",
    );

    expect(e03?.type).toBe("smoothstep");
    expect(e31?.type).toBe("smoothstep");
    expect(e12?.type).toBe("smoothstep");
    expect(e2null?.type).toBe("smoothstep");

    // Zero cycle edges or spaghetti back-edges
    const cycleEdges = graph.edges.filter((e) => e.type === "cycleEdge");
    expect(cycleEdges).toHaveLength(0);
  });

  it("preserves cycle routing with cycleEdge for cyclic linked lists (3 -> 2 -> 0 -> -4 -> 2)", () => {
    const frame: Frame = {
      step: 3,
      line: 10,
      event: "pointer",
      nodes: {
        node_0: { id: "node_0", value: 3, nextId: "node_1" },
        node_1: { id: "node_1", value: 2, nextId: "node_2" },
        node_2: { id: "node_2", value: 0, nextId: "node_3" },
        node_3: { id: "node_3", value: -4, nextId: "node_1" },
      },
      pointers: {
        head: "node_0",
        slow: "node_1",
        fast: "node_3",
      },
      variables: {},
    };

    const graph = computeDynamicHierarchicalGraph(frame);

    // Nodes ordered along horizontal row: 3, 2, 0, -4
    const n0 = graph.nodes.find((n) => n.id === "node_0")!;
    const n1 = graph.nodes.find((n) => n.id === "node_1")!;
    const n2 = graph.nodes.find((n) => n.id === "node_2")!;
    const n3 = graph.nodes.find((n) => n.id === "node_3")!;

    expect(n0.position.x).toBe(40);
    expect(n1.position.x).toBe(260);
    expect(n2.position.x).toBe(480);
    expect(n3.position.x).toBe(700);

    // Cycle back-edge from node_3 (-4) to node_1 (2) routes via cycleEdge underneath
    const cycleEdge = graph.edges.find(
      (e) => e.source === "node_3" && e.target === "node_1",
    );
    expect(cycleEdge).toBeDefined();
    expect(cycleEdge?.type).toBe("cycleEdge");
    expect(cycleEdge?.sourceHandle).toBe("source-bottom");
    expect(cycleEdge?.targetHandle).toBe("target-bottom");
  });

  it("supports layoutModeOverride to switch seamlessly between dynamic-hierarchical and contiguous-tape", () => {
    const reversedFrame: Frame = {
      step: 5,
      line: 12,
      event: "mutation",
      nodes: {
        node_0: { id: "node_0", value: 1, nextId: null },
        node_1: { id: "node_1", value: 2, nextId: "node_0" },
      },
      pointers: {
        prev: "node_1",
        curr: null,
      },
      variables: {},
    };

    // 1. Dynamic-Hierarchical (Default): node_1 at x=40, node_0 at x=260
    const dynamicGraph = computeFrameGraph(
      reversedFrame,
      undefined,
      undefined,
      "dynamic-hierarchical",
    );
    const dyn1 = dynamicGraph.nodes.find((n) => n.id === "node_1")!;
    const dyn0 = dynamicGraph.nodes.find((n) => n.id === "node_0")!;
    expect(dyn1.position.x).toBe(40);
    expect(dyn0.position.x).toBe(260);

    // 2. Contiguous-Tape Override: node_0 at x=40, node_1 at x=260 (rigid creation order)
    const tapeGraph = computeFrameGraph(
      reversedFrame,
      undefined,
      undefined,
      "contiguous-tape",
    );
    const tape0 = tapeGraph.nodes.find((n) => n.id === "node_0")!;
    const tape1 = tapeGraph.nodes.find((n) => n.id === "node_1")!;
    expect(tape0.position.x).toBe(40);
    expect(tape1.position.x).toBe(260);
  });
});
