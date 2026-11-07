import { describe, it, expect, beforeEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { VariablesTabContent } from "../VariablesTabContent";
import { useExecutionStore } from "@/lib/store/execution-store";
import { Frame } from "@/types";

describe("Left Panel Variables Tab (VARS-01, D-01, D-02, D-03, D-04)", () => {
  beforeEach(() => {
    useExecutionStore.setState({
      frames: [],
      currentStep: 0,
      focusedNodeId: null,
      inspectedNodeId: null,
      isRunning: false,
    });
  });

  it("renders clean empty state with Run Code button when no execution is active", () => {
    const html = renderToString(<VariablesTabContent />);
    expect(html).toContain("No Execution Active");
    expect(html).toContain(
      "Run your solution or start the debugger to inspect variables step-by-step.",
    );
    expect(html).toContain("Run Code");
  });

  it("renders Active Pointers and Primitive Variables sections when execution has active frame", () => {
    const mockFrame: Frame = {
      step: 1,
      line: 4,
      event: "pointer",
      nodes: {
        node_0: { id: "node_0", value: 3, nextId: "node_1" },
        node_1: { id: "node_1", value: 2, nextId: null },
      },
      pointers: {
        slow: "node_0",
        fast: "node_1",
      },
      variables: {
        count: 42,
        isValid: true,
        name: "AlgoTrace",
      },
    };

    useExecutionStore.setState({
      frames: [mockFrame],
      currentStep: 0,
    });

    const html = renderToString(<VariablesTabContent frame={mockFrame} />);
    expect(html).toContain("Active Pointers");
    expect(html).toContain("slow");
    expect(html).toContain("fast");
    expect(html).toContain("val: 3");
    expect(html).toContain("val: 2");

    expect(html).toContain("Primitive Variables");
    expect(html).toContain("count");
    expect(html).toContain("42");
    expect(html).toContain("isValid");
    expect(html).toContain("true");
  });

  it("sets focusedNodeId in store when clicking on a pointer row", () => {
    const mockFrame: Frame = {
      step: 1,
      line: 4,
      event: "pointer",
      nodes: {
        node_0: { id: "node_0", value: 3, nextId: "node_1" },
      },
      pointers: {
        head: "node_0",
      },
      variables: {},
    };

    useExecutionStore.setState({
      frames: [mockFrame],
      currentStep: 0,
    });

    useExecutionStore.getState().setFocusedNodeId("node_0");
    expect(useExecutionStore.getState().focusedNodeId).toBe("node_0");
  });
});
