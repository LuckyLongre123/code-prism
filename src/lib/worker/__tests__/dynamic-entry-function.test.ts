import { describe, it, expect, spyOn } from "bun:test";
import { executeSandbox, ExecuteRequest } from "../executor.worker";
import { adaptProblemJsonForWorker } from "@/lib/engine/json-adapter";

describe("Authoritative Dynamic Entry Function & Worker State (isPalindrome vs validPalindrome)", () => {
  it("adaptProblemJsonForWorker extracts authoritative entryFunction", () => {
    const rawMongoProblem = {
      slug: "valid-palindrome",
      title: "Valid Palindrome",
      engineConfig: {
        entryFunction: "isPalindrome",
        fnName: "isPalindrome",
        params: [{ name: "s", type: "string" }],
      },
      testCases: [
        {
          id: "case-1",
          input: { s: "A man, a plan, a canal: Panama" },
          expected: true,
        },
      ],
    };

    const adapted = adaptProblemJsonForWorker(rawMongoProblem);
    expect(adapted.engineConfig.entryFunction).toBe("isPalindrome");
    expect(adapted.engineConfig.fnName).toBe("isPalindrome");
  });

  it("executes valid-palindrome in Run mode without ReferenceError using isPalindrome", async () => {
    const consoleSpy = spyOn(console, "log");

    const userCode = `
      function isPalindrome(s: string): boolean {
        const clean = s.toLowerCase().replace(/[^a-z0-9]/g, '');
        return clean === clean.split('').reverse().join('');
      }
    `;

    const request: ExecuteRequest = {
      type: "RUN",
      code: userCode,
      problemId: "valid-palindrome",
      problemJson: {
        slug: "valid-palindrome",
        title: "Valid Palindrome",
        engineConfig: {
          entryFunction: "isPalindrome",
          fnName: "isPalindrome",
          params: [{ name: "s", type: "string" }],
        },
      },
      activeTestCase: {
        id: "case-1",
        name: "Example 1",
        input: { s: "A man, a plan, a canal: Panama" },
        expected: true,
      },
      mode: "run",
    };

    const response = await executeSandbox(request);

    expect(response.error).toBeNull();
    expect(response.output).toBe(true);

    // Verify console.log was called with 'Worker Active Config:' and 'isPalindrome'
    const loggedCalls = consoleSpy.mock.calls.map((args) => args.join(" "));
    const hasActiveConfigLog = loggedCalls.some(
      (msg) =>
        msg.includes("Worker Active Config:") && msg.includes("isPalindrome"),
    );
    expect(hasActiveConfigLog).toBe(true);

    consoleSpy.mockRestore();
  });

  it("strictly respects engineConfig.entryFunction even if starterCode contains another function name", async () => {
    const userCode = `
      function isPalindrome(s) {
        return true;
      }
    `;

    const request: ExecuteRequest = {
      type: "RUN",
      code: userCode,
      problemId: "valid-palindrome",
      problemDef: {
        id: "valid-palindrome",
        title: "Valid Palindrome",
        difficulty: "Easy",
        category: "Two Pointers",
        description: "Test",
        starterCode: "function staleOldName(s) { return false; }",
        testCases: [],
        buildInput: (i: any) => i,
        validate: () => ({ passed: true }),
      } as any,
      problemJson: {
        engineConfig: {
          entryFunction: "isPalindrome",
          fnName: "isPalindrome",
        },
      },
      activeTestCase: {
        id: "case-1",
        name: "Case 1",
        input: { s: "racecar" },
        expected: true,
      },
      mode: "run",
    };

    const response = await executeSandbox(request);
    expect(response.error).toBeNull();
    expect(response.output).toBe(true);
  });

  it("executes valid-palindrome in Debug mode with isPalindrome and produces trace frames", async () => {
    const userCode = `
      function isPalindrome(s) {
        let l = 0;
        let r = s.length - 1;
        while (l < r) {
          if (s[l] !== s[r]) return false;
          l++;
          r--;
        }
        return true;
      }
    `;

    const request: ExecuteRequest = {
      type: "EXECUTE",
      code: userCode,
      problemId: "valid-palindrome",
      problemJson: {
        slug: "valid-palindrome",
        title: "Valid Palindrome",
        engineConfig: {
          entryFunction: "isPalindrome",
          fnName: "isPalindrome",
          params: [{ name: "s", type: "string" }],
        },
      },
      activeTestCase: {
        id: "case-1",
        name: "Case 1",
        input: { s: "aba" },
        expected: true,
      },
      mode: "debug",
    };

    const response = await executeSandbox(request);
    expect(response.error).toBeNull();
    expect(response.output).toBe(true);
    expect(response.frames.length).toBeGreaterThan(0);
  });
});
