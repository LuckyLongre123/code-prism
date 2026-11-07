import {
  ListNode,
  ProblemDef,
  ProblemInput,
  ValidationResult,
  InputValidationResult,
  TestCase,
} from "@/types";
import {
  createLinkedList,
  linkedListToArray,
  getNodeAt,
  RandomListNode,
  createRandomLinkedList,
  randomLinkedListToArray,
} from "@/lib/data-structures/linked-list";
import {
  TreeNode,
  createBinaryTree,
  binaryTreeToArray,
} from "@/lib/data-structures/tree";
import { getNodeId } from "@/lib/tracker/proxy-node";
import {
  ProblemEngineConfig,
  UniversalTestCase,
  EngineParam,
  ReturnContract,
  ConstraintRules,
  ProblemConstraints,
} from "@/lib/db/models/Problem";

export interface DeserializedInputResult {
  args: unknown[];
  primaryStructure: unknown;
  problemInput: ProblemInput;
  initialArgsSnapshot?: string;
  mutatedTargetRef?: { target: unknown };
}

/**
 * Universal Driver Factory for Multi-Data Structure Algorithms
 * Handles Arrays, Linked Lists, Trees, Graphs, DP, and Scalars.
 */
export class UniversalEngineDriver {
  private config: ProblemEngineConfig;
  private constraints?: ProblemConstraints;

  constructor(config: ProblemEngineConfig, constraints?: ProblemConstraints) {
    this.config = config;
    this.constraints = constraints || config.constraints;
  }

