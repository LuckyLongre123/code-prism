import { describe, expect, it } from "bun:test";
import { transformUserCode } from "../babel-transformer";

describe("Babel AST Transformer", () => {
  it("strips TypeScript type annotations cleanly", () => {
    const code = `
      function hasCycle(head: ListNode | null): boolean {
        let slow: ListNode | null = head;
        return false;
      }
    `;
    const transformed = transformUserCode(code, "hasCycle");
    expect(transformed).not.toContain(": ListNode | null");
    expect(transformed).not.toContain(": boolean");
  });

  it("injects __trace.line before statements and inside while/for/if conditions", () => {
    const code = `
      function testLoop(head) {
        let count = 0;
        while (count < 5) {
          count = count + 1;
        }
        if (count === 5) {
          return true;
        }
        return false;
      }
    `;
    const transformed = transformUserCode(code, "testLoop");
    expect(transformed).toContain("__trace.line");
    // Verify while loop condition includes line trace via sequence expression (comma operator)
    expect(transformed).toMatch(
      /while\s*\(\s*\(?__trace\.line\(\d+\)\s*,\s*\(/,
    );
  });

  it("injects __trace.setVar for variable declarations and assignments", () => {
    const code = `
      function testVars(head) {
        let slow = head;
        let fast = head;
        slow = slow.next;
      }
    `;
    const transformed = transformUserCode(code, "testVars");
    expect(transformed).toContain('__trace.setVar("slow"');
    expect(transformed).toContain('__trace.setVar("fast"');
  });

  it("does not double-wrap member assignments as setVar (lets Proxy handle mutation)", () => {
    const code = `
      function reverseList(head) {
        let prev = null;
        let curr = head;
        curr.next = prev;
      }
    `;
    const transformed = transformUserCode(code, "reverseList");
    // Should NOT wrap curr.next = ... as __trace.setVar("curr.next" or __trace.setVar
    expect(transformed).not.toContain('__trace.setVar("curr.next"');
    expect(transformed).toContain("curr.next = prev;");
  });

  it("wraps return statements with __trace.returnVal", () => {
    const code = `
      function check(head) {
        return true;
      }
    `;
    const transformed = transformUserCode(code, "check");
    expect(transformed).toContain("__trace.returnVal(true");
  });

  it("wraps code with dynamic function invocation", () => {
    const code = `
      function solve(head) {
        return head;
      }
    `;
    const transformed = transformUserCode(code, "solve");
    expect(transformed).toContain("function (__inputs, __trace)");
    expect(transformed).toContain("return solve(...__inputs)");
  });

  it("auto-detects function name when functionName is omitted, including export function", () => {
    const code1 = `
      function hasCycle(head) {
        return false;
      }
    `;
    expect(transformUserCode(code1)).toContain("return hasCycle(...__inputs)");

    const code2 = `
      export function detectCycle(head) {
        return null;
      }
    `;
    expect(transformUserCode(code2)).toContain(
      "return detectCycle(...__inputs)",
    );
  });

  it("tracks compound assignments and update expressions", () => {
    const code = `
      function countSteps() {
        let count = 0;
        count += 2;
        count++;
        ++count;
      }
    `;
    const transformed = transformUserCode(code, "countSteps");
    expect(transformed).toContain('__trace.setVar("count", count += 2');
    expect(transformed).toContain('__trace.setVar("count", count,');
    expect(transformed).toContain('__trace.setVar("count", ++count');
  });

  it("throws a syntax error with line/column for malformed code", () => {
    const malformed = `
      function broken(head {
        return true;
    `;
    expect(() => transformUserCode(malformed)).toThrow();
  });

  it("does not wrap function expressions or arrow functions with __trace.setVar", () => {
    const code = `
      var isPalindrome = function (head) {
        let slow = head;
        return true;
      };
      const helper = (x) => x * 2;
      let f;
      f = function(val) { return val; };
    `;
    const transformed = transformUserCode(code, "isPalindrome", "javascript");
    expect(transformed).not.toContain('__trace.setVar("isPalindrome"');
    expect(transformed).not.toContain('__trace.setVar("helper"');
    expect(transformed).not.toContain('__trace.setVar("f"');
    expect(transformed).toContain('__trace.setVar("slow"');
  });
});
