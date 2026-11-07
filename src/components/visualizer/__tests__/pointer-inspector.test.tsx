import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { computePointerHistory, PointerInspector } from "../PointerInspector";
import { useExecutionStore } from "@/lib/store/execution-store";
import { Frame } from "@/types";

describe("Dedicated Pointer Inspector (computePointerHistory & Store Management)", () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  afterEach(() => {
    useExecutionStore.getState().reset();
  });

  const dummyFrames: Frame[] = [
    {
      step: 0,
      line: 1,
      event: "init",
      nodes: {
        node_0: { id: "node_0", value: 1, nextId: "node_1" },
        node_1: { id: "node_1", value: 2, nextId: "node_2" },
        node_2: { id: "node_2", value: 3, nextId: null },
      },
      pointers: { head: "node_0" },
      variables: {},
    },
    {
      step: 1,
      line: 14,
      event: "pointer",
      nodes: {
        node_0: { id: "node_0", value: 1, nextId: "node_1" },
        node_1: { id: "node_1", value: 2, nextId: "node_2" },
        node_2: { id: "node_2", value: 3, nextId: null },
      },
      pointers: { head: "node_0", mid: "node_0" },
      variables: {},
    },
    {
      step: 2,
      line: 15,
      event: "line",
      nodes: {
        node_0: { id: "node_0", value: 1, nextId: "node_1" },
        node_1: { id: "node_1", value: 2, nextId: "node_2" },
        node_2: { id: "node_2", value: 3, nextId: null },
      },
      pointers: { head: "node_0", mid: "node_0" },
      variables: {},
    },
    {
      step: 3,
      line: 22,
      event: "pointer",
      nodes: {
        node_0: { id: "node_0", value: 1, nextId: "node_1" },
        node_1: { id: "node_1", value: 2, nextId: "node_2" },
        node_2: { id: "node_2", value: 3, nextId: null },
      },
      pointers: { head: "node_0", mid: "node_1" },
      variables: {},
    },
    {
      step: 4,
      line: 25,
      event: "pointer",
      nodes: {
        node_0: { id: "node_0", value: 1, nextId: "node_1" },
        node_1: { id: "node_1", value: 2, nextId: "node_2" },
        node_2: { id: "node_2", value: 3, nextId: null },
      },
      pointers: { head: "node_0", mid: null },
      variables: {},
    },
  ];

  it("accurately computes initial assignment history at step 1", () => {
    const history = computePointerHistory("mid", dummyFrames, 1);
    expect(history).not.toBeNull();
    expect(history?.currentTargetId).toBe("node_0");
    expect(history?.currentNode?.value).toBe(1);
    expect(history?.lastReassignedStep).toBe(1);
    expect(history?.lastReassignedLine).toBe(14);
    expect(history?.previousTargetId).toBeNull();
  });

  it("preserves last reassignment step and line when stepping through unchanged lines", () => {
    // At step 2, mid was still assigned at step 1 (line 14)
    const history = computePointerHistory("mid", dummyFrames, 2);
    expect(history).not.toBeNull();
    expect(history?.currentTargetId).toBe("node_0");
    expect(history?.lastReassignedStep).toBe(1);
    expect(history?.lastReassignedLine).toBe(14);
  });

  it("tracks reassignment to a new node and captures previous node in history", () => {
    // At step 3, mid reassigned to node_1 (line 22)
    const history = computePointerHistory("mid", dummyFrames, 3);
    expect(history).not.toBeNull();
    expect(history?.currentTargetId).toBe("node_1");
    expect(history?.currentNode?.value).toBe(2);
    expect(history?.lastReassignedStep).toBe(3);
    expect(history?.lastReassignedLine).toBe(22);
    expect(history?.previousTargetId).toBe("node_0");
    expect(history?.previousNode?.value).toBe(1);
  });

  it("tracks reassignment to null with previous node value", () => {
    // At step 4, mid reassigned to null (line 25)
    const history = computePointerHistory("mid", dummyFrames, 4);
    expect(history).not.toBeNull();
    expect(history?.currentTargetId).toBeNull();
    expect(history?.currentNode).toBeNull();
    expect(history?.lastReassignedStep).toBe(4);
    expect(history?.lastReassignedLine).toBe(25);
    expect(history?.previousTargetId).toBe("node_1");
    expect(history?.previousNode?.value).toBe(2);
  });

  it("handles case-insensitive pointer name lookups", () => {
    const history = computePointerHistory("MID", dummyFrames, 3);
    expect(history).not.toBeNull();
    expect(history?.currentTargetId).toBe("node_1");
    expect(history?.currentNode?.value).toBe(2);
  });

  it("guarantees mutual exclusivity between inspectedPointerName and inspectedNodeId", () => {
    const store = useExecutionStore.getState();
    expect(store.inspectedNodeId).toBeNull();
    expect(store.inspectedPointerName).toBeNull();

    // 1. Open pointer inspector
    store.setInspectedPointerName("MIDPOINT");
    expect(useExecutionStore.getState().inspectedPointerName).toBe("MIDPOINT");
    expect(useExecutionStore.getState().inspectedNodeId).toBeNull();

    // 2. Open node inspector -> automatically closes pointer inspector to avoid awkward overlap
    store.setInspectedNodeId("node_0");
    expect(useExecutionStore.getState().inspectedNodeId).toBe("node_0");
    expect(useExecutionStore.getState().inspectedPointerName).toBeNull();

    // 3. Open pointer inspector again -> automatically closes node inspector
    store.setInspectedPointerName("SLOW");
    expect(useExecutionStore.getState().inspectedPointerName).toBe("SLOW");
    expect(useExecutionStore.getState().inspectedNodeId).toBeNull();

    // 4. Closing pointer inspector leaves node inspector null
    store.setInspectedPointerName(null);
    expect(useExecutionStore.getState().inspectedPointerName).toBeNull();
    expect(useExecutionStore.getState().inspectedNodeId).toBeNull();
  });

  it("resets inspectedPointerName on stopDebugging and reset", () => {
    useExecutionStore.getState().setInspectedPointerName("FAST");
    expect(useExecutionStore.getState().inspectedPointerName).toBe("FAST");

    useExecutionStore.getState().stopDebugging();
    expect(useExecutionStore.getState().inspectedPointerName).toBeNull();

    useExecutionStore.getState().setInspectedPointerName("FAST");
    useExecutionStore.getState().reset();
    expect(useExecutionStore.getState().inspectedPointerName).toBeNull();
  });

  it("renders PointerInspector with JetBrains/Tokyo Night styling, targets, and reassignments", () => {
    const html = renderToString(
      <PointerInspector
        pointerName="mid"
        frames={dummyFrames}
        currentStep={3}
      />,
    );
    expect(html).toContain("Pointer: MID");
    expect(html).toContain("Stack Var");
    expect(html).toContain("Target: Node(Value: 2)");
    expect(html).toContain("Line 22");
    expect(html).toContain("Step 3");
    expect(html).toContain("Previously: Node(Value: 1)");
  });

  it("renders distinct null badge when pointer target is null", () => {
    const html = renderToString(
      <PointerInspector
        pointerName="mid"
        frames={dummyFrames}
        currentStep={4}
      />,
    );
    expect(html).toContain("Pointer: MID");
    expect(html).toContain("null");
    expect(html).toContain("Line 25");
    expect(html).toContain("Step 4");
  });
});