  /**
   * Deserializes raw JSON testcase input into live typed arguments according to declarative engineConfig.
   */
  public deserializeInput(rawInput: unknown): DeserializedInputResult {
    const params: EngineParam[] =
      this.config.params && this.config.params.length > 0
        ? this.config.params
        : this.config.paramTypes
          ? this.config.paramTypes.map((type, idx) => ({
              name: `arg${idx}`,
              type,
            }))
          : [{ name: "head", type: "ListNode" }];

    // Normalize rawInput into key-value map
    const rawMap: Record<string, unknown> = {};

    let unwrappedInput = rawInput;
    if (
      typeof rawInput === "object" &&
      rawInput !== null &&
      "input" in rawInput &&
      !("values" in (rawInput as any)) &&
      !("list" in (rawInput as any)) &&
      !("head" in (rawInput as any))
    ) {
      unwrappedInput = (rawInput as any).input;
    }

    if (
      typeof unwrappedInput === "object" &&
      unwrappedInput !== null &&
      !Array.isArray(unwrappedInput)
    ) {
      const obj = unwrappedInput as Record<string, unknown>;
      // Check legacy wrappers: { values: [...], pos: 1 } or { list: [...], pos: 1 } or { head: [...] }
      if (
        ("values" in obj || "list" in obj || "head" in obj) &&
        params.length > 0 &&
        (params[0].type === "ListNode" || params[0].type === "CyclicListNode")
      ) {
        rawMap[params[0].name] =
          obj[params[0].name] ?? obj.values ?? obj.list ?? obj.head;
        if ("pos" in obj) {
          rawMap.pos = obj.pos;
        }
      } else {
        Object.assign(rawMap, obj);
      }
    } else if (Array.isArray(unwrappedInput)) {
      if (params.length === 1) {
        // Single array parameter (e.g. nums: number[], head: ListNode)
        rawMap[params[0].name] = unwrappedInput;
      } else {
        // Positional arguments
        for (let i = 0; i < params.length; i++) {
          rawMap[params[i].name] = unwrappedInput[i];
        }
      }
    } else {
      // Primitive scalar
      if (params.length > 0) {
        rawMap[params[0].name] = unwrappedInput;
      }
    }

    const args: unknown[] = [];
    let primaryStructure: unknown = null;
    const hasLinkedListParam = params.some((p) =>
      ["ListNode", "CyclicListNode", "RandomListNode"].includes(p.type),
    );
    let problemInput: ProblemInput = hasLinkedListParam
      ? { type: "explicit", head: null }
      : ({ type: "universal", args } as any);
    const mutatedTargetRef: { target: unknown } = { target: null };

    // Record mutated param target if declared
    const mutatedTargetName = this.config.returnContract?.mutatedParamTarget;

    for (let i = 0; i < params.length; i++) {
      const param = params[i];
      let val = rawMap[param.name];

      // Fallback for single parameter if missing in map
      if (
        val === undefined &&
        params.length === 1 &&
        unwrappedInput !== undefined
      ) {
        val = unwrappedInput;
      }

      let constructed: unknown = null;

      if (param.type === "ListNode") {
        const arr = Array.isArray(val)
          ? val
          : Array.isArray((val as any)?.values)
            ? (val as any).values
            : Array.isArray((val as any)?.list)
              ? (val as any).list
              : Array.isArray((val as any)?.head)
                ? (val as any).head
                : [];

        // Check if cycle pos is provided in testcase input payload or rawMap
        const posParamName = param.cyclePosParam || "pos";
        let pos: number | undefined = undefined;

        if (typeof (val as any)?.pos === "number") {
          pos = (val as any).pos;
        } else if (typeof rawMap[posParamName] === "number") {
          pos = rawMap[posParamName] as number;
        } else if (typeof rawMap.pos === "number") {
          pos = rawMap.pos as number;
        } else if (
          typeof unwrappedInput === "object" &&
          unwrappedInput !== null &&
          typeof (unwrappedInput as any).pos === "number"
        ) {
          pos = (unwrappedInput as any).pos;
        } else if (
          typeof rawInput === "object" &&
          rawInput !== null &&
          typeof (rawInput as any).pos === "number"
        ) {
          pos = (rawInput as any).pos;
        }

        const list =
          pos !== undefined && pos >= 0 && arr.length > 0
            ? createLinkedList(arr, pos)
            : createLinkedList(arr);
        constructed = list;
        if (!primaryStructure) {
          primaryStructure = list;
          problemInput = { type: "explicit", head: list };
        }
      } else if (param.type === "CyclicListNode") {
        let arr: number[] = [];
        let pos = -1;

        if (Array.isArray(val)) {
          arr = val;
        } else if (typeof val === "object" && val !== null) {
          arr = Array.isArray((val as any).values)
            ? (val as any).values
            : Array.isArray((val as any).list)
              ? (val as any).list
              : [];
          if (typeof (val as any).pos === "number") {
            pos = (val as any).pos;
          }
        }

        // Check if cyclePosParam is defined in engineConfig
        const posParamName = param.cyclePosParam || "pos";
        if (typeof rawMap[posParamName] === "number") {
          pos = rawMap[posParamName] as number;
        } else if (pos === -1 && typeof rawMap.pos === "number") {
          pos = rawMap.pos as number;
        }

        const list = createLinkedList(arr, pos);
        constructed = list;
        if (!primaryStructure) {
          primaryStructure = list;
          problemInput = { type: "explicit", head: list };
        }
      } else if (param.type === "RandomListNode") {
        const arr = Array.isArray(val)
          ? (val as [number, number | null][])
          : [];
        const list = createRandomLinkedList(arr);
        constructed = list;
        if (!primaryStructure) {
          primaryStructure = list;
          problemInput = { type: "explicit", head: list as any };
        }
      } else if (param.type === "TreeNode" || param.type === "BinaryTreeNode") {
        const arr = Array.isArray(val) ? val : [];
        const tree = createBinaryTree(arr);
        constructed = tree;
        if (!primaryStructure) {
          primaryStructure = tree;
          problemInput = { type: "explicit", head: tree as any };
        }
      } else if (param.type === "number[]" || param.type === "string[]") {
        const arr = Array.isArray(val) ? [...val] : [];
        constructed = arr;
        if (!primaryStructure) {
          primaryStructure = arr;
          problemInput = {
            type: "implicit",
            getNext: (curr: number) =>
              curr >= 0 && curr < arr.length ? (arr[curr] as number) : null,
            initialValue: arr,
          };
        }
      } else if (param.type === "number[][]" || param.type === "char[][]") {
        const grid = Array.isArray(val)
          ? val.map((row) => (Array.isArray(row) ? [...row] : []))
          : [];
        constructed = grid;
        if (!primaryStructure) {
          primaryStructure = grid;
        }
      } else {
        // Scalar value (number, string, boolean)
        constructed = val;
        if (!primaryStructure && typeof val === "number") {
          primaryStructure = val;
        }
      }

      // Check if this param is the target for in-place mutation
      if (mutatedTargetName === param.name || (!mutatedTargetName && i === 0)) {
        mutatedTargetRef.target = constructed;
      }

      // Respect hiddenFromUserFn (e.g. cycle 'pos' parameter hidden from LeetCode signature)
      if (!param.hiddenFromUserFn) {
        args.push(constructed);
      }
    }

    // Safely snapshot only array arguments if readOnlyInput is required
    let initialArgsSnapshot: string | undefined = undefined;
    const rules = this.constraints?.rules || this.config.constraints?.rules;
    if (rules?.readOnlyInput) {
      initialArgsSnapshot = JSON.stringify(
        args.map((a) => (Array.isArray(a) ? a : null)),
      );
    }

    return {
      args,
      primaryStructure,
      problemInput,
      initialArgsSnapshot,
      mutatedTargetRef,
    };
  }

