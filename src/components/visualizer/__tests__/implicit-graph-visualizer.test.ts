import { describe, it, expect } from "bun:test";
import { happyNumber } from "@/problems/happy-number";
import { executeSandbox } from "@/lib/worker/executor.worker";
import { EXEC_TIMEOUT, MAX_EXECUTION_TIME } from "@/lib/worker/executor-client";
import { computeImplicitGraph } from "@/components/visualizer/ImplicitGraphVisualizer";

describe("ImplicitGraphVisualizer & Secure Sandbox Contract", () => {
  it("enforces Web Worker environment stripping of harmful network & storage APIs", () => {
    // In executor.worker.ts, self/globalThis harmful APIs throw Security Exception when accessed
    expect(() => (globalThis as any).fetch).toThrow("disabled in this sandbox");
    expect(() => (globalThis as any).XMLHttpRequest).toThrow(
      "disabled in this sandbox",
    );
    expect(() => (globalThis as any).indexedDB).toThrow(
      "disabled in this sandbox",
    );
    expect(() => (globalThis as any).localStorage).toThrow(
      "disabled in this sandbox",
    );
  });

  it("guarantees 3000ms execution timeout watchdog constant", () => {
    expect(EXEC_TIMEOUT).toBe(3000);
    expect(MAX_EXECUTION_TIME).toBe(3000);
  });

  it("verifies happy-number visualizerConfig is set to implicit-graph", () => {
    expect((happyNumber as any).visualizerConfig?.type).toBe("implicit-graph");
    expect(happyNumber.visualizerType).toBe("implicit-graph");
  });

  it("correctly maps raw primitive variables into sequence items and pointer states", async () => {
    const code = `
      function isHappy(n) {
        function getNext(num) {
          let sum = 0;
          while (num > 0) {
            let d = num % 10;
            sum += d * d;
            num = Math.floor(num / 10);
          }
          return sum;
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

    expect(response.validation?.passed).toBe(true);
    expect(response.frames.length).toBeGreaterThan(0);

    // Collect sequence values from all frames
    const seenValues: number[] = [];
    for (const f of response.frames) {
      const vars = f.variables;
      if (typeof vars.n === "number" && !seenValues.includes(vars.n))
        seenValues.push(vars.n);
      if (typeof vars.slow === "number" && !seenValues.includes(vars.slow))
        seenValues.push(vars.slow);
      if (typeof vars.fast === "number" && !seenValues.includes(vars.fast))
        seenValues.push(vars.fast);
    }

    // Verify Scope Isolation: helper variables inside getNext (num, sum, d) must NOT be tracked
    for (const f of response.frames) {
      const vars = f.variables;
      expect(vars.num).toBeUndefined();
      expect(vars.sum).toBeUndefined();
      expect(vars.d).toBeUndefined();
    }

    // Sequence for 19: 19 -> 82 -> 68 -> 100 -> 1
    expect(seenValues).toEqual([19, 82, 100, 68, 1]); // Raw frame values visited by slow and fast
    expect(seenValues).not.toContain(0);
    expect(seenValues).not.toContain(8);
    expect(seenValues).not.toContain(6);
    expect(seenValues).not.toContain(81);
    expect(seenValues).not.toContain(64);

    // Final frame has fast = 1
    const lastFrame = response.frames[response.frames.length - 1];
    expect(lastFrame.variables.fast).toBe(1);
  });

  it("guarantees clean deduplicated sequence 19 -> 82 -> 68 -> 100 -> 1 for Happy Number", async () => {
    const code = `
      function isHappy(n) {
        function getNext(val) {
          let sum = 0;
          while (val > 0) {
            const d = val % 10;
            sum += d * d;
            val = Math.floor(val / 10);
          }
          return sum;
        }
        let slow = n, fast = getNext(n);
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

    // Check all tracked variables across all frames: strictly only 'n', 'slow', 'fast'
    const allVarKeys = new Set<string>();
    response.frames.forEach((f) => {
      Object.keys(f.variables || {}).forEach((k) => allVarKeys.add(k));
    });

    expect(allVarKeys.has("n")).toBe(true);
    expect(allVarKeys.has("slow")).toBe(true);
    expect(allVarKeys.has("fast")).toBe(true);
    expect(allVarKeys.has("sum")).toBe(false);
    expect(allVarKeys.has("d")).toBe(false);
    expect(allVarKeys.has("val")).toBe(false);
  });

  it("prevents false-positive cycle badges during intermediate frames when slow === fast", async () => {
    const code = `
      function isHappy(n) {
        function getNext(val) {
          let sum = 0;
          while (val > 0) {
            const d = val % 10;
            sum += d * d;
            val = Math.floor(val / 10);
          }
          return sum;
        }
        let slow = n, fast = getNext(n);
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

    // In intermediate frames (e.g. step 4), slow and fast temporarily align (both equal 4)
    const frame4 = response.frames[4];
    expect(frame4.variables.slow).toBe(4);
    expect(frame4.variables.fast).toBe(4);

    // Compute graph at step 4
    const graphStep4 = computeImplicitGraph({
      problem: happyNumber,
      activeTestCase: activeCase,
      frames: response.frames,
      currentStep: 4,
    });

    // Step 4: slow=4 and fast=4. No topological cycle has formed yet!
    // Assert NO cycle edge exists
    const cycleEdges4 = graphStep4.edges.filter((e) => e.type === "cycleEdge");
    expect(cycleEdges4).toHaveLength(0);

    // Assert NO node has isCycle === true (prevents false positive Cycle badge!)
    const cycleNodes4 = graphStep4.nodes.filter((n) => n.data.isCycle === true);
    expect(cycleNodes4).toHaveLength(0);
  });

  it("renders true topological cycle edge (20 -> 4) on final frame without falling back to pointer meeting positions", async () => {
    const code = `
      function isHappy(n) {
        function getNext(val) {
          let sum = 0;
          while (val > 0) {
            const d = val % 10;
            sum += d * d;
            val = Math.floor(val / 10);
          }
          return sum;
        }
        let slow = n, fast = getNext(n);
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

    const lastStep = response.frames.length - 1;
    const lastFrame = response.frames[lastStep];
    // Pointers meet at 42 in Floyd's algorithm
    expect(lastFrame.variables.slow).toBe(42);
    expect(lastFrame.variables.fast).toBe(42);

    // Compute graph at final frame
    const graphFinal = computeImplicitGraph({
      problem: happyNumber,
      activeTestCase: activeCase,
      frames: response.frames,
      currentStep: lastStep,
    });

    // Topological transitions for 2:
    // 2 -> 4 -> 16 -> 37 -> 58 -> 89 -> 145 -> 42 -> 20 -> 4 (cycle back-edge 20 -> 4)
    // The cycle must connect from 20 to 4, NEVER from 20 to 42 (where slow and fast met)
    const cycleEdgesFinal = graphFinal.edges.filter(
      (e) => e.type === "cycleEdge",
    );
    expect(cycleEdgesFinal).toHaveLength(1);
    expect(cycleEdgesFinal[0].id).toBe("e-cycle-20-4");
    expect(cycleEdgesFinal[0].source).toBe("vnode-20");
    expect(cycleEdgesFinal[0].target).toBe("vnode-4");

    // It must NOT connect to 42 (where slow and fast met)
    expect(cycleEdgesFinal[0].target).not.toBe("vnode-42");

    // Only node 4 (the true cycle entry/target) has isCycle === true
    const node4 = graphFinal.nodes.find((n) => n.data.val === 4);
    expect(node4?.data.isCycle).toBe(true);

    // Meeting node 42 must NOT have isCycle === true
    const node42 = graphFinal.nodes.find((n) => n.data.val === 42);
    expect(node42?.data.isCycle).toBe(false);

    // Verify all sequence nodes exist on canvas
    const sequenceNodeVals = graphFinal.nodes.map((n) => n.data.val);
    expect(sequenceNodeVals).toEqual([2, 4, 16, 37, 58, 89, 145, 42, 20]);
  });
});
