import {
  ListNode,
  ProblemDef,
  ProblemInput,
  ValidationResult,
  InputValidationResult,
  TestCase,
} from '@/types';
import {
  createLinkedList,
  linkedListToArray,
} from '@/lib/data-structures/linked-list';
import {
  TreeNode,
  createBinaryTree,
  binaryTreeToArray,
} from '@/lib/data-structures/tree';
import { getNodeId } from '@/lib/tracker/proxy-node';
import { ProblemEngineConfig, UniversalTestCase } from '@/lib/db/models/Problem';

export interface DeserializedInputResult {
  args: unknown[];
  primaryStructure: unknown;
  problemInput: ProblemInput;
}

/**
 * Universal Driver Factory for Multi-Data Structure Algorithms
 * Handles Arrays, Linked Lists, Trees, Graphs, DP, and Scalars.
 */
export class UniversalEngineDriver {
  private config: ProblemEngineConfig;

  constructor(config: ProblemEngineConfig) {
    this.config = config;
  }

  /**
   * Deserializes raw JSON testcase input into live typed arguments according to paramTypes.
   */
  public deserializeInput(rawInput: unknown): DeserializedInputResult {
    const paramTypes =
      this.config.paramTypes ||
      this.config.params?.map((p) => p.type) ||
      ['ListNode'];
    const args: unknown[] = [];
    let primaryStructure: unknown = null;
    let problemInput: ProblemInput = { type: 'explicit', head: null };

    // Normalize rawInput: can be a dictionary of named params, an array of arguments, or a single primitive
    const paramValues: unknown[] = [];
    if (paramTypes.length === 1) {
      if (
        typeof rawInput === 'object' &&
        rawInput !== null &&
        !Array.isArray(rawInput) &&
        !('values' in rawInput && 'pos' in rawInput)
      ) {
        // e.g. { head: [1,2,3] } or { n: 19 }
        const values = Object.values(rawInput as Record<string, unknown>);
        paramValues.push(values.length > 0 ? values[0] : rawInput);
      } else {
        paramValues.push(rawInput);
      }
    } else {
      if (Array.isArray(rawInput)) {
        paramValues.push(...rawInput);
      } else if (typeof rawInput === 'object' && rawInput !== null) {
        paramValues.push(...Object.values(rawInput as Record<string, unknown>));
      } else {
        paramValues.push(rawInput);
      }
    }

    // Process each parameter according to its declared type
    for (let i = 0; i < paramTypes.length; i++) {
      const pType = paramTypes[i];
      const val = paramValues[i];

      if (pType === 'ListNode') {
        const arr = Array.isArray(val) ? val : [];
        const list = createLinkedList(arr);
        args.push(list);
        if (!primaryStructure) {
          primaryStructure = list;
          problemInput = { type: 'explicit', head: list };
        }
      } else if (pType === 'CyclicListNode') {
        let arr: number[] = [];
        let pos = -1;
        if (typeof val === 'object' && val !== null && 'values' in val) {
          arr = Array.isArray((val as any).values) ? (val as any).values : [];
          pos = typeof (val as any).pos === 'number' ? (val as any).pos : -1;
        } else if (Array.isArray(val)) {
          arr = val;
        }
        const list = createLinkedList(arr, pos);
        args.push(list);
        if (!primaryStructure) {
          primaryStructure = list;
          problemInput = { type: 'explicit', head: list };
        }
      } else if (pType === 'BinaryTreeNode' || pType === 'TreeNode') {
        const arr = Array.isArray(val) ? val : [];
        const tree = createBinaryTree(arr);
        args.push(tree);
        if (!primaryStructure) {
          primaryStructure = tree;
          problemInput = { type: 'explicit', head: tree as any };
        }
      } else if (pType === 'number[]' || pType === 'string[]') {
        const arr = Array.isArray(val) ? [...val] : [];
        args.push(arr);
        if (!primaryStructure) {
          primaryStructure = arr;
          problemInput = {
            type: 'implicit',
            getNext: (curr: number) => (curr >= 0 && curr < arr.length ? arr[curr] : null),
            initialValue: arr.length > 0 ? arr[0] : 0,
          };
        }
      } else {
        // Scalar number, string, boolean, etc.
        args.push(val);
        if (!primaryStructure && typeof val === 'number') {
          primaryStructure = val;
        }
      }
    }

    return { args, primaryStructure, problemInput };
  }

  /**
   * Serializes output value into generic JSON representation based on returnType.
   */
  public serializeOutput(output: unknown, mutatedPrimary?: unknown): unknown {
    const returnType =
      this.config.returnType ||
      this.config.returnContract?.type ||
      'ListNode';

    // Handle in-place mutation problems where function returns void / undefined
    if (returnType === 'void-mutate' || returnType === 'void-mutated-head') {
      const target = mutatedPrimary !== undefined ? mutatedPrimary : output;
      if (this.isListNodeLike(target)) {
        return {
          __type: 'ListNode',
          values: linkedListToArray(target as ListNode).values,
        };
      }
      return target;
    }

    if (returnType === 'ListNode') {
      if (this.isListNodeLike(output)) {
        return {
          __type: 'ListNode',
          values: linkedListToArray(output as ListNode).values,
        };
      }
      return output === null ? null : output;
    }

    if (returnType === 'BinaryTreeNode' || returnType === 'TreeNode') {
      if (output instanceof TreeNode || (typeof output === 'object' && output !== null && ('val' in output))) {
        return {
          __type: 'BinaryTreeNode',
          values: binaryTreeToArray(output as TreeNode),
        };
      }
      return output === null ? [] : output;
    }

    if (returnType === 'ListNodeRef') {
      return output;
    }

    return output;
  }