  /**
   * Serializes output value into generic JSON representation based on returnContract.
   */
  public serializeOutput(
    output: unknown,
    mutatedPrimary?: unknown,
    mutatedParamTarget?: unknown,
  ): unknown {
    const returnType =
      this.config.returnContract?.type || this.config.returnType || "ListNode";

    // Handle in-place mutation problems where function returns void / undefined
    if (
      returnType === "void-in-place" ||
      returnType === "void-mutate" ||
      returnType === "void-mutated-head"
    ) {
      const target =
        mutatedParamTarget !== undefined
          ? mutatedParamTarget
          : mutatedPrimary !== undefined
            ? mutatedPrimary
            : output;

      if (this.isListNodeLike(target)) {
        return {
          __type: "ListNode",
          values: linkedListToArray(target as ListNode).values,
        };
      }
      if (this.isTreeNodeLike(target)) {
        return {
          __type: "BinaryTreeNode",
          values: binaryTreeToArray(target as TreeNode),
        };
      }
      if (Array.isArray(target)) {
        return [...target];
      }
      return target;
    }

    if (returnType === "ListNode") {
      if (this.isListNodeLike(output)) {
        return {
          __type: "ListNode",
          values: linkedListToArray(output as ListNode).values,
        };
      }
      return output === null ? null : output;
    }

    if (returnType === "BinaryTreeNode" || returnType === "TreeNode") {
      if (this.isTreeNodeLike(output)) {
        return {
          __type: "BinaryTreeNode",
          values: binaryTreeToArray(output as TreeNode),
        };
      }
      return output === null ? [] : output;
    }

    if (returnType === "RandomListNode") {
      if (this.isRandomListNodeLike(output)) {
        return {
          __type: "RandomListNode",
          values: randomLinkedListToArray(output as any),
        };
      }
      return output;
    }

    if (returnType === "ListNodeRef") {
      return output;
    }

    return output;
  }

  /**
   * Universal Validator: strictly validates actual execution output against expected DB output.
   */
  public validate(
    actualOutput: unknown,
    expectedOutput: unknown,
    mutatedPrimary?: unknown,
    initialArgsSnapshot?: string,
  ): ValidationResult {
    const returnType =
      this.config.returnContract?.type || this.config.returnType || "ListNode";
    const comparator =
      this.config.returnContract?.comparator || "strict-deep-equal";

    // 1. Enforce constraints.rules.readOnlyInput (e.g., Find the Duplicate Number #42)
    const rules = this.constraints?.rules || this.config.constraints?.rules;
    if (
      rules?.readOnlyInput &&
      initialArgsSnapshot &&
      mutatedPrimary !== undefined
    ) {
      const currentJson = JSON.stringify(mutatedPrimary);
      if (
        initialArgsSnapshot.includes("[") &&
        !initialArgsSnapshot.includes(currentJson)
      ) {
        return {
          passed: false,
          message:
            "Input was mutated in-place, but this problem requires read-only input.",
        };
      }
    }

    // 2. In-place mutation (e.g. reorder-list, rotate array, sort colors)
    if (
      returnType === "void-in-place" ||
      returnType === "void-mutate" ||
      returnType === "void-mutated-head"
    ) {
      const target =
        mutatedPrimary !== undefined ? mutatedPrimary : actualOutput;

      const actualArr = this.isListNodeLike(target)
        ? linkedListToArray(target as ListNode).values
        : this.isTreeNodeLike(target)
          ? binaryTreeToArray(target as TreeNode)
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
          ? "Passed in-place mutation validation"
          : `Expected ${JSON.stringify(expectedArr)}, but got ${JSON.stringify(actualArr)}`,
      };
    }

