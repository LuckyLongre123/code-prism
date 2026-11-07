import { describe, it, expect } from "bun:test";
import { executeSandbox } from "../executor.worker";
import { happyNumber } from "@/problems/happy-number";

describe("Happy Number Pure Primitive Variable Execution Trace", () => {
  it("traces execution of happy number with pure primitive variables without fake ListNode allocations", async () => {
    const code = `
      function isHappy(n) {
        function getNext(num) {
          let totalSum = 0;
          while (num > 0) {
            let d = num % 10;
            num = Math.floor(num / 10);
            totalSum += d * d;
          }
          return totalSum;
        }

        let slow = n;
        let fast = getNext(n);
        while (fast !== 1 && slow !== fast) {
          slow = getNext(slow);
          fast = getNext(getNext(fast));
        }
        return fast === 1;
      }
    `;

    const activeCase = happyNumber.testCases[0]; // n = 19
    const response = await executeSandbox({
      type: "EXECUTE",
      code,
      problemDef: happyNumber,
      activeTestCase: activeCase,
      allTestCases: happyNumber.testCases,
    });

    expect(response.output).toBe(true);
    expect(response.validation?.passed).toBe(true);
    expect(response.frames.length).toBeGreaterThan(0);

    // Initial frame has pure variable n
    const firstFrame = response.frames[0];
    expect(firstFrame.variables["n"]).toBe(19);

    // Mid and later frames capture pure primitive variables (slow and fast numbers)
    const framesWithFast = response.frames.filter(
      (f) => typeof f.variables["fast"] === "number",
    );
    expect(framesWithFast.length).toBeGreaterThan(0);

    // Verify first fast variable computed 82 (1^2 + 9^2)
    const firstFastFrame = framesWithFast[0];
    expect(firstFastFrame.variables["fast"]).toBe(82);

    // Last frame reaches fast = 1
    const lastFrame = response.frames[response.frames.length - 1];
    expect(lastFrame.variables["fast"]).toBe(1);

    // Pure engine payload: no fake synthetic nodes
    expect(Object.keys(lastFrame.nodes).length).toBe(0);
  });

  it("traces execution of unhappy number with cycle (n = 2) detecting slow === fast", async () => {
    const code = `
      function isHappy(n) {
        function getNext(num) {
          let totalSum = 0;
          while (num > 0) {
            let d = num % 10;
            num = Math.floor(num / 10);
            totalSum += d * d;
          }
          return totalSum;
        }

        let slow = n;
        let fast = getNext(n);
        while (fast !== 1 && slow !== fast) {
          slow = getNext(slow);
          fast = getNext(getNext(fast));
        }
        return fast === 1;
      }
    `;

    const activeCase = happyNumber.testCases[1]; // n = 2
    const response = await executeSandbox({
      type: "EXECUTE",
      code,
      problemDef: happyNumber,
      activeTestCase: activeCase,
      allTestCases: happyNumber.testCases,
    });

    expect(response.output).toBe(false);
    expect(response.validation?.passed).toBe(true);
    expect(response.frames.length).toBeGreaterThan(0);

    // Verify cycle convergence where slow === fast
    const lastFrame = response.frames[response.frames.length - 1];
    expect(lastFrame.variables["slow"]).toBeDefined();
    expect(lastFrame.variables["fast"]).toBeDefined();
    expect(lastFrame.variables["slow"]).toBe(lastFrame.variables["fast"]);
    expect(lastFrame.variables["fast"]).not.toBe(1);

    // Zero fake heap node allocations
    expect(Object.keys(lastFrame.nodes).length).toBe(0);
  });
});
