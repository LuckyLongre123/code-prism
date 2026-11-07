import {
  ProblemDef,
  ProblemInput,
  ValidationContext,
  ValidationResult,
  InputValidationResult,
} from "@/types";

export interface FindTheDuplicateNumberTestCaseInput {
  nums: number[];
}

export const findTheDuplicateNumber: ProblemDef<
  FindTheDuplicateNumberTestCaseInput,
  number
> = {
  id: "find-the-duplicate-number",
  title: "Find the Duplicate Number",
  dataStructureCategory: "LinkedList",
  category: "Implicit Linked Lists",
  difficulty: "Medium",
  visualizerType: "implicit-array",
  isImplemented: true,
  description:
    "Given an array of integers `nums` containing `n + 1` integers where each integer is in the range `[1, n]` inclusive.\n\n" +
    "There is only **one repeated number** in `nums`, return *this repeated number*.\n\n" +
    "You must solve the problem **without** modifying the array `nums` and using only constant extra space `O(1)`.\n\n" +
    "Notice: This problem can be modeled as a linked list cycle detection problem where each index `i` points to `nums[i]`.",
  examples: [
    {
      input: "nums = [1,3,4,2,2]",
      output: "2",
      explanation:
        "Index 0 -> 1 -> 3 -> 2 -> 4 -> 2 forms a cycle with entry at index 2 (val 4, points to 2).",
    },
    {
      input: "nums = [3,1,3,4,2]",
      output: "3",
      explanation:
        "Index 0 -> 3 -> 4 -> 2 -> 3 forms a cycle with entry at index 3.",
    },
    {
      input: "nums = [3,3,3,3,3]",
      output: "3",
      explanation:
        "Index 0 points to 3, and index 3 points to itself (self-loop).",
    },
  ],
  constraints: [
    "1 <= n <= 10^5",
    "nums.length == n + 1",
    "1 <= nums[i] <= n",
    "All the integers in nums appear only once except for precisely one integer which appears two or more times.",
  ],
  starterCode: `function findDuplicate(nums: number[]): number {
    
}`,
  starterCodes: {
    typescript: `function findDuplicate(nums: number[]): number {
    
}`,
    javascript: `/**
 * @param {number[]} nums
 * @return {number}
 */
var findDuplicate = function(nums) {
    
};`,
    cpp: `class Solution {
public:
    int findDuplicate(vector<int>& nums) {
        
    }
};`,
  },
  testCases: [
    {
      id: "dup-1",
      name: "Example 1: Standard cycle",
      input: { nums: [1, 3, 4, 2, 2] },
      expected: 2,
      explanation: "2 is repeated.",
    },
    {
      id: "dup-2",
      name: "Example 2: Cycle with alternate path",
      input: { nums: [3, 1, 3, 4, 2] },
      expected: 3,
      explanation: "3 is repeated.",
    },
    {
      id: "dup-3",
      name: "Edge Case: All identical elements",
      input: { nums: [3, 3, 3, 3, 3] },
      expected: 3,
      explanation: "3 is the repeated number across all positions.",
    },
    {
      id: "dup-4",
      name: "Multi-element Case: Longer list",
      input: { nums: [2, 5, 9, 6, 9, 3, 8, 9, 7, 1] },
      expected: 9,
      explanation: "9 is the duplicate element.",
    },
  ],
  paramTypes: ["number[]"],
  returnType: "number",
  oracle: (input: FindTheDuplicateNumberTestCaseInput): number => {
    const nums = input.nums;
    if (!Array.isArray(nums) || nums.length < 2) return 0;
    let slow = nums[0];
    let fast = nums[0];
    do {
      slow = nums[slow];
      fast = nums[nums[fast]];
    } while (slow !== fast);
    slow = nums[0];
    while (slow !== fast) {
      slow = nums[slow];
      fast = nums[fast];
    }
    return slow;
  },
  buildInput: (input: FindTheDuplicateNumberTestCaseInput): ProblemInput => ({
    type: "implicit",
    getNext: (i: number) => input.nums[i],
    initialValue: input.nums,
  }),
  validate: (
    result: unknown,
    context: ValidationContext<FindTheDuplicateNumberTestCaseInput, number>,
  ): ValidationResult => {
    const expected = context.testCase.expected;
    const passed = typeof result === "number" && result === expected;
    const formattedActual =
      result === null
        ? "null"
        : result === undefined
          ? "undefined"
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
  validateInput: (
    input: FindTheDuplicateNumberTestCaseInput,
  ): InputValidationResult => {
    if (!input || !Array.isArray(input.nums)) {
      return { isValid: false, error: 'Input must include a "nums" array' };
    }
    if (input.nums.length < 2 || input.nums.length > 20) {
      return {
        isValid: false,
        error: "Array length must be between 2 and 20 for visualization",
      };
    }
    const n = input.nums.length - 1;
    for (const x of input.nums) {
      if (typeof x !== "number" || x < 1 || x > n) {
        return {
          isValid: false,
          error: `All values in nums must be integers between 1 and ${n}`,
        };
      }
    }
    return { isValid: true };
  },
};