    // 3. Node Reference comparison (e.g. linked-list-cycle-ii #40)
    if (comparator === "node-reference-id" || returnType === "ListNodeRef") {
      const isExpectedNoCycle =
        expectedOutput === null ||
        expectedOutput === "no cycle" ||
        expectedOutput === "null" ||
        expectedOutput === -1;

      if (isExpectedNoCycle) {
        const passed = actualOutput === null || actualOutput === undefined;
        return {
          passed,
          actual: actualOutput === null ? "no cycle" : actualOutput,
          message: passed
            ? "Passed node reference validation: no cycle"
            : `Expected null (no cycle), but returned a node`,
        };
      }

      if (!actualOutput) {
        return {
          passed: false,
          actual: null,
          message: `Expected cycle entrance node, but got null`,
        };
      }

      let expectedIndex: number | null = null;
      if (typeof expectedOutput === "number") {
        expectedIndex = expectedOutput;
      } else if (typeof expectedOutput === "string") {
        const match = expectedOutput.match(/index\s+(\d+)/i);
        if (match) {
          expectedIndex = parseInt(match[1], 10);
        }
      }

      let expectedTargetNode: unknown = null;
      if (expectedIndex !== null && expectedIndex >= 0 && mutatedPrimary) {
        let curr: any = mutatedPrimary;
        for (let i = 0; i < expectedIndex && curr; i++) {
          curr = curr.next;
        }
        expectedTargetNode = curr;
      } else if (this.isListNodeLike(expectedOutput)) {
        expectedTargetNode = expectedOutput;
      }

      const actualNodeId = getNodeId(actualOutput);
      const expectedNodeId =
        getNodeId(expectedTargetNode) ?? getNodeId(expectedOutput);

      const passed =
        (actualNodeId !== null &&
          expectedNodeId !== null &&
          actualNodeId === expectedNodeId) ||
        (expectedTargetNode !== null && actualOutput === expectedTargetNode) ||
        actualOutput === expectedOutput;

      const formattedActual = this.formatResult(
        actualOutput,
        undefined,
        mutatedPrimary,
      );

      return {
        passed,
        actual: formattedActual,
        message: passed
          ? "Passed node reference validation"
          : `Expected node reference ${expectedNodeId ?? (expectedIndex !== null ? `index ${expectedIndex}` : "target")}, but got ${actualNodeId ?? "different node"}`,
      };
    }

