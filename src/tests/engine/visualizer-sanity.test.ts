import { describe, it, expect } from "bun:test";
import catalog from "@/problems/catalog-fallback.json";
import { executeSandbox } from "@/lib/worker/executor.worker";
import { convertFallbackToProblemDef } from "@/problems/registry";

describe("Automated Headless Visualizer Engine Sanity Test Suite", () => {
  // Filter all problems where visualizerConfig exists and isImplemented is true
  const visualizerProblems = (catalog as any[]).filter(
    (p) =>
      p.isImplemented === true &&
      p.visualizerConfig &&
      p.engineConfig?.oracleSolverCode,
  );

  it("detects implemented visualizer problems in catalog-fallback.json", () => {
    expect(visualizerProblems.length).toBeGreaterThanOrEqual(7);
  });

  for (const problem of visualizerProblems) {
    const slug = problem.slug;
    const oracleCode = problem.engineConfig?.oracleSolverCode;
    const maxFrames = problem.trackerConfig?.maxFrames ?? 1000;
    const adaptedProblem = convertFallbackToProblemDef(problem) || problem;
    const testCases = problem.testCases || [];

    describe(`Sanity Check: ${slug} (${problem.visualizerConfig?.type})`, () => {
      it(`defines valid test cases and oracle code`, () => {
        expect(oracleCode).toBeDefined();
        expect(typeof oracleCode).toBe("string");
        expect(testCases.length).toBeGreaterThan(0);
      });

      for (let tcIndex = 0; tcIndex < testCases.length; tcIndex++) {
        const testCase = testCases[tcIndex];

        it(`executes testcase [${tcIndex}] with frame limit, structural integrity, and pointer validity`, async () => {
          const response = await executeSandbox({
            type: "EXECUTE",
            code: oracleCode,
            problemDef: adaptedProblem,
            activeTestCase: testCase,
            allTestCases: testCases,
          });

          // Check 0: No unexpected runtime or compilation crash
          expect(response.error).toBeNull();
          expect(response.validation?.passed).toBe(true);

          // Check 1: Frame Limit (catches infinite loops instantly)
          expect(response.frames.length).toBeGreaterThan(0);
          expect(response.frames.length).toBeLessThan(maxFrames);

          // Check 2 & 3: Iterate through every frame's memory snapshot
          for (let stepIdx = 0; stepIdx < response.frames.length; stepIdx++) {
            const frame = response.frames[stepIdx];

            // Structural Integrity Check: Memory heap consistency
            if (frame.nodes && Object.keys(frame.nodes).length > 0) {
              const nodeMap = frame.nodes;

              for (const [nodeId, node] of Object.entries(nodeMap)) {
                expect(node.id).toBe(nodeId);

                // Assert nextId is single, well-formed reference
                const nextId = node.nextId;
                if (nextId !== null && nextId !== undefined) {
                  expect(typeof nextId).toBe("string");
                  // Target nextId must reference a valid node currently in the heap
                  expect(
                    nodeMap[nextId],
                    `Frame ${stepIdx} (${slug}): node ${nodeId}.next references non-existent node ${nextId}`,
                  ).toBeDefined();
                }
              }
            }

            // Pointer Validity Check: Active named pointers reference existing heap nodes or null
            if (
              frame.pointers &&
              frame.nodes &&
              Object.keys(frame.nodes).length > 0
            ) {
              for (const [pointerName, targetId] of Object.entries(
                frame.pointers,
              )) {
                if (targetId !== null && targetId !== undefined) {
                  expect(typeof targetId).toBe("string");
                  expect(
                    frame.nodes[targetId],
                    `Frame ${stepIdx} (${slug}): pointer '${pointerName}' references invalid node ID '${targetId}'`,
                  ).toBeDefined();
                }
              }
            }
          }
        });
      }
    });
  }
});
