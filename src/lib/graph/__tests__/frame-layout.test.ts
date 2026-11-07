import { describe, it, expect } from "bun:test";
import {
  computeFrameGraph,
  getActiveNodeId,
  getCanonicalNodeOrder,
} from "../frame-layout";
import { Frame } from "@/types";

describe("Frame Graph Derivation Engine (computeFrameGraph)", () => {
  it("returns empty graph or fallback for empty/undefined frame", () => {
    const result = computeFrameGraph(undefined);
    expect(result.nodes).toEqual([]);
    expect(result.edges).toEqual([]);
  });

  it("computes linear linked list nodes and edges from Frame snapshot", () => {
    const frame: Frame = {
      step: 0,
      line: 1,
      event: "init",
      nodes: {
        node_0: { id: "node_0", value: 10, nextId: "node_1" },
        node_1: { id: "node_1", value: 20, nextId: "node_2" },
        node_2: { id: "node_2", value: 30, nextId: null },
      },
      pointers: {
        head: "node_0",
        curr: "node_1",
      },
      variables: {},
      message: "Initialized list",
    };

    const graph = computeFrameGraph(frame);

    // 3 list nodes + 1 null node
    expect(graph.nodes).toHaveLength(4);

    // Node 0 checks
    const node0 = graph.nodes.find((n) => n.id === "node_0");
    expect(node0).toBeDefined();
    expect(node0?.data.val).toBe(10);
    expect(node0?.data.pointers).toContain("head");

    // Node 1 checks
    const node1 = graph.nodes.find((n) => n.id === "node_1");
    expect(node1).toBeDefined();
    expect(node1?.data.val).toBe(20);
    expect(node1?.data.pointers).toContain("curr");

    // Node 2 checks
    const node2 = graph.nodes.find((n) => n.id === "node_2");
    expect(node2).toBeDefined();
    expect(node2?.data.val).toBe(30);

    // Null node check
    const nullNode = graph.nodes.find((n) => n.id === "node-null");
    expect(nullNode).toBeDefined();
    expect(nullNode?.data.isNull).toBe(true);

    // Edge checks: e-node_0-node_1, e-node_1-node_2, e-node_2-node-null
    expect(graph.edges).toHaveLength(3);
    const edgeToNull = graph.edges.find((e) => e.target === "node-null");
    expect(edgeToNull?.source).toBe("node_2");
  });

  it("detects cyclic edges and routes them with cycleEdge type", () => {
    const frame: Frame = {
      step: 3,
      line: 5,
      event: "line",
      nodes: {
        node_0: { id: "node_0", value: 1, nextId: "node_1" },
        node_1: { id: "node_1", value: 2, nextId: "node_2" },
        node_2: { id: "node_2", value: 3, nextId: "node_0" }, // cycle back to node_0
      },
      pointers: {
        head: "node_0",
        fast: "node_2",
        slow: "node_1",
      },
      variables: {},
    };

    const graph = computeFrameGraph(frame);

    // In a cycle, there is no terminal null node
    expect(graph.nodes.some((n) => n.id === "node-null")).toBe(false);

    // Find cycle edge
    const cycleEdge = graph.edges.find((e) => e.type === "cycleEdge");
    expect(cycleEdge).toBeDefined();
    expect(cycleEdge?.source).toBe("node_2");
    expect(cycleEdge?.target).toBe("node_0");
  });

  it("identifies and tags the active node with glow styles", () => {
    const frame: Frame = {
      step: 2,
      line: 4,
      event: "pointer",
      nodes: {
        node_0: { id: "node_0", value: 1, nextId: "node_1" },
        node_1: { id: "node_1", value: 2, nextId: null },
      },
      pointers: {
        head: "node_0",
        fast: "node_1",
      },
      variables: {},
      message: "Pointer fast moved to node_1",
    };

    const activeNodeId = getActiveNodeId(frame);
    expect(activeNodeId).toBe("node_1");

    const graph = computeFrameGraph(frame);
    const activeNode = graph.nodes.find((n) => n.id === activeNodeId);
    expect(activeNode?.data.isActive).toBe(true);
    expect(activeNode?.data.activePointerColor).toBeDefined();
  });

  it("handles empty linked list (head is null)", () => {
    const frame: Frame = {
      step: 0,
      line: 1,
      event: "init",
      nodes: {},
      pointers: { head: null },
      variables: {},
    };

    const graph = computeFrameGraph(frame);
    expect(graph.nodes).toHaveLength(1);
    expect(graph.nodes[0].id).toBe("node-null");
    expect(graph.nodes[0].data.pointers).toContain("head");
    expect(graph.edges).toHaveLength(0);
  });

  describe("Horizontal Layout Stability & Vertical Y Pinning (Fix: Layout Mutations)", () => {
    it("maintains canonical horizontal node sequence even when pointers are reversed", () => {
      // Step during reverseList: node_0.next = null, node_1.next = node_0, node_2.next = null
      const reversedNodeMap = {
        node_0: { id: "node_0", value: 1, nextId: null },
        node_1: { id: "node_1", value: 2, nextId: "node_0" },
        node_2: { id: "node_2", value: 3, nextId: null },
      };

      const ordered = getCanonicalNodeOrder(reversedNodeMap);
      expect(ordered.map((n) => n.id)).toEqual(["node_0", "node_1", "node_2"]);
    });

    it("correctly prepends dummy node before node_0", () => {
      const withDummy = {
        node_0: { id: "node_0", value: 10, nextId: "node_1" },
        node_1: { id: "node_1", value: 20, nextId: null },
        dummy: { id: "dummy", value: 0, nextId: "node_0" },
      };

      const ordered = getCanonicalNodeOrder(withDummy);
      expect(ordered.map((n) => n.id)).toEqual(["dummy", "node_0", "node_1"]);
    });

    it("pins ALL linked list nodes strictly to y = 80 during pointer mutations and reversals", () => {
      // Reverse list mid-execution step:
      // node_0.next is now null
      // node_1.next is now node_0
      // node_2.next is node_3
      // node_3.next is null
      const frame: Frame = {
        step: 4,
        line: 8,
        event: "mutation",
        nodes: {
          node_0: { id: "node_0", value: 1, nextId: null },
          node_1: { id: "node_1", value: 2, nextId: "node_0" },
          node_2: { id: "node_2", value: 3, nextId: "node_3" },
          node_3: { id: "node_3", value: 4, nextId: null },
        },
        pointers: {
          prev: "node_1",
          curr: "node_2",
          head: "node_0",
        },
        variables: {},
        mutatedEdge: {
          sourceId: "node_1",
          property: "next",
          oldTargetId: null,
          newTargetId: "node_0",
        },
      };

      const graph = computeFrameGraph(frame, {
        visualizerConfig: {
          layoutInstruction: { algorithm: "contiguous-tape" },
        },
      } as any);

      // Verify all list nodes are present
      const listNodes = graph.nodes.filter((n) => !n.data.isNull);
      expect(listNodes).toHaveLength(4);

      // 1. Strict Y Pinning: All list nodes MUST be at y = 80 (rankdir: 'LR')
      for (const node of listNodes) {
        expect(node.position.y).toBe(80);
      }

      // 2. Strict Linear Sequence: Sequential X spacing without jumping or vertical towers
      const n0 = listNodes.find((n) => n.id === "node_0")!;
      const n1 = listNodes.find((n) => n.id === "node_1")!;
      const n2 = listNodes.find((n) => n.id === "node_2")!;
      const n3 = listNodes.find((n) => n.id === "node_3")!;

      expect(n0.position.x).toBe(40);
      expect(n1.position.x).toBe(260);
      expect(n2.position.x).toBe(480);
      expect(n3.position.x).toBe(700);

      // 3. Zero Vertical Towers: No two list nodes share the same X coordinate
      const xPositions = listNodes.map((n) => n.position.x);
      const uniqueX = new Set(xPositions);
      expect(uniqueX.size).toBe(listNodes.length);

      // 4. Reversed edge (node_1 -> node_0) routes underneath via cycleEdge with bottom handles
      const reversedEdge = graph.edges.find(
        (e) => e.source === "node_1" && e.target === "node_0",
      );
      expect(reversedEdge).toBeDefined();
      expect(reversedEdge?.type).toBe("cycleEdge");
      expect(reversedEdge?.sourceHandle).toBe("source-bottom");
      expect(reversedEdge?.targetHandle).toBe("target-bottom");

      // 5. Forward edge (node_2 -> node_3) routes horizontally via smoothstep with right/left handles
      const forwardEdge = graph.edges.find(
        (e) => e.source === "node_2" && e.target === "node_3",
      );
      expect(forwardEdge).toBeDefined();
      expect(forwardEdge?.type).toBe("smoothstep");
      expect(forwardEdge?.sourceHandle).toBe("source-right");
      expect(forwardEdge?.targetHandle).toBe("target-left");

      // 6. Terminal null collision avoidance:
      // node_0.next === null, but slot at x = 260 is occupied by node_1,
      // so node_0's null is placed directly beneath at (40, 190) with source-bottom -> target-top
      const n0Null = graph.nodes.find((n) => n.id === "node-null-node_0");
      expect(n0Null).toBeDefined();
      expect(n0Null?.position.x).toBe(40);
      expect(n0Null?.position.y).toBe(190);

      const n0NullEdge = graph.edges.find(
        (e) => e.target === "node-null-node_0",
      );
      expect(n0NullEdge?.source).toBe("node_0");
      expect(n0NullEdge?.sourceHandle).toBe("source-bottom");
      expect(n0NullEdge?.targetHandle).toBe("target-top");

      // node_3.next === null, and slot at x = 920 is free,
      // so node_3's null is placed horizontally to the right at (920, 80)
      const n3Null = graph.nodes.find((n) => n.id === "node-null");
      expect(n3Null).toBeDefined();
      expect(n3Null?.position.x).toBe(920);
      expect(n3Null?.position.y).toBe(80);

      const n3NullEdge = graph.edges.find((e) => e.target === "node-null");
      expect(n3NullEdge?.source).toBe("node_3");
      expect(n3NullEdge?.sourceHandle).toBe("source-right");
      expect(n3NullEdge?.targetHandle).toBe("target-left");
    });
  });
});