    // 4. Linked list return
    if (returnType === "ListNode") {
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
          ? "Passed linked list validation"
          : `Expected [${expectedArr}], but got [${actualArr}]`,
      };
    }

    // 5. Binary Tree return
    if (returnType === "BinaryTreeNode" || returnType === "TreeNode") {
      const actualArr = this.isTreeNodeLike(actualOutput)
        ? binaryTreeToArray(actualOutput as TreeNode)
        : actualOutput;

      const expectedArr = Array.isArray(expectedOutput) ? expectedOutput : [];
      const passed = JSON.stringify(actualArr) === JSON.stringify(expectedArr);
      return {
        passed,
        message: passed
          ? "Passed binary tree validation"
          : `Expected ${JSON.stringify(expectedArr)}, but got ${JSON.stringify(actualArr)}`,
      };
    }

    // 6. Strict boolean return (no falsey coercion)
    if (comparator === "strict-boolean" || returnType === "boolean") {
      const passed = actualOutput === expectedOutput;
      return {
        passed,
        message: passed
          ? "Passed boolean validation"
          : `Expected ${expectedOutput}, but got ${actualOutput}`,
      };
    }

    // 7. Unordered set equality
    if (comparator === "unordered-set-equal") {
      if (Array.isArray(actualOutput) && Array.isArray(expectedOutput)) {
        const sortedActual = [...actualOutput].sort();
        const sortedExpected = [...expectedOutput].sort();
        const passed =
          JSON.stringify(sortedActual) === JSON.stringify(sortedExpected);
        return {
          passed,
          message: passed
            ? "Passed unordered set validation"
            : `Expected ${JSON.stringify(expectedOutput)}, but got ${JSON.stringify(actualOutput)}`,
        };
      }
    }

    // 8. Generic deep equality with circular reference protection
    const safeStringify = (obj: unknown): string => {
      try {
        const seen = new Set<unknown>();
        return JSON.stringify(obj, (k, v) => {
          if (typeof v === "object" && v !== null) {
            if (seen.has(v)) return "[Circular]";
            seen.add(v);
          }
          return v;
        });
      } catch {
        return String(obj);
      }
    };
    const passed =
      safeStringify(actualOutput) === safeStringify(expectedOutput);
    return {
      passed,
      message: passed
        ? "Passed validation"
        : `Expected ${safeStringify(expectedOutput)}, but got ${safeStringify(actualOutput)}`,
    };
  }

  /**
   * Formats result for display according to resultFormatter configuration
   */
  public formatResult(
    output: unknown,
    cyclePos?: number,
    originalHead?: unknown,
  ): string {
    const formatter = this.config.returnContract?.resultFormatter || "standard";
    const comparator = this.config.returnContract?.comparator;

    if (
      formatter === "leetcode-cycle-node" ||
      comparator === "node-reference-id"
    ) {
      if (output === null || output === undefined) {
        return "no cycle";
      }
      if (typeof cyclePos === "number" && cyclePos >= 0) {
        return `tail connects to node index ${cyclePos}`;
      }
      if (originalHead && this.isListNodeLike(output)) {
        let curr: any = originalHead;
        let idx = 0;
        const seen = new Set<any>();
        while (curr && !seen.has(curr)) {
          if (
            curr === output ||
            (getNodeId(curr) && getNodeId(curr) === getNodeId(output))
          ) {
            return `tail connects to node index ${idx}`;
          }
          seen.add(curr);
          curr = curr.next;
          idx++;
        }
      }
      return "cycle detected";
    }

    if (output === null || output === undefined) {
      return "null";
    }
    if (this.isListNodeLike(output)) {
      return `[${linkedListToArray(output as ListNode).values.join(",")}]`;
    }
    if (this.isTreeNodeLike(output)) {
      return `[${binaryTreeToArray(output as TreeNode).join(",")}]`;
    }
    if (Array.isArray(output)) {
      return JSON.stringify(output);
    }
    return String(output);
  }

  /**
   * Validates custom user testcase inputs against problem constraint rules.
   */
  public validateConstraints(
    input: unknown,
    customRules?: ConstraintRules,
  ): InputValidationResult {
    const rules =
      customRules || this.constraints?.rules || this.config.constraints?.rules;

    if (!rules) {
      return { isValid: true };
    }

    // Extract length of input if array or list
    let len: number | null = null;
    let numbersToCheck: number[] = [];
    let cyclePos: number | undefined = undefined;

    if (Array.isArray(input)) {
      len = input.length;
      if (input.every((item) => typeof item === "number")) {
        numbersToCheck = input;
      }
    } else if (typeof input === "object" && input !== null) {
      const obj = input as Record<string, unknown>;
      if (Array.isArray(obj.values)) {
        len = obj.values.length;
        numbersToCheck = obj.values.filter(
          (v): v is number => typeof v === "number",
        );
      } else if (Array.isArray(obj.list)) {
        len = obj.list.length;
        numbersToCheck = obj.list.filter(
          (v): v is number => typeof v === "number",
        );
      } else if (Array.isArray(obj.head)) {
        len = obj.head.length;
        numbersToCheck = obj.head.filter(
          (v): v is number => typeof v === "number",
        );
      } else if (Array.isArray(obj.nums)) {
        len = obj.nums.length;
        numbersToCheck = obj.nums.filter(
          (v): v is number => typeof v === "number",
        );
      } else if (typeof obj.n === "number") {
        numbersToCheck = [obj.n];
      }

      if (typeof obj.pos === "number") {
        cyclePos = obj.pos;
      }
    } else if (typeof input === "number") {
      numbersToCheck = [input];
    }

    // Check minNodes
    if (rules.minNodes !== undefined && len !== null && len < rules.minNodes) {
      return {
        isValid: false,
        error: `Number of nodes (${len}) must be at least ${rules.minNodes}.`,
      };
    }

    // Check maxNodes (default 20 for visualizer if not explicitly defined)
    const maxNodesLimit = rules.maxNodes ?? 20;
    if (len !== null && len > maxNodesLimit) {
      return {
        isValid: false,
        error: `Number of nodes (${len}) exceeds maximum allowed of ${maxNodesLimit}.`,
      };
    }

    // Check cyclePos validity for cyclic lists
    if (cyclePos !== undefined && len !== null) {
      if (cyclePos < -1 || cyclePos >= len) {
        return {
          isValid: false,
          error: `Invalid pos: ${cyclePos}. pos must be between -1 and list.length - 1 (${len - 1}).`,
        };
      }
      if (rules.allowCycles === false && cyclePos >= 0) {
        return {
          isValid: false,
          error: "Cycles are not allowed for this problem.",
        };
      }
    }

    // Check minVal / maxVal
    for (const val of numbersToCheck) {
      if (rules.minVal !== undefined && val < rules.minVal) {
        return {
          isValid: false,
          error: `Value ${val} is below minimum allowed value of ${rules.minVal}.`,
        };
      }
      if (rules.maxVal !== undefined && val > rules.maxVal) {
        return {
          isValid: false,
          error: `Value ${val} exceeds maximum allowed value of ${rules.maxVal}.`,
        };
      }
    }

    return { isValid: true };
  }

  /**
   * Dynamic Oracle solver: evaluates engineConfig.oracleSolverCode inside a safe Function sandbox
   */
  public evaluateOracle(input: unknown, oracleSolverCode?: string): unknown {
    const code =
      oracleSolverCode ||
      this.config.oracleSolverCode ||
      this.config.oracleCode;
    if (!code) {
      return undefined;
    }

    try {
      const { args } = this.deserializeInput(input);
      const fn = new Function(
        "__inputs",
        `
        ${code}
        if (typeof solve === 'function') return solve(...__inputs);
        if (typeof solution === 'function') return solution(...__inputs);
        return null;
      `,
      );
      return fn(args);
    } catch (err) {
      console.warn("Oracle evaluation error:", err);
      return undefined;
    }
  }

  private isListNodeLike(val: unknown): boolean {
    return (
      typeof val === "object" && val !== null && "val" in val && "next" in val
    );
  }

  private isTreeNodeLike(val: unknown): boolean {
    return (
      val instanceof TreeNode ||
      (typeof val === "object" &&
        val !== null &&
        "val" in val &&
        "left" in val &&
        "right" in val)
    );
  }

  private isRandomListNodeLike(val: unknown): boolean {
    return (
      typeof val === "object" && val !== null && "val" in val && "random" in val
    );
  }
}

