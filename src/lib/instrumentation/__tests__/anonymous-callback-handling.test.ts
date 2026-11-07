import { describe, expect, it } from "bun:test";
import { transformUserCode } from "../babel-transformer";
import { ExecutionTracker } from "../../tracker/execution-tracker";

describe("Anonymous Callbacks in Higher-Order Array Methods (AST Tracker)", () => {
  it("treats simple one-liner reduce callback as an atomic step without line 1 freezing", () => {
    const code = `function pivotIndex(nums: number[]): number {
    const totalSum = nums.reduce((acc, num) => acc + num, 0);
    let leftSum = 0;
    for (let i = 0; i < nums.length; i++) {
        if (leftSum === totalSum - leftSum - nums[i]) {
            return i;
        }
        leftSum += nums[i];
    }
    return -1;
}`;

    const transformed = transformUserCode(code, "pivotIndex", "typescript");

    // The reduce callback should not have pushScope or returnVal injected
    expect(transformed).not.toContain('pushScope("<anonymous>")');
    expect(transformed).not.toContain("returnVal(acc + num");

    // Execute through ExecutionTracker
    const tracker = new ExecutionTracker();
    const runner = eval(transformed);
    const result = runner([[1, 7, 3, 6, 5, 6]], tracker);

    expect(result).toBe(3);

    // Ensure no frames point to line 1 (the function header or nonexistent line)
    const frames = tracker.getFrames();
    const line1Frames = frames.filter((f) => f.line === 1);
    expect(line1Frames.length).toBe(0);

    // First frame should be at line 2 (entry/nums parameter)
    expect(frames[0].line).toBe(2);

    // Second frame should be at line 3 (leftSum set to 0), with totalSum already computed as 28
    expect(frames[1].line).toBe(3);
    expect(frames[1].variables.totalSum).toBe(28);

    // Next frames should step through the for loop at lines 4, 8, etc.
    const loopLines = frames.map((f) => f.line);
    expect(loopLines).toContain(4);
    expect(loopLines).toContain(8);
    expect(loopLines).toContain(6); // Return line
  });

  it("skips simple callbacks in map, filter, sort, and forEach", () => {
    const code = `function transformArrays(nums: number[]): any {
    const doubled = nums.map(x => x * 2);
    const positive = nums.filter(x => x > 0);
    const sorted = [...nums].sort((a, b) => a - b);
    let total = 0;
    nums.forEach(x => { total += x; });
    return { doubled, positive, sorted, total };
}`;

    const transformed = transformUserCode(
      code,
      "transformArrays",
      "typescript",
    );

    expect(transformed).not.toContain('pushScope("<anonymous>")');
    expect(transformed).not.toContain('pushScope("callback');

    const tracker = new ExecutionTracker();
    const runner = eval(transformed);
    const result = runner([[-2, 5, 1, -1, 3]], tracker);

    expect(result.doubled).toEqual([-4, 10, 2, -2, 6]);
    expect(result.positive).toEqual([5, 1, 3]);
    expect(result.sorted).toEqual([-2, -1, 1, 3, 5]);
    expect(result.total).toBe(6);

    // No frames emitted on line 1
    const frames = tracker.getFrames();
    const line1Frames = frames.filter((f) => f.line === 1);
    expect(line1Frames.length).toBe(0);
  });

  it("instruments multi-line callbacks with callback(method) name and authentic line numbers", () => {
    const code = `function customReduce(nums: number[]): number {
    const total = nums.reduce((acc, num) => {
        const nextVal = acc + num;
        return nextVal;
    }, 0);
    return total;
}`;

    const transformed = transformUserCode(code, "customReduce", "typescript");

    // Should name the callback according to the callee method
    expect(transformed).toContain('pushScope("callback(reduce)")');
    expect(transformed).toContain('pushFrame("callback(reduce)")');

    const tracker = new ExecutionTracker();
    const runner = eval(transformed);
    const result = runner([[1, 2, 3]], tracker);

    expect(result).toBe(6);

    // Call stack for frames inside the callback should contain callback(reduce)
    const frames = tracker.getFrames();
    const callbackFrames = frames.filter((f) =>
      f.callStack?.some((cs) => cs.name === "callback(reduce)"),
    );
    expect(callbackFrames.length).toBeGreaterThan(0);

    // The return statement inside the callback is on line 4, NOT line 1
    const callbackReturnFrames = callbackFrames.filter((f) => f.line === 4);
    expect(callbackReturnFrames.length).toBe(3); // Called 3 times for 3 elements
  });

  it("correctly preserves TypeScript types stripping on callbacks", () => {
    const code = `function typedCallback(nums: number[]): number {
    const res = nums.reduce((acc: number, val: number): number => acc + val, 0);
    return res;
}`;

    const transformed = transformUserCode(code, "typedCallback", "typescript");
    // Ensure TypeScript annotations are completely stripped
    expect(transformed).not.toContain(": number");

    const tracker = new ExecutionTracker();
    const runner = eval(transformed);
    expect(runner([[5, 15, 25]], tracker)).toBe(45);
  });
});
