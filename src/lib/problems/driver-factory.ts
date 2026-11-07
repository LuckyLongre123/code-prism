import {
  ListNode,
  ProblemDef,
  ProblemInput,
  ValidationContext,
  ValidationResult,
  InputValidationResult,
  TestCase,
  ProblemExample,
  Difficulty,
  Category,
  DataStructureCategory,
  VisualizerType,
} from "@/types";
import {
  createLinkedList,
  linkedListToArray,
} from "@/lib/data-structures/linked-list";
import { getNodeId } from "@/lib/tracker/proxy-node";

export type ParamType = "ListNode" | "CyclicListNode" | "number" | "number[]";
export type ReturnType =
  "ListNode" | "ListNodeRef" | "boolean" | "number" | "void-mutated-head";

export interface ProblemSchemaConstraints {
  minLen?: number;
  maxLen?: number;
  minVal?: number;
  maxVal?: number;
}

export interface DeclarativeProblemConfig<TInput = any, TExpected = any> {
  id: string;
  title: string;
  order?: number;
  dataStructureCategory?: DataStructureCategory;
  category: Category;
  difficulty: Difficulty;
  visualizerType?: VisualizerType;
  description: string;
  examples: ProblemExample[];
  constraints: string[];
  paramTypes: ParamType[];
  returnType: ReturnType;
  schemaConstraints?: ProblemSchemaConstraints;
  starterCode?: string;
  starterCodes?: {
    typescript?: string;
    javascript?: string;
    cpp?: string;
  };
  testCases: TestCase<TInput, TExpected>[];
  oracle: (input: TInput) => TExpected;
  getNext?: (val: any) => any;
  customValidator?: (
    result: unknown,
    context: ValidationContext<TInput, TExpected>,
  ) => ValidationResult;
  customInputValidator?: (input: TInput) => InputValidationResult;
}

/**
 * Universal Driver & Serializer Factory.
 * Enables problems to be declared with lightweight declarative metadata schemas
 * without writing repetitive boilerplate buildInput, serialize, or validate code.
 */