/**
 * Creates a complete ProblemDef adapter from universal DB schema
 */
export function createUniversalProblemDef(
  slug: string,
  title: string,
  difficulty: "Easy" | "Medium" | "Hard",
  topic: string,
  description: string,
  starterCodeMap: { typescript: string; javascript: string; cpp: string },
  testCases: UniversalTestCase[],
  engineConfig: ProblemEngineConfig,
  constraints?: ProblemConstraints,
): ProblemDef {
  const driver = new UniversalEngineDriver(engineConfig, constraints);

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
    dataStructureCategory: (topic === "Tree"
      ? "Tree"
      : topic === "Array"
        ? "Array"
        : "LinkedList") as any,
    visualizerType: (engineConfig.visualizerInstructions?.type ||
      "linked-list") as any,
    description,
    examples: [],
    constraints: constraints?.rawText || [],
    starterCode: starterCodeMap.typescript || starterCodeMap.javascript,
    starterCodes: starterCodeMap,
    fnName: engineConfig.fnName,
    testCases: adaptedTestCases,
    paramTypes: engineConfig.paramTypes as any,
    returnType: engineConfig.returnType as any,
    buildInput: (tc: any) => {
      const rawInput =
        tc && typeof tc === "object" && "input" in tc ? tc.input : tc;
      const { problemInput } = driver.deserializeInput(rawInput);
      return problemInput;
    },
    validate: (actual: unknown, ctx: any) => {
      let mutatedTarget = ctx.input?.head ?? ctx.originalInput;
      if (
        (!mutatedTarget ||
          typeof mutatedTarget !== "object" ||
          !("val" in mutatedTarget)) &&
        ctx.testCase?.input &&
        (engineConfig.paramTypes?.includes("ListNode") ||
          engineConfig.params?.some((p) => p.type === "ListNode"))
      ) {
        const deserialized = driver.deserializeInput(ctx.testCase.input);
        mutatedTarget = deserialized.mutatedTargetRef?.target ?? mutatedTarget;
      }
      return driver.validate(actual, ctx.testCase.expected, mutatedTarget);
    },
    engineConfig,
    validateInput: (input: unknown) => {
      return driver.validateConstraints(input, constraints?.rules);
    },
    oracle: (input: unknown) => {
      return driver.evaluateOracle(input, engineConfig.oracleSolverCode);
    },
  };
}
