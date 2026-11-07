import { describe, it, expect } from "bun:test";
import { VisualizerFactory } from "../VisualizerFactory";
import { ProblemDef } from "@/types";

describe("Universal VisualizerFactory Routing", () => {
  const baseProblem: ProblemDef = {
    id: "test-problem",
    title: "Test Problem",
    difficulty: "Easy",
    category: "Array" as any,
    dataStructureCategory: "Array",
    visualizerType: "linked-list",
    description: "test",
    examples: [],
    constraints: [],
    starterCode: "",
    testCases: [],
    buildInput: () => ({ type: "explicit", head: null }),
    validate: () => ({ passed: true }),
  };

  it("routes to linked-list when type is linked-list", () => {
    const problem = {
      ...baseProblem,
      engineConfig: {
        visualizerInstructions: { type: "linked-list" },
      },
    } as any;

    const element = VisualizerFactory({ problem });
    expect(element).toBeDefined();
    expect(element.type.name).toBe("LinkedListVisualizer");
  });

  it("routes to 1d-array when type is 1d-array", () => {
    const problem = {
      ...baseProblem,
      engineConfig: {
        visualizerInstructions: { type: "1d-array" },
      },
    } as any;

    const element = VisualizerFactory({ problem });
    expect(element).toBeDefined();
    expect(element.type.name).toBe("ArrayVisualizer");
  });

  it("routes to binary-tree when type is binary-tree", () => {
    const problem = {
      ...baseProblem,
      engineConfig: {
        visualizerInstructions: { type: "binary-tree" },
      },
    } as any;

    const element = VisualizerFactory({ problem });
    expect(element).toBeDefined();
    expect(element.type.name).toBe("TreeVisualizer");
  });

  it("routes to array-1d and 1d-array when type is array-1d", () => {
    const problem = {
      ...baseProblem,
      visualizerConfig: { type: "array-1d" },
    } as any;

    const element = VisualizerFactory({ problem });
    expect(element).toBeDefined();
    expect(element.type.name).toBe("ArrayVisualizer");
  });

  it("routes to tree-hierarchy when type is tree-hierarchy", () => {
    const problem = {
      ...baseProblem,
      visualizerConfig: { type: "tree-hierarchy" },
    } as any;

    const element = VisualizerFactory({ problem });
    expect(element).toBeDefined();
    expect(element.type.name).toBe("TreeVisualizer");
  });

  it("routes to implicit-graph when type is implicit-graph", () => {
    const problem = {
      ...baseProblem,
      visualizerConfig: { type: "implicit-graph" },
    } as any;

    const element = VisualizerFactory({ problem });
    expect(element).toBeDefined();
    expect(element.type.name).toBe("ImplicitGraphVisualizer");
  });

  it("routes to CodeOnlyVisualizer for code-only, matrix-2d, graph-network, or stack-recursion", () => {
    const pMatrix = {
      ...baseProblem,
      visualizerConfig: { type: "matrix-2d" },
    } as any;
    expect(VisualizerFactory({ problem: pMatrix }).type.name).toBe(
      "CodeOnlyVisualizer",
    );

    const pGraph = {
      ...baseProblem,
      visualizerConfig: { type: "graph-network" },
    } as any;
    expect(VisualizerFactory({ problem: pGraph }).type.name).toBe(
      "CodeOnlyVisualizer",
    );

    const pStack = {
      ...baseProblem,
      visualizerConfig: { type: "stack-recursion" },
    } as any;
    expect(VisualizerFactory({ problem: pStack }).type.name).toBe(
      "CodeOnlyVisualizer",
    );

    const pCode = {
      ...baseProblem,
      visualizerConfig: { type: "code-only" },
    } as any;
    expect(VisualizerFactory({ problem: pCode }).type.name).toBe(
      "CodeOnlyVisualizer",
    );
  });
});