export function createDeclarativeProblem<TInput = any, TExpected = any>(
  config: DeclarativeProblemConfig<TInput, TExpected>,
): ProblemDef<TInput, TExpected> {
  const {
    id,
    title,
    order,
    dataStructureCategory = "LinkedList",
    category,
    difficulty,
    description,
    examples,
    constraints,
    paramTypes,
    returnType,
    schemaConstraints = {},
    starterCode = "",
    starterCodes,
    testCases,
    oracle,
    getNext,
    customValidator,
    customInputValidator,
  } = config;

  // Resolve default visualizer type if not specified
  const visualizerType: VisualizerType =
    config.visualizerType ??
    (category === "Implicit Linked Lists"
      ? "implicit-array"
      : returnType === "void-mutated-head"
        ? "mutation"
        : "linked-list");

  // Universal buildInput generator
  const buildInput = (input: TInput): ProblemInput => {
    if (paramTypes.includes("CyclicListNode")) {
      const inp = input as any;
      return {
        type: "explicit",
        head: createLinkedList(inp?.list ?? [], inp?.pos ?? -1),
      };
    }

    if (paramTypes.includes("ListNode")) {
      const inp = input as any;
      const pos = typeof inp?.pos === "number" ? inp.pos : -1;
      return {
        type: "explicit",
        head: createLinkedList(
          inp?.list ?? inp?.values ?? inp?.head ?? [],
          pos >= 0 ? pos : undefined,
        ),
      };
    }

    if (paramTypes.includes("number[]")) {
      const inp = input as any;
      const arr = inp?.nums ?? inp;
      return {
        type: "implicit",
        getNext: getNext ?? ((i: number) => arr[i]),
        initialValue: arr,
      };
    }

    if (paramTypes.includes("number")) {
      const inp = input as any;
      const initialVal = typeof inp?.n === "number" ? inp.n : inp;
      return {
        type: "implicit",
        getNext: getNext ?? ((v: any) => v),
        initialValue: initialVal,
      };
    }

    return {
      type: "explicit",
      head: null,
    };
  };

  // Universal validator generator
  const validate = (
    result: unknown,
    context: ValidationContext<TInput, TExpected>,
  ): ValidationResult => {
    if (customValidator) {
      return customValidator(result, context);
    }

    const expected = context.testCase.expected;

    // 1. In-place void mutation problem (e.g. Reorder List)
    if (returnType === "void-mutated-head") {
      const head = (
        result !== undefined && result !== null ? result : context.originalInput
      ) as ListNode | null;
      const serialized = linkedListToArray(head);

      if (serialized.hasCycle) {
        return {
          passed: false,
          actual: serialized.values,
          message:
            "Cycle detected in reordered linked list; expected an acyclic list",
        };
      }

      const expectedArray = expected as unknown as number[];
      const valuesMatch =
        Array.isArray(expectedArray) &&
        serialized.values.length === expectedArray.length &&
        serialized.values.every((val, i) => val === expectedArray[i]);

      return {
        passed: valuesMatch === true,
        actual: serialized.values,
        message:
          valuesMatch === true
            ? "Test passed successfully"
            : `Expected [${expectedArray.join(", ")}], but got [${serialized.values.join(", ")}]`,
      };
    }

    // 2. Returns a new or modified ListNode head (e.g. Reverse List, Middle of List)
    if (returnType === "ListNode") {
      if (result === null && expected === null) {
        return {
          passed: true,
          actual: null,
          message: "Test passed successfully",
        };
      }

      if (!result || typeof result !== "object") {
        return {
          passed: false,
          actual: result,
          message: `Expected ListNode, but got ${result === null ? "null" : typeof result}`,
        };
      }

      const serialized = linkedListToArray(result as ListNode);
      const expectedArray = expected as unknown as number[];
      const valuesMatch =
        Array.isArray(expectedArray) &&
        serialized.values.length === expectedArray.length &&
        serialized.values.every((val, i) => val === expectedArray[i]);

      return {
        passed: valuesMatch === true,
        actual: serialized.values,
        message:
          valuesMatch === true
            ? "Test passed successfully"
            : `Expected [${expectedArray.join(", ")}], but got [${serialized.values.join(", ")}]`,
      };
    }

    // 3. Returns a reference to a specific node (e.g. Linked List Cycle II)
    if (returnType === "ListNodeRef") {
      const originalHead = context.originalInput as ListNode | null;
      const inp = context.testCase.input as any;
      const pos = typeof inp?.pos === "number" ? inp.pos : -1;

      let expectedNode: ListNode | null = null;
      if (pos >= 0 && originalHead) {
        let curr: ListNode | null = originalHead;
        for (let i = 0; i < pos && curr; i++) {
          curr = curr.next;
        }
        expectedNode = curr;
      }

      if (expectedNode === null) {
        const passed = result === null;
        return {
          passed,
          actual: result === null ? "no cycle" : result,
          message: passed
            ? "Test passed successfully"
            : `Expected null (no cycle), but got ${
                result !== null &&
                typeof result === "object" &&
                "val" in (result as any)
                  ? `node with value ${(result as any).val}`
                  : String(result)
              }`,
        };
      }

      if (!result || typeof result !== "object") {
        return {
          passed: false,
          actual: result === null ? "null" : String(result),
          message: `Expected cycle entry node at index ${pos} with value ${expectedNode.val}, but got ${
            result === null ? "null" : String(result)
          }`,
        };
      }

      const expectedNodeId = getNodeId(expectedNode);
      const resultNodeId = getNodeId(result);
      const passed =
        Boolean(expectedNodeId && resultNodeId) &&
        expectedNodeId === resultNodeId;

      return {
        passed,
        actual: passed
          ? `tail connects to node index ${pos}`
          : `node with value ${(result as any).val ?? "unknown"}`,
        message: passed
          ? "Test passed successfully"
          : `Expected node at index ${pos} (id: ${expectedNodeId}), but got node (id: ${resultNodeId ?? "unrecognized"})`,
      };
    }

    // 4. Boolean return (e.g. Linked List Cycle, Palindrome, Happy Number)
    if (returnType === "boolean") {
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
    }

    // 5. Number return (e.g. Find the Duplicate Number)
    if (returnType === "number") {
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
    }

    return {
      passed: result === expected,
      actual: result,
      message: result === expected ? "Test passed successfully" : "Mismatch",
    };
  };

  // Universal input constraint validator
  const validateInput = (input: TInput): InputValidationResult => {
    if (customInputValidator) {
      return customInputValidator(input);
    }

    const { minLen = 1, maxLen = 20, minVal, maxVal } = schemaConstraints;
    const inp = input as any;

    if (
      paramTypes.includes("ListNode") ||
      paramTypes.includes("CyclicListNode")
    ) {
      if (!inp || !Array.isArray(inp.list)) {
        return { isValid: false, error: 'Input must include a "list" array' };
      }
      if (inp.list.length < minLen || inp.list.length > maxLen) {
        return {
          isValid: false,
          error: `List length must be between ${minLen} and ${maxLen} for visualization`,
        };
      }
      if (minVal !== undefined || maxVal !== undefined) {
        for (const item of inp.list) {
          if (typeof item !== "number" || !Number.isInteger(item)) {
            return {
              isValid: false,
              error: "All node values must be integers",
            };
          }
          if (minVal !== undefined && item < minVal) {
            return {
              isValid: false,
              error: `Node values must be >= ${minVal}`,
            };
          }
          if (maxVal !== undefined && item > maxVal) {
            return {
              isValid: false,
              error: `Node values must be <= ${maxVal}`,
            };
          }
        }
      }
      if (paramTypes.includes("CyclicListNode")) {
        const pos = inp.pos;
        if (pos !== undefined && pos !== null) {
          if (typeof pos !== "number" || !Number.isInteger(pos)) {
            return {
              isValid: false,
              error: "pos must be an integer (e.g. -1 for no cycle)",
            };
          }
          if (pos < -1 || pos >= inp.list.length) {
            return {
              isValid: false,
              error: `pos must be between -1 and ${inp.list.length - 1}`,
            };
          }
        }
      }
      return { isValid: true };
    }

    if (paramTypes.includes("number[]")) {
      if (!inp || !Array.isArray(inp.nums)) {
        return { isValid: false, error: 'Input must include a "nums" array' };
      }
      if (inp.nums.length < minLen || inp.nums.length > maxLen) {
        return {
          isValid: false,
          error: `Array length must be between ${minLen} and ${maxLen} for visualization`,
        };
      }
      const n = inp.nums.length - 1;
      for (const x of inp.nums) {
        if (typeof x !== "number" || !Number.isInteger(x) || x < 1 || x > n) {
          return {
            isValid: false,
            error: `All values in nums must be integers between 1 and ${n}`,
          };
        }
      }
      return { isValid: true };
    }

    if (paramTypes.includes("number")) {
      const val = typeof inp?.n === "number" ? inp.n : inp;
      if (
        typeof val !== "number" ||
        !Number.isInteger(val) ||
        (minVal !== undefined && val < minVal)
      ) {
        return {
          isValid: false,
          error: `Input must be an integer >= ${minVal ?? 1}`,
        };
      }
      if (maxVal !== undefined && val > maxVal) {
        return { isValid: false, error: `Input cannot exceed ${maxVal}` };
      }
      return { isValid: true };
    }

    return { isValid: true };
  };

  return {
    id,
    title,
    order,
    dataStructureCategory,
    category,
    difficulty,
    visualizerType,
    description,
    examples,
    constraints,
    starterCode: starterCode || starterCodes?.typescript || "",
    starterCodes,
    testCases,
    paramTypes,
    returnType,
    oracle,
    buildInput,
    validate,
    validateInput,
  };
}
