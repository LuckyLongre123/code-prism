import { describe, it, expect } from "bun:test";
import { computeFrameGraph } from "../frame-layout";
import { Frame, ProblemDef } from "@/types";

describe("Edge Animations & Mutation Highlights (VIZ-07, VIZ-08, D-09, D-10)", () => {
  const dummyProblem: ProblemDef = {
    id: "test-cycle",
    title: "Test",
    difficulty: "Easy",
    category: "Linked List",
    dataStructureCategory: "LinkedList",
    visualizerType: "linked-list",
    description: "",
    examples: [],
    constraints: [],
    starterCode: "",
    testCases: [],
    buildInput: () => ({ type: "explicit", head: null }),
    validate: () => ({ passed: true }),
  };

  it("highlights mutated edge with emerald color #10B981 and 3.5px stroke width (VIZ-07)", () => {
    const frame: Frame = {
      step: 2,
      line: 4,
      event: "mutation",
      nodes: {
        node_0: { id: "node_0", value: 1, nextId: "node_2" },
        node_1: { id: "node_1", value: 2, nextId: null, isOrphaned: true },
        node_2: { id: "node_2", value: 3, nextId: null },
      },
      pointers: { curr: "node_0" },
      variables: {},
      mutatedEdge: {
        sourceId: "node_0",
        property: "next",
        oldTargetId: "node_1",
        newTargetId: "node_2",
      },
    };

    const { edges } = computeFrameGraph(frame, dummyProblem);
    const mutatedEdge = edges.find(
      (e) => e.source === "node_0" && e.target === "node_2",
    );

    expect(mutatedEdge).toBeDefined();
    expect(mutatedEdge!.style?.stroke).toBe("#10B981");
    expect(mutatedEdge!.style?.strokeWidth).toBe(3.5);
    expect(mutatedEdge!.className).toContain("edge-mutated-flash");
  });

  it("animates traversed edges with forward marching dashes in pointer accent color (VIZ-08)", () => {
    // Current step: fast pointer advanced from node_0 to node_1
    const frame: Frame = {
      step: 3,
      line: 5,
      event: "pointer",
      nodes: {
        node_0: { id: "node_0", value: 1, nextId: "node_1" },
        node_1: { id: "node_1", value: 2, nextId: null },
      },
      pointers: { fast: "node_1" },
      variables: {},
      message: "fast pointer moved to node_1",
    };

    const prevFrame: Frame = {
      step: 2,
      line: 4,
      event: "line",
      nodes: {
        node_0: { id: "node_0", value: 1, nextId: "node_1" },
        node_1: { id: "node_1", value: 2, nextId: null },
      },
      pointers: { fast: "node_0" },
      variables: {},
    };

    const { edges } = computeFrameGraph(frame, dummyProblem, prevFrame);
    const traversedEdge = edges.find(
      (e) => e.source === "node_0" && e.target === "node_1",
    );

    expect(traversedEdge).toBeDefined();
    expect(traversedEdge!.className).toContain("edge-traversed-dash");
    expect(traversedEdge!.style?.strokeDasharray).toBe("6 4");
  });
});
