import { describe, it, expect } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { ExecutionResultCard } from "../ExecutionResultCard";
import { ProblemDef, Frame } from "@/types";
import { ExecuteResponse } from "@/lib/worker/executor.worker";
import { useExecutionStore } from "@/lib/store/execution-store";

const dummyProblem: ProblemDef = {
  id: "linked-list-cycle",
  title: "Linked List Cycle",
  difficulty: "Easy",
  category: "Linked List",
  dataStructureCategory: "LinkedList",
  visualizerType: "linked-list",
  description: "Test",
  examples: [],
  constraints: [],
  starterCode: "function hasCycle(head) {}",
  testCases: [
    {
      id: "tc-1",
      name: "Case 1",
      input: { list: [3, 2, 0, -4], pos: 1 },
      expected: true,
    },
  ],
  buildInput: () => ({ type: "explicit", head: null }),
  validate: () => ({ passed: true }),
};

describe("Error UX, Stdout & Jump to Crash Frame (ERR-02, ERR-03, ERR-04, D-21, D-27)", () => {
  it("renders Stdout section with Copy Stdout button when testResult has stdout lines (D-21)", () => {
    const payload: ExecuteResponse = {
      type: "EXECUTION_RESULT",
      error: null,
      executionTimeMs: 12,
      output: true,
      stdout: ["Pointer curr at val 3", "Loop step 1 completed"],
      validation: { passed: true },
      frames: [],
    };

    const html = renderToString(
      <ExecutionResultCard
        result={payload}
        problemDef={dummyProblem}
        activeTestCaseIndex={0}
      />,
    );

    expect(html).toContain("Stdout");
    expect(html).toContain("Copy Stdout");
    expect(html).toContain("Pointer curr at val 3");
    expect(html).toContain("Loop step 1 completed");
  });

  it("renders subtle italic debug hint on Wrong Answer or Time Limit Exceeded (D-27)", () => {
    // 1. Wrong Answer
    const waPayload: ExecuteResponse = {
      type: "EXECUTION_RESULT",
      error: null,
      executionTimeMs: 15,
      output: false,
      validation: { passed: false, message: "Expected true, received false" },
      frames: [],
    };

    const waHtml = renderToString(
      <ExecutionResultCard
        result={waPayload}
        problemDef={dummyProblem}
        activeTestCaseIndex={0}
      />,
    );

    expect(waHtml).toContain(
      "💡 Tip: Step through the time-travel visualizer above to see exactly where your logic broke.",
    );
    expect(waHtml).toContain("italic");
    // Ensure it is NOT a button
    expect(waHtml).not.toContain("<button>💡 Tip");

    // 2. Time Limit Exceeded
    const tlePayload: ExecuteResponse = {
      type: "EXECUTION_RESULT",
      output: null,
      executionTimeMs: 2000,
      error: {
        type: "TimeLimitExceeded",
        message:
          "Time Limit Exceeded: Execution exceeded 10,000,000 operations.",
      },
      frames: [],
    };

    const tleHtml = renderToString(
      <ExecutionResultCard
        result={tlePayload}
        problemDef={dummyProblem}
        activeTestCaseIndex={0}
      />,
    );

    expect(tleHtml).toContain(
      "💡 Tip: Step through the time-travel visualizer above to see exactly where your logic broke.",
    );
  });

  it("provides Jump to Crash Frame button on Runtime Error and navigates to error step (ERR-03, ERR-04)", () => {
    const errorFrame: Frame = {
      step: 3,
      line: 7,
      event: "error",
      nodes: {
        node_0: { id: "node_0", value: 1, nextId: null },
      },
      pointers: { curr: "node_0" },
      variables: {},
      error: {
        message:
          "Null Pointer Dereference: Tried to read property of null on line 7",
        line: 7,
      },
    };

    const rePayload: ExecuteResponse = {
      type: "EXECUTION_RESULT",
      output: null,
      executionTimeMs: 5,
      error: {
        type: "TypeError",
        message: "Cannot read properties of null (reading 'next')",
        line: 7,
      },
      frames: [
        {
          step: 0,
          line: 1,
          event: "line",
          nodes: {},
          pointers: {},
          variables: {},
        },
        {
          step: 1,
          line: 2,
          event: "line",
          nodes: {},
          pointers: {},
          variables: {},
        },
        {
          step: 2,
          line: 5,
          event: "line",
          nodes: {},
          pointers: {},
          variables: {},
        },
        errorFrame,
      ],
    };

    const html = renderToString(
      <ExecutionResultCard
        result={rePayload}
        problemDef={dummyProblem}
        activeTestCaseIndex={0}
      />,
    );

    expect(html).toContain("Jump to Crash Frame");
  });

  it("clicking Jump to Crash Frame in store updates currentStep to crash frame index and sets focusedNodeId (ERR-04)", () => {
    const store = useExecutionStore.getState();
    const errorFrame: Frame = {
      step: 4,
      line: 8,
      event: "error",
      nodes: {
        node_1: { id: "node_1", value: 42, nextId: null },
      },
      pointers: { curr: "node_1" },
      variables: {},
      error: {
        message: "Crash on line 8",
        line: 8,
      },
    };

    const frames: Frame[] = [
      {
        step: 0,
        line: 1,
        event: "line",
        nodes: {},
        pointers: {},
        variables: {},
      },
      {
        step: 1,
        line: 2,
        event: "line",
        nodes: {},
        pointers: {},
        variables: {},
      },
      {
        step: 2,
        line: 3,
        event: "line",
        nodes: {},
        pointers: {},
        variables: {},
      },
      {
        step: 3,
        line: 4,
        event: "line",
        nodes: {},
        pointers: {},
        variables: {},
      },
      errorFrame,
    ];

    store.setExecutionResult({
      type: "EXECUTION_RESULT",
      output: null,
      executionTimeMs: 10,
      frames,
      error: { type: "RuntimeError", message: "Crash on line 8", line: 8 },
    });

    expect(useExecutionStore.getState().frames.length).toBe(5);

    // Call jumpToCrashFrame
    store.jumpToCrashFrame();

    const updated = useExecutionStore.getState();
    expect(updated.currentStep).toBe(4);
    expect(updated.isPlaying).toBe(false);
    expect(updated.focusedNodeId).toBe("node_1");
  });
});
