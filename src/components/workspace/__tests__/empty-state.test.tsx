import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { useExecutionStore } from "@/lib/store/execution-store";
import { EmptyState } from "../EmptyState";
import { VisualizerPanel } from "../VisualizerPanel";

describe("Execution-Aware EmptyState Component", () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  afterEach(() => {
    useExecutionStore.getState().reset();
    useExecutionStore.getState().setIsFloatingCodeOpen(true);
  });

  it('renders "idle" state copy by default', () => {
    const html = renderToString(<EmptyState statusOverride="idle" />);
    expect(html).toContain("Ready to Time-Travel?");
    expect(html).toContain(
      "Run your code, then hit Debug to step through execution.",
    );
  });

  it('renders "running" state copy when status is running', () => {
    const html = renderToString(<EmptyState statusOverride="running" />);
    expect(html).toContain("Running…");
    expect(html).toContain("Waiting on execution result.");
  });

  it('renders "accepted" state copy when status is accepted', () => {
    const html = renderToString(<EmptyState statusOverride="accepted" />);
    expect(html).toContain("Code Accepted");
    expect(html).toContain(
      "Your logic is flawless. Hit Debug to watch your optimal solution in action.",
    );
  });

  it('renders "wrong_answer" state copy and failing test case detail', () => {
    const html = renderToString(
      <EmptyState
        statusOverride="wrong_answer"
        executionResultOverride={{
          type: "EXECUTION_RESULT",
          frames: [],
          output: null,
          executionTimeMs: 12,
          batchValidation: {
            passedCount: 2,
            totalCount: 3,
            results: [
              {
                passed: true,
                input: [],
                expected: [],
                actual: [],
                executionTimeMs: 2,
              },
              {
                passed: false,
                input: [],
                expected: [],
                actual: [],
                executionTimeMs: 3,
              },
              {
                passed: true,
                input: [],
                expected: [],
                actual: [],
                executionTimeMs: 2,
              },
            ],
          },
        }}
      />,
    );
    expect(html).toContain("Wrong Answer");
    expect(html).toContain(
      "Test cases failed. Hit Debug to step to the exact failing frame.",
    );
    expect(html).toContain("Test 2 of 3");
  });

  it('renders "compile_error" and "syntax_error" states with error line info', () => {
    const htmlCompile = renderToString(
      <EmptyState
        statusOverride="compile_error"
        executionResultOverride={{
          type: "EXECUTION_RESULT",
          frames: [],
          output: null,
          executionTimeMs: 0,
          error: {
            type: "CompilationError",
            message: "Unexpected token",
            line: 42,
          },
        }}
      />,
    );
    expect(htmlCompile).toContain("Syntax Error");
    expect(htmlCompile).toContain(
      "visualize a typo. Fix your syntax before debugging logic.",
    );
    expect(htmlCompile).toContain("line 42");

    const htmlSyntax = renderToString(
      <EmptyState statusOverride="syntax_error" />,
    );
    expect(htmlSyntax).toContain("Syntax Error");
  });

  it('renders "runtime_error" state copy with crash line if available', () => {
    const html = renderToString(
      <EmptyState
        statusOverride="runtime_error"
        executionResultOverride={{
          type: "EXECUTION_RESULT",
          frames: [],
          output: null,
          executionTimeMs: 5,
          error: {
            type: "TypeError",
            message: "Cannot read properties of null",
            line: 18,
          },
        }}
      />,
    );
    expect(html).toContain("Runtime Crash");
    expect(html).toContain(
      "Execution threw an exception. Hit Debug to inspect state at the crash.",
    );
    expect(html).toContain("line 18");
  });
});

describe("VisualizerPanel Hard Gate", () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  afterEach(() => {
    useExecutionStore.getState().reset();
    useExecutionStore.getState().setIsFloatingCodeOpen(true);
  });

  it("gates canvas behind isDebugMode === false (aria-hidden and invisible)", () => {
    const html = renderToString(
      <VisualizerPanel isDebugModeOverride={false}>
        <div data-testid="mock-canvas">Canvas Active</div>
      </VisualizerPanel>,
    );

    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("invisible pointer-events-none opacity-0");
    expect(html).toContain("Ready to Time-Travel?");
  });

  it("un-gates canvas when isDebugMode === true and hides EmptyState", () => {
    const html = renderToString(
      <VisualizerPanel isDebugModeOverride={true}>
        <div data-testid="mock-canvas">Canvas Active</div>
      </VisualizerPanel>,
    );

    expect(html).toContain('aria-hidden="false"');
    expect(html).not.toContain("invisible pointer-events-none opacity-0");
    expect(html).not.toContain("Ready to Time-Travel?");
  });
});
