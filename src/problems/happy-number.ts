import {
  ProblemDef,
  ProblemInput,
  ValidationContext,
  ValidationResult,
  InputValidationResult,
} from "@/types";

export interface HappyNumberTestCaseInput {
  n: number;
}

function getSumOfSquares(n: number): number {
  let sum = 0;
  let val = n;
  while (val > 0) {
    const digit = val % 10;
    sum += digit * digit;
    val = Math.floor(val / 10);
  }
  return sum;
}

export const happyNumber: ProblemDef<HappyNumberTestCaseInput, boolean> = {
  id: "happy-number",
  title: "Happy Number",
  dataStructureCategory: "LinkedList",
  category: "Implicit Linked Lists",
  difficulty: "Easy",
  visualizerType: "implicit-graph",
  isImplemented: true,
  visualizerConfig: {
    type: "implicit-graph",
  },
  description:
    "Write an algorithm to determine if a number `n` is happy.\n\n" +
    "A happy number is a number defined by the following process:\n" +
    "- Starting with any positive integer, replace the number by the sum of the squares of its digits.\n" +
    "- Repeat the process until the number equals 1 (where it will stay), or it loops endlessly in a cycle which does not include 1.\n" +
    "- Those numbers for which this process ends in 1 are happy.\n\n" +
    "Return `true` if `n` is a happy number, and `false` if not.",
  examples: [
    {
      input: "n = 19",
      output: "true",
      explanation:
        "19 -> 1^2 + 9^2 = 82 -> 8^2 + 2^2 = 68 -> 6^2 + 8^2 = 100 -> 1^2 + 0^2 + 0^2 = 1",
    },
    {
      input: "n = 2",
      output: "false",
      explanation:
        "2 enters an endless cycle [4, 16, 37, 58, 89, 145, 42, 20, 4] and never reaches 1.",
    },
  ],
  constraints: ["1 <= n <= 2^31 - 1"],
  starterCode: `function isHappy(n: number): boolean {
    
}`,
  starterCodes: {
    typescript: `function isHappy(n: number): boolean {
    
}`,
    javascript: `/**
 * @param {number} n
 * @return {boolean}
 */
var isHappy = function(n) {
    
};`,
    cpp: `class Solution {
public:
    bool isHappy(int n) {
        
    }
};`,
  },
  testCases: [
    {
      id: "happy-1",
      name: "Example 1: Happy number 19",
      input: { n: 19 },
      expected: true,
      explanation: "19 converges to 1 in 4 transitions.",
    },
    {
      id: "happy-2",
      name: "Example 2: Unhappy number 2",
      input: { n: 2 },
      expected: false,
      explanation: "2 enters the 4-16-37-58-89-145-42-20 cycle.",
    },
    {
      id: "happy-3",
      name: "Edge Case: 1 (trivial happy)",
      input: { n: 1 },
      expected: true,
      explanation: "1 is already 1.",
    },
    {
      id: "happy-4",
      name: "Test Case: 7 (converges to 1)",
      input: { n: 7 },
      expected: true,
      explanation: "7 converges to 1.",
    },
  ],
  paramTypes: ["number"],
  returnType: "boolean",
  oracle: (input: HappyNumberTestCaseInput): boolean => {
    let n = typeof input.n === "number" ? input.n : (input as any);
    if (typeof n !== "number" || n < 1) return false;
    const seen = new Set<number>();
    while (n !== 1 && !seen.has(n)) {
      seen.add(n);
      n = getSumOfSquares(n);
    }
    return n === 1;
  },
  buildInput: (input: HappyNumberTestCaseInput): ProblemInput => ({
    type: "implicit",
    getNext: getSumOfSquares,
    initialValue: input.n,
  }),
  validate: (
    result: unknown,
    context: ValidationContext<HappyNumberTestCaseInput, boolean>,
  ): ValidationResult => {
    const expected = context.testCase.expected;
    // Strict equality: ensure result is an actual boolean matching expected; null/undefined/falsy/strings never pass for false
    const passed = typeof result === "boolean" && result === expected;
    const formattedActual =
      result === null
        ? "null"
        : result === undefined
          ? "undefined"
          : typeof result === "string"
            ? `"${result}"`
            : String(result);

    return {
      passed: passed === true,
      actual: result,
      message:
        passed === true
          ? "Test passed successfully"
          : `Expected ${expected}, but got ${formattedActual}`,
    };
  },
  validateInput: (input: HappyNumberTestCaseInput): InputValidationResult => {
    if (
      !input ||
      typeof input.n !== "number" ||
      !Number.isInteger(input.n) ||
      input.n < 1
    ) {
      return {
        isValid: false,
        error: "Input n must be a positive integer >= 1",
      };
    }
    if (input.n > 2147483647) {
      return { isValid: false, error: "Input n cannot exceed 2^31 - 1" };
    }
    return { isValid: true };
  },
};
