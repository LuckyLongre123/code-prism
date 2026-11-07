import { describe, expect, it } from "bun:test";
import { ExecutionTracker } from "../execution-tracker";

describe("ExecutionTracker: Compiler Variables Filtering & Breakpoint Yielding", () => {
  it("filters compiler-generated variables starting with _ from setVar and does not track them", () => {
    const tracker = new ExecutionTracker();
    tracker.init({}, {});

    // Call setVar with compiler variables (like _temp3)
    const tempVal = tracker.setVar("_temp3", 999, 10, true);
    expect(tempVal).toBe(999);

    const userVal = tracker.setVar("maxSum", 42, 10, true);
    expect(userVal).toBe(42);

    const frames = tracker.getFrames();
    const lastFrame = frames[frames.length - 1];

    // Variables in snapshot must NOT include _temp3
    expect(lastFrame.variables["_temp3"]).toBeUndefined();
    expect(lastFrame.variables["maxSum"]).toBe(42);
  });

  it("filters compiler variables starting with _ from inlineEvaluation", () => {
    const tracker = new ExecutionTracker();
    tracker.init({}, {});

    // Set a user variable with getters that include a compiler var
    tracker.setVar(
      "currentSum",
      15,
      12,
      false,
      [
        ["_temp1", () => 999],
        ["nums[i]", () => 5],
      ],
    );

    const frames = tracker.getFrames();
    const frame = frames.find((f) => f.line === 12);
    expect(frame).toBeDefined();
    expect(frame?.inlineEvaluation).toBeDefined();

    const inlineEval = frame!.inlineEvaluation!;
    expect(inlineEval.variables["_temp1"]).toBeUndefined();
    expect(inlineEval.variables["currentSum"]).toBe(15);
    expect(inlineEval.variables["nums[i]"]).toBe(5);
    expect(inlineEval.formattedText).not.toContain("_temp1");
  });

  it("yields frames strictly for active breakpoint lines when breakpoints are set", () => {
    const tracker = new ExecutionTracker([12]); // Only line 12 is a breakpoint
    tracker.init({}, {});

    // Steps on non-breakpoint lines (e.g. lines 6, 7, 8, 10)
    tracker.line(6);
    tracker.setVar("maxSum", 0, 6, true);
    tracker.line(7);
    tracker.setVar("cur", 0, 7, true);
    tracker.line(10);
    tracker.setVar("cur", 5, 10, false);

    // Step on breakpoint line 12
    tracker.line(12);
    tracker.setVar("maxSum", 5, 12, false);

    // Another non-breakpoint line
    tracker.line(14);
    tracker.setVar("cur", 10, 14, false);

    // Another hit of breakpoint line 12
    tracker.line(12);
    tracker.setVar("maxSum", 10, 12, false);

    const frames = tracker.getFrames();
    // All frames must have line === 12
    expect(frames.length).toBe(2);
    for (const frame of frames) {
      expect(frame.line).toBe(12);
    }
  });
});

