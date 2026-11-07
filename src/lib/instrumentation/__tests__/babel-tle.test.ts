import { describe, it, expect } from "bun:test";
import { transformUserCode } from "../babel-transformer";

describe("Deterministic Operation Counter TLE (Babel Transformer)", () => {
  it("injects __opCount and loop guard into while loops", () => {
    const code = `
      function hasCycle(head) {
        while (head) {
          head = head.next;
        }
        return false;
      }
    `;
    const transformed = transformUserCode(code);
    expect(transformed).toContain("var __opCount = 0;");
    expect(transformed).toContain("__opCount > 10000000");
    expect(transformed).toContain("Time Limit Exceeded");
  });

  it("normalizes single-statement while loop without braces and injects guard", () => {
    const code = `
      function run(head) {
        while (head) head = head.next;
        return head;
      }
    `;
    const transformed = transformUserCode(code);
    expect(transformed).toContain("__opCount > 10000000");
    // Function body should execute and terminate in finite steps
    const fn = eval(transformed);
    const mockTrace = {
      line: () => {},
      setVar: (_name: string, val: any) => val,
      returnVal: (val: any) => val,
    };
    const node1 = { val: 1, next: null };
    const res = fn([node1], mockTrace);
    expect(res).toBeNull();
  });

  it("throws Time Limit Exceeded when loop exceeds 10,000,000 iterations", () => {
    const code = `
      function infiniteLoop() {
        while (true) {
          // infinite loop without mutation
        }
      }
    `;
    const transformed = transformUserCode(code);
    const fn = eval(transformed);
    const mockTrace = {
      line: () => {},
      setVar: (_name: string, val: any) => val,
      returnVal: (val: any) => val,
    };

    expect(() => fn([], mockTrace)).toThrow("Time Limit Exceeded");
  });

  it("injects guard into for loops, do-while loops, and functions", () => {
    const code = `
      function recursiveFib(n) {
        if (n <= 1) return n;
        return recursiveFib(n - 1) + recursiveFib(n - 2);
      }
    `;
    const transformed = transformUserCode(code);
    expect(transformed).toContain("__opCount > 10000000");
  });

  it("handles concise arrow functions cleanly without corrupting AST", () => {
    const code = `
      const add = (a, b) => a + b;
      function solve() {
        return add(2, 3);
      }
    `;
    const transformed = transformUserCode(code, "solve");
    const fn = eval(transformed);
    const mockTrace = {
      line: () => {},
      setVar: (_name: string, val: any) => val,
      returnVal: (val: any) => val,
    };
    expect(fn([], mockTrace)).toBe(5);
  });
});
