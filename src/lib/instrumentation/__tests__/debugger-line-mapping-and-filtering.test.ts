import { describe, expect, it } from "bun:test";
import { transformUserCode } from "../babel-transformer";

describe("Debugger Line Mapping & Compiler Variables AST Transformer", () => {
  it("does not inject line 1 comment block for functions with leading JSDoc comments", () => {
    const code = `/**
 * @param {number[]} nums
 * @return {number}
 */
function maxSubArray(nums) {
  let maxSum = nums[0];
  return maxSum;
}`;

    const transformed = transformUserCode(code, "maxSubArray", "javascript");
    // Ensure entry line trace is NOT line 1 (the comment)
    expect(transformed).not.toContain("__trace.line(1)");
    // The first actual statement is let maxSum = nums[0]; on line 6
    expect(transformed).toContain("__trace.line(6)");
  });

  it("skips injecting entry line and param tracing on empty function blocks", () => {
    const code = `function emptyFn(a, b) {}`;
    const transformed = transformUserCode(code, "emptyFn", "javascript");
    expect(transformed).not.toContain('__trace.setVar("a"');
    expect(transformed).not.toContain('__trace.setVar("b"');
    expect(transformed).not.toContain("__trace.line(");
  });

  it("filters out compiler-generated variables starting with _ from setVar and watch targets", () => {
    const code = `function testFn(arr) {
  let _temp1 = 10;
  let regularVar = 20;
  _temp1 = 30;
  regularVar = _temp1 + 5;
  return regularVar;
}`;

    const transformed = transformUserCode(code, "testFn", "javascript");
    // Compiler variable _temp1 should not be wrapped in __trace.setVar
    expect(transformed).not.toContain('__trace.setVar("_temp1"');
    // User-authored variable regularVar should be tracked
    expect(transformed).toContain('__trace.setVar("regularVar"');
  });

  it("filters out variables starting with _ from UpdateExpressions", () => {
    const code = `function testInc() {
  let _temp = 0;
  let count = 0;
  _temp++;
  count++;
}`;

    const transformed = transformUserCode(code, "testInc", "javascript");
    expect(transformed).not.toContain('__trace.setVar("_temp"');
    expect(transformed).toContain('__trace.setVar("count"');
  });
});