  /**
   * Universal Validator: strictly validates actual execution output against expected DB output.
   */
  public validate(actualOutput: unknown, expectedOutput: unknown, mutatedPrimary?: unknown): ValidationResult {
    const returnType =
      this.config.returnType ||
      this.config.returnContract?.type ||
      'ListNode';

    // 1. In-place mutation (e.g. reorder-list, sort array)
    if (returnType === 'void-mutate' || returnType === 'void-mutated-head') {
      const target = mutatedPrimary !== undefined ? mutatedPrimary : actualOutput;
      const actualArr = this.isListNodeLike(target)
        ? linkedListToArray(target as ListNode).values
        : Array.isArray(target)
        ? target
        : (target as any)?.values || target;

      const expectedArr = Array.isArray(expectedOutput)
        ? expectedOutput
        : (expectedOutput as any)?.values || expectedOutput;

      const passed = JSON.stringify(actualArr) === JSON.stringify(expectedArr);
      return {
        passed,
        message: passed
          ? 'Passed in-place mutation validation'
          : `Expected ${JSON.stringify(expectedArr)}, but got ${JSON.stringify(actualArr)}`,
      };
    }

    // 2. Linked list return
    if (returnType === 'ListNode') {
      const actualArr = this.isListNodeLike(actualOutput)
        ? linkedListToArray(actualOutput as ListNode).values
        : Array.isArray(actualOutput)
        ? actualOutput
        : (actualOutput as any)?.values || actualOutput;

      const expectedArr = Array.isArray(expectedOutput)
        ? expectedOutput
        : (expectedOutput as any)?.values || expectedOutput;

      const passed = JSON.stringify(actualArr) === JSON.stringify(expectedArr);
      return {
        passed,
        message: passed
          ? 'Passed linked list validation'
          : `Expected [${expectedArr}], but got [${actualArr}]`,
      };
    }

    // 3. Binary Tree return
    if (returnType === 'BinaryTreeNode' || returnType === 'TreeNode') {
      const actualArr = (actualOutput instanceof TreeNode || (typeof actualOutput === 'object' && actualOutput !== null))
        ? binaryTreeToArray(actualOutput as TreeNode)
        : actualOutput;

      const expectedArr = Array.isArray(expectedOutput) ? expectedOutput : [];
      const passed = JSON.stringify(actualArr) === JSON.stringify(expectedArr);
      return {
        passed,
        message: passed
          ? 'Passed binary tree validation'
          : `Expected ${JSON.stringify(expectedArr)}, but got ${JSON.stringify(actualArr)}`,
      };
    }

    // 4. Node Reference return (e.g. linked-list-cycle-ii)
    if (returnType === 'ListNodeRef') {
      const actualNodeId = getNodeId(actualOutput);
      const expectedNodeId = getNodeId(expectedOutput);
      const passed = actualNodeId === expectedNodeId;
      return {
        passed,
        message: passed
          ? 'Passed node reference validation'
          : `Expected node ID ${expectedNodeId}, but got ${actualNodeId}`,
      };
    }

    // 5. Strict boolean return (no falsey coercion)
    if (returnType === 'boolean') {
      const passed = actualOutput === expectedOutput;
      return {
        passed,
        message: passed
          ? 'Passed boolean validation'
          : `Expected ${expectedOutput}, but got ${actualOutput}`,
      };
    }

    // 6. Generic deep equality (numbers, arrays, strings)
    const passed = JSON.stringify(actualOutput) === JSON.stringify(expectedOutput);
    return {
      passed,
      message: passed
        ? 'Passed validation'
        : `Expected ${JSON.stringify(expectedOutput)}, but got ${JSON.stringify(actualOutput)}`,
    };
  }

  /**
   * Helper to identify ListNode shapes
   */
  private isListNodeLike(val: unknown): boolean {
    return (
      typeof val === 'object' &&
      val !== null &&
      'val' in val &&
      'next' in val
    );
  }
}

/**
 * Creates a complete ProblemDef adapter from universal DB schema
 */
export function createUniversalProblemDef(
  slug: string,
  title: string,
  difficulty: 'Easy' | 'Medium' | 'Hard',
  topic: string,
  description: string,
  starterCodeMap: { typescript: string; javascript: string; cpp: string },
  testCases: UniversalTestCase[],
  engineConfig: ProblemEngineConfig
): ProblemDef {
  const driver = new UniversalEngineDriver(engineConfig);

  const adaptedTestCases: TestCase[] = testCases.map((tc, idx) => ({
    id: tc.id || `tc-${idx + 1}`,
    name: tc.name || `Case ${idx + 1}`,
    input: tc.input as any,
    rawInput: tc.input as any,
    expected: tc.expected,
  }));

  return {
    id: slug,
    title,
    difficulty,
    category: topic as any,
    dataStructureCategory: (topic === 'Tree' ? 'Tree' : topic === 'Array' ? 'Array' : 'LinkedList') as any,
    visualizerType: (engineConfig.visualizerInstructions?.type || 'linked-list') as any,
    description,
    examples: [],
    constraints: [],
    starterCode: starterCodeMap.typescript || starterCodeMap.javascript,
    starterCodes: starterCodeMap,
    fnName: engineConfig.fnName,
    testCases: adaptedTestCases,
    paramTypes: engineConfig.paramTypes as any,
    returnType: engineConfig.returnType as any,
    buildInput: (tc: TestCase) => {
      const { problemInput } = driver.deserializeInput(tc.input);
      return problemInput;
    },
    validate: (actual: unknown, ctx: any) => {
      return driver.validate(actual, ctx.testCase.expected, ctx.input?.head);
    },
    validateInput: () => ({ isValid: true }),
    oracle: (_input: unknown) => {
      // Universal fallback oracle or pass-through
      return undefined;
    },
  };
}
