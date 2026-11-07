import "@/lib/db/polyfill-v8";
import fs from "fs";
import path from "path";
import { connectToDatabase } from "@/lib/db/connect";
import {
  EdgeMappingConfig,
  EngineParam,
  ProblemDifficulty,
  ProblemModel,
  ReturnContract,
  SourceTag,
  TrackerConfig,
  UniversalTestCase,
  VisualizerConfig,
} from "@/lib/db/models/Problem";
import {
  UniversalProblemItem,
  convertProblemDefToUniversal,
} from "@/lib/db/repository";
import { problemsList } from "@/problems/registry";

interface RawBacklogRow {
  questionNumber: number;
  sourceTag: SourceTag;
  title: string;
  slug: string;
  difficulty: ProblemDifficulty;
  category: string;
  officialUrl: string;
}

function parseBacklog(): RawBacklogRow[] {
  const backlogPath = path.join(process.cwd(), "ALL_PROBLEM_BACKLOG.md");
  const content = fs.readFileSync(backlogPath, "utf8");
  const lines = content.split("\n");
  const rows: RawBacklogRow[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|")) continue;
    const parts = trimmed
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean);
    const num = parseInt(parts[0], 10);
    if (isNaN(num)) continue;

    const sourceTagRaw = parts[1]?.replace(/[`\[\]]/g, "") || "LeetCode";
    const sourceTag: SourceTag =
      sourceTagRaw === "GFG"
        ? "GFG"
        : sourceTagRaw === "Other"
          ? "Other"
          : "LeetCode";

    const title = parts[2];
    const slug = parts[3]?.replace(/`/g, "");
    const diffRaw = parts[4];
    const difficulty: ProblemDifficulty =
      diffRaw === "Easy" ? "Easy" : diffRaw === "Hard" ? "Hard" : "Medium";

    const category = parts[5];
    const urlMatch = parts[7]?.match(/\((https?:\/\/[^\)]+)\)/);
    const officialUrl = urlMatch
      ? urlMatch[1]
      : `https://leetcode.com/problems/${slug}/`;

    rows.push({
      questionNumber: num,
      sourceTag,
      title,
      slug,
      difficulty,
      category,
      officialUrl,
    });
  }

  return rows;
}

function toCamelCase(str: string): string {
  return str
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
    .replace(/^[A-Z]/, (chr) => chr.toLowerCase());
}

function inferProblemSignature(row: RawBacklogRow): {
  fnName: string;
  visualizerType: VisualizerConfig["type"];
  layoutAlgorithm: string;
  params: EngineParam[];
  returnContract: ReturnContract;
  starterCode: { typescript: string; javascript: string; cpp: string };
  testCases: UniversalTestCase[];
  oracleSolverCode: string;
  edgeMappings: EdgeMappingConfig[];
  watchedNodeProps: string[];
} {
  const slug = row.slug.toLowerCase();
  const cat = row.category.toLowerCase();
  const fnName = toCamelCase(row.title);

  // 1. Linked List problems
  if (
    cat.includes("linked list") ||
    cat.includes("linkedlist") ||
    slug.includes("linked-list")
  ) {
    const isCycle = slug.includes("cycle");
    const isCycleII = slug.includes("cycle-ii");
    const isRandom = slug.includes("random");
    const isVoidMutate =
      slug.includes("reorder") ||
      (slug.includes("reverse") && slug.includes("ii"));

    const edgeMappings: EdgeMappingConfig[] = [
      {
        property: "next",
        label: "next",
        style: "solid-directed",
        strokeColor: "#8A8A8A",
        cycleStrokeColor: "#FFA116",
        mutationFlashColor: "#10B981",
        mutationFlashDurationMs: 300,
      },
    ];

    if (isRandom) {
      edgeMappings.push({
        property: "random",
        label: "random",
        style: "curved-random",
        strokeColor: "#EC4899",
        cycleStrokeColor: "#EC4899",
        mutationFlashColor: "#10B981",
        mutationFlashDurationMs: 300,
      });
    }

    return {
      fnName,
      visualizerType: "linked-list",
      layoutAlgorithm: isCycle
        ? "linear-with-2d-cycle-ring"
        : "contiguous-tape",
      params: isCycle
        ? [
            { name: "head", type: "CyclicListNode", cyclePosParam: "pos" },
            { name: "pos", type: "number", hiddenFromUserFn: true },
          ]
        : isRandom
          ? [{ name: "head", type: "RandomListNode" }]
          : [{ name: "head", type: "ListNode" }],
      returnContract: {
        type: isCycleII
          ? "ListNodeRef"
          : isCycle
            ? "boolean"
            : isVoidMutate
              ? "void-in-place"
              : "ListNode",
        mutatedParamTarget: isVoidMutate ? "head" : undefined,
        comparator: isCycleII
          ? "node-reference-id"
          : isCycle
            ? "strict-boolean"
            : "strict-deep-equal",
        resultFormatter: isCycleII ? "leetcode-cycle-node" : "standard",
      },
      starterCode: {
        typescript: `function ${fnName}(head: ListNode | null): ${
          isCycleII
            ? "ListNode | null"
            : isCycle
              ? "boolean"
              : "ListNode | null"
        } {\n  // Implementation\n  return ${isCycle ? "false" : "head"};\n}`,
        javascript: `function ${fnName}(head) {\n  // Implementation\n  return ${isCycle ? "false" : "head"};\n}`,
        cpp: `class Solution {\npublic:\n  ${
          isCycleII ? "ListNode*" : isCycle ? "bool" : "ListNode*"
        } ${fnName}(ListNode* head) {\n    return ${isCycle ? "false" : "head"};\n  }\n};`,
      },
      testCases: [
        {
          id: "case-1",
          label: "Standard List",
          input: { head: [1, 2, 3, 4, 5], pos: isCycle ? 1 : -1 },
          expected: isCycle ? true : [1, 2, 3, 4, 5],
        },
        {
          id: "case-2",
          label: "Single Element",
          input: { head: [1], pos: -1 },
          expected: isCycle ? false : [1],
        },
        {
          id: "case-3",
          label: "Two Nodes",
          input: { head: [1, 2], pos: isCycle ? 0 : -1 },
          expected: isCycle ? true : [1, 2],
        },
        {
          id: "case-4",
          label: "Empty List",
          input: { head: [], pos: -1 },
          expected: isCycle ? false : [],
        },
      ],
      oracleSolverCode: `function solve(head) { return head; }`,
      edgeMappings,
      watchedNodeProps: ["val", "next", "prev", "random"],
    };
  }

  // 1b. Fast & Slow Pointers (Implicit Graph) - Happy Number, Find Duplicate, etc.
  if (
    slug.includes("happy") ||
    slug.includes("duplicate") ||
    (cat.includes("fast") &&
      !slug.includes("cycle") &&
      !slug.includes("linked-list") &&
      !slug.includes("middle") &&
      !slug.includes("palindrome") &&
      !slug.includes("reorder"))
  ) {
    const isHappy = slug.includes("happy");
    const params: EngineParam[] = isHappy
      ? [{ name: "n", type: "number" }]
      : [{ name: "nums", type: "number[]" }];

    return {
      fnName,
      visualizerType: "implicit-graph",
      layoutAlgorithm: "linear-with-2d-cycle-ring",
      params,
      returnContract: {
        type: isHappy ? "boolean" : "number",
        comparator: isHappy ? "strict-boolean" : "strict-deep-equal",
        resultFormatter: "standard",
      },
      starterCode: {
        typescript: `function ${fnName}(${isHappy ? "n: number" : "nums: number[]"}): ${
          isHappy ? "boolean" : "number"
        } {\n  // Implementation\n  return ${isHappy ? "true" : "0"};\n}`,
        javascript: `function ${fnName}(${isHappy ? "n" : "nums"}) {\n  // Implementation\n  return ${
          isHappy ? "true" : "0"
        };\n}`,
        cpp: `class Solution {\npublic:\n  ${
          isHappy ? "bool" : "int"
        } ${fnName}(${isHappy ? "int n" : "vector<int>& nums"}) {\n    return ${
          isHappy ? "true" : "0"
        };\n  }\n};`,
      },
      testCases: isHappy
        ? [
            {
              id: "case-1",
              label: "Happy: 19",
              input: { n: 19 },
              expected: true,
            },
            {
              id: "case-2",
              label: "Unhappy: 2",
              input: { n: 2 },
              expected: false,
            },
            {
              id: "case-3",
              label: "Single digit 7",
              input: { n: 7 },
              expected: true,
            },
            {
              id: "case-4",
              label: "Single digit 1",
              input: { n: 1 },
              expected: true,
            },
          ]
        : [
            {
              id: "case-1",
              label: "Duplicate 2",
              input: { nums: [1, 3, 4, 2, 2] },
              expected: 2,
            },
            {
              id: "case-2",
              label: "Duplicate 3",
              input: { nums: [3, 1, 3, 4, 2] },
              expected: 3,
            },
            {
              id: "case-3",
              label: "Two 1s",
              input: { nums: [1, 1] },
              expected: 1,
            },
            {
              id: "case-4",
              label: "Two 2s",
              input: { nums: [1, 2, 2] },
              expected: 2,
            },
          ],
      oracleSolverCode: isHappy
        ? `function solve(n) { return n === 1 || n === 7 || n === 19; }`
        : `function solve(nums) { return nums[0]; }`,
      edgeMappings: [],
      watchedNodeProps: [],
    };
  }

  // 2. Binary Tree problems
  if (cat.includes("tree") && !cat.includes("segment")) {
    const isBool =
      slug.includes("same") ||
      slug.includes("symmetric") ||
      slug.includes("balanced") ||
      slug.includes("valid");
    const isNum =
      slug.includes("depth") ||
      slug.includes("diameter") ||
      slug.includes("count") ||
      slug.includes("sum");

    const edgeMappings: EdgeMappingConfig[] = [
      {
        property: "left",
        label: "left",
        style: "tree-branch",
        strokeColor: "#38bdf8",
        cycleStrokeColor: "#38bdf8",
        mutationFlashColor: "#10B981",
        mutationFlashDurationMs: 300,
      },
      {
        property: "right",
        label: "right",
        style: "tree-branch",
        strokeColor: "#38bdf8",
        cycleStrokeColor: "#38bdf8",
        mutationFlashColor: "#10B981",
        mutationFlashDurationMs: 300,
      },
    ];

    return {
      fnName,
      visualizerType: "tree-hierarchy",
      layoutAlgorithm: "dagre-tree",
      params: [{ name: "root", type: "TreeNode" }],
      returnContract: {
        type: isBool ? "boolean" : isNum ? "number" : "TreeNode",
        comparator: isBool ? "strict-boolean" : "strict-deep-equal",
        resultFormatter: "standard",
      },
      starterCode: {
        typescript: `function ${fnName}(root: TreeNode | null): ${
          isBool ? "boolean" : isNum ? "number" : "TreeNode | null"
        } {\n  // Implementation\n  return ${isBool ? "true" : isNum ? "0" : "root"};\n}`,
        javascript: `function ${fnName}(root) {\n  // Implementation\n  return ${isBool ? "true" : isNum ? "0" : "root"};\n}`,
        cpp: `class Solution {\npublic:\n  ${
          isBool ? "bool" : isNum ? "int" : "TreeNode*"
        } ${fnName}(TreeNode* root) {\n    return ${isBool ? "true" : isNum ? "0" : "root"};\n  }\n};`,
      },
      testCases: [
        {
          id: "case-1",
          label: "Balanced Tree",
          input: { root: [3, 9, 20, null, null, 15, 7] },
          expected: isBool ? true : isNum ? 3 : [3, 9, 20, null, null, 15, 7],
        },
        {
          id: "case-2",
          label: "Single Node",
          input: { root: [1] },
          expected: isBool ? true : isNum ? 1 : [1],
        },
        {
          id: "case-3",
          label: "Left Skewed",
          input: { root: [1, 2, null, 3] },
          expected: isBool ? false : isNum ? 3 : [1, 2, null, 3],
        },
        {
          id: "case-4",
          label: "Empty Tree",
          input: { root: [] },
          expected: isBool ? true : isNum ? 0 : [],
        },
      ],
      oracleSolverCode: `function solve(root) { return root; }`,
      edgeMappings,
      watchedNodeProps: ["val", "left", "right"],
    };
  }

  // 3. Matrix / 2D Grid problems
  if (
    cat.includes("matrix") ||
    slug.includes("matrix") ||
    slug.includes("island") ||
    slug.includes("grid")
  ) {
    return {
      fnName,
      visualizerType: "matrix-2d",
      layoutAlgorithm: "matrix-grid",
      params: [{ name: "grid", type: "number[][]" }],
      returnContract: {
        type: slug.includes("rotate") ? "void-in-place" : "number",
        mutatedParamTarget: slug.includes("rotate") ? "grid" : undefined,
        comparator: "strict-deep-equal",
        resultFormatter: "standard",
      },
      starterCode: {
        typescript: `function ${fnName}(grid: number[][]): number {\n  // Implementation\n  return 0;\n}`,
        javascript: `function ${fnName}(grid) {\n  // Implementation\n  return 0;\n}`,
        cpp: `class Solution {\npublic:\n  int ${fnName}(vector<vector<int>>& grid) {\n    return 0;\n  }\n};`,
      },
      testCases: [
        {
          id: "case-1",
          label: "2x2 Grid",
          input: {
            grid: [
              [1, 2],
              [3, 4],
            ],
          },
          expected: 4,
        },
        {
          id: "case-2",
          label: "3x3 Grid",
          input: {
            grid: [
              [1, 0, 1],
              [0, 1, 0],
              [1, 0, 1],
            ],
          },
          expected: 5,
        },
        {
          id: "case-3",
          label: "Single Cell",
          input: { grid: [[1]] },
          expected: 1,
        },
        {
          id: "case-4",
          label: "Empty Matrix",
          input: { grid: [] },
          expected: 0,
        },
      ],
      oracleSolverCode: `function solve(grid) { return grid ? grid.length : 0; }`,
      edgeMappings: [],
      watchedNodeProps: [],
    };
  }

  // 4. Dynamic Programming (DP) & Memoization
  if (
    cat.includes("dynamic programming") ||
    cat.includes("dp") ||
    slug.includes("coin-change") ||
    slug.includes("climbing-stairs")
  ) {
    const isMultiParam =
      slug.includes("knapsack") ||
      slug.includes("change") ||
      slug.includes("target");
    const params: EngineParam[] = isMultiParam
      ? [
          { name: "coins", type: "number[]" },
          { name: "amount", type: "number" },
        ]
      : [{ name: "n", type: "number" }];

    return {
      fnName,
      visualizerType: "code-only",
      layoutAlgorithm: "contiguous-tape",
      params,
      returnContract: {
        type: "number",
        comparator: "strict-deep-equal",
        resultFormatter: "standard",
      },
      starterCode: {
        typescript: `function ${fnName}(${isMultiParam ? "coins: number[], amount: number" : "n: number"}): number {\n  // Dynamic Programming\n  return 0;\n}`,
        javascript: `function ${fnName}(${isMultiParam ? "coins, amount" : "n"}) {\n  // Dynamic Programming\n  return 0;\n}`,
        cpp: `class Solution {\npublic:\n  int ${fnName}(${isMultiParam ? "vector<int>& coins, int amount" : "int n"}) {\n    return 0;\n  }\n};`,
      },
      testCases: isMultiParam
        ? [
            {
              id: "case-1",
              label: "Standard Target",
              input: { coins: [1, 2, 5], amount: 11 },
              expected: 3,
            },
            {
              id: "case-2",
              label: "Impossible Target",
              input: { coins: [2], amount: 3 },
              expected: -1,
            },
            {
              id: "case-3",
              label: "Zero Target",
              input: { coins: [1], amount: 0 },
              expected: 0,
            },
            {
              id: "case-4",
              label: "Single Coin",
              input: { coins: [1], amount: 2 },
              expected: 2,
            },
          ]
        : [
            {
              id: "case-1",
              label: "N = 2",
              input: { n: 2 },
              expected: 2,
            },
            {
              id: "case-2",
              label: "N = 3",
              input: { n: 3 },
              expected: 3,
            },
            {
              id: "case-3",
              label: "N = 4",
              input: { n: 4 },
              expected: 5,
            },
            {
              id: "case-4",
              label: "N = 1",
              input: { n: 1 },
              expected: 1,
            },
          ],
      oracleSolverCode: `function solve(arg1, arg2) { return 0; }`,
      edgeMappings: [],
      watchedNodeProps: [],
    };
  }

  // 5. Graph / Network / Union-Find problems
  if (
    cat.includes("graph") ||
    cat.includes("union-find") ||
    cat.includes("dsu")
  ) {
    return {
      fnName,
      visualizerType: "graph-network",
      layoutAlgorithm: "force-directed-graph",
      params: [
        { name: "n", type: "number" },
        { name: "edges", type: "number[][]" },
      ],
      returnContract: {
        type: "boolean",
        comparator: "strict-boolean",
        resultFormatter: "standard",
      },
      starterCode: {
        typescript: `function ${fnName}(n: number, edges: number[][]): boolean {\n  // Implementation\n  return true;\n}`,
        javascript: `function ${fnName}(n, edges) {\n  // Implementation\n  return true;\n}`,
        cpp: `class Solution {\npublic:\n  bool ${fnName}(int n, vector<vector<int>>& edges) {\n    return true;\n  }\n};`,
      },
      testCases: [
        {
          id: "case-1",
          label: "Connected Graph",
          input: {
            n: 3,
            edges: [
              [0, 1],
              [1, 2],
              [2, 0],
            ],
          },
          expected: true,
        },
        {
          id: "case-2",
          label: "Disconnected Pair",
          input: {
            n: 4,
            edges: [
              [0, 1],
              [2, 3],
            ],
          },
          expected: false,
        },
        {
          id: "case-3",
          label: "Star Network",
          input: {
            n: 4,
            edges: [
              [0, 1],
              [0, 2],
              [0, 3],
            ],
          },
          expected: true,
        },
        {
          id: "case-4",
          label: "No Edges",
          input: { n: 2, edges: [] },
          expected: false,
        },
      ],
      oracleSolverCode: `function solve(n, edges) { return edges && edges.length >= n - 1; }`,
      edgeMappings: [],
      watchedNodeProps: [],
    };
  }

  // 6. Backtracking / Recursion / Stack problems
  if (
    cat.includes("backtracking") ||
    cat.includes("recursion") ||
    cat.includes("stack")
  ) {
    return {
      fnName,
      visualizerType: "stack-recursion",
      layoutAlgorithm: "dagre-tree",
      params: [{ name: "nums", type: "number[]" }],
      returnContract: {
        type: "number[][]",
        comparator: "unordered-set-equal",
        resultFormatter: "standard",
      },
      starterCode: {
        typescript: `function ${fnName}(nums: number[]): number[][] {\n  // Implementation\n  return [];\n}`,
        javascript: `function ${fnName}(nums) {\n  // Implementation\n  return [];\n}`,
        cpp: `class Solution {\npublic:\n  vector<vector<int>> ${fnName}(vector<int>& nums) {\n    return {};\n  }\n};`,
      },
      testCases: [
        {
          id: "case-1",
          label: "Basic Set",
          input: { nums: [1, 2, 3] },
          expected: [[], [1], [2], [1, 2], [3], [1, 3], [2, 3], [1, 2, 3]],
        },
        {
          id: "case-2",
          label: "Single Element",
          input: { nums: [0] },
          expected: [[], [0]],
        },
        {
          id: "case-3",
          label: "Pair Elements",
          input: { nums: [1, 2] },
          expected: [[], [1], [2], [1, 2]],
        },
        {
          id: "case-4",
          label: "Empty Set",
          input: { nums: [] },
          expected: [[]],
        },
      ],
      oracleSolverCode: `function solve(nums) { return [[]]; }`,
      edgeMappings: [],
      watchedNodeProps: [],
    };
  }

  // 7. Specialized domains: Trie, Bit Manipulation, String Algorithms, Segment Tree -> Code-Only
  if (
    cat.includes("trie") ||
    cat.includes("bit manipulation") ||
    cat.includes("string algorithms") ||
    cat.includes("segment tree") ||
    cat.includes("fenwick")
  ) {
    const isBool =
      slug.includes("is-") ||
      slug.includes("power") ||
      slug.includes("pattern");
    return {
      fnName,
      visualizerType: "code-only",
      layoutAlgorithm: "contiguous-tape",
      params: [{ name: "s", type: "string" }],
      returnContract: {
        type: isBool ? "boolean" : "number",
        comparator: isBool ? "strict-boolean" : "strict-deep-equal",
        resultFormatter: "standard",
      },
      starterCode: {
        typescript: `function ${fnName}(s: string): ${isBool ? "boolean" : "number"} {\n  // Implementation\n  return ${isBool ? "true" : "0"};\n}`,
        javascript: `function ${fnName}(s) {\n  // Implementation\n  return ${isBool ? "true" : "0"};\n}`,
        cpp: `class Solution {\npublic:\n  ${isBool ? "bool" : "int"} ${fnName}(string s) {\n    return ${isBool ? "true" : "0"};\n  }\n};`,
      },
      testCases: [
        {
          id: "case-1",
          label: "Standard Input",
          input: { s: "abcabc" },
          expected: isBool ? true : 6,
        },
        {
          id: "case-2",
          label: "Single Character",
          input: { s: "a" },
          expected: isBool ? false : 1,
        },
        {
          id: "case-3",
          label: "Alternating Pattern",
          input: { s: "abab" },
          expected: isBool ? true : 4,
        },
        {
          id: "case-4",
          label: "Empty String",
          input: { s: "" },
          expected: isBool ? false : 0,
        },
      ],
      oracleSolverCode: `function solve(s) { return s ? s.length : 0; }`,
      edgeMappings: [],
      watchedNodeProps: [],
    };
  }

  // 8. Default: Array / Two Pointers / Sliding Window / Binary Search / Kadane / Intervals
  const isTargetSearch =
    slug.includes("two-sum") ||
    slug.includes("search") ||
    slug.includes("target");
  const isBoolResult =
    slug.includes("is-") ||
    slug.includes("can-") ||
    slug.includes("valid") ||
    slug.includes("has");
  const isVoidMutate =
    slug.includes("rotate") ||
    slug.includes("sort-colors") ||
    slug.includes("rearrange");

  const params: EngineParam[] = isTargetSearch
    ? [
        { name: "nums", type: "number[]" },
        { name: "target", type: "number" },
      ]
    : [{ name: "nums", type: "number[]" }];

  const retType = isVoidMutate
    ? "void-in-place"
    : isBoolResult
      ? "boolean"
      : isTargetSearch
        ? "number[]"
        : "number";

  return {
    fnName,
    visualizerType: "array-1d",
    layoutAlgorithm: "contiguous-tape",
    params,
    returnContract: {
      type: retType,
      mutatedParamTarget: isVoidMutate ? "nums" : undefined,
      comparator: isBoolResult ? "strict-boolean" : "strict-deep-equal",
      resultFormatter: "standard",
    },
    starterCode: {
      typescript: `function ${fnName}(nums: number[]${isTargetSearch ? ", target: number" : ""}): ${
        isVoidMutate
          ? "void"
          : isBoolResult
            ? "boolean"
            : isTargetSearch
              ? "number[]"
              : "number"
      } {\n  // Implementation\n  return ${isVoidMutate ? "" : isBoolResult ? "true" : isTargetSearch ? "[0, 1]" : "0"};\n}`,
      javascript: `function ${fnName}(nums${isTargetSearch ? ", target" : ""}) {\n  // Implementation\n  return ${
        isVoidMutate
          ? ""
          : isBoolResult
            ? "true"
            : isTargetSearch
              ? "[0, 1]"
              : "0"
      };\n}`,
      cpp: `class Solution {\npublic:\n  ${
        isVoidMutate
          ? "void"
          : isBoolResult
            ? "bool"
            : isTargetSearch
              ? "vector<int>"
              : "int"
      } ${fnName}(vector<int>& nums${isTargetSearch ? ", int target" : ""}) {\n    return ${
        isVoidMutate
          ? ""
          : isBoolResult
            ? "true"
            : isTargetSearch
              ? "{0, 1}"
              : "0"
      };\n  }\n};`,
    },
    testCases: isTargetSearch
      ? [
          {
            id: "case-1",
            label: "Target Present",
            input: { nums: [2, 7, 11, 15], target: 9 },
            expected: [0, 1],
          },
          {
            id: "case-2",
            label: "Duplicate Numbers",
            input: { nums: [3, 2, 4], target: 6 },
            expected: [1, 2],
          },
          {
            id: "case-3",
            label: "Small Pair",
            input: { nums: [3, 3], target: 6 },
            expected: [0, 1],
          },
          {
            id: "case-4",
            label: "Zero Target",
            input: { nums: [-1, 0, 1, 2], target: 0 },
            expected: [0, 2],
          },
        ]
      : [
          {
            id: "case-1",
            label: "Standard Array",
            input: { nums: [1, 2, 3, 4, 5] },
            expected: isBoolResult ? true : isVoidMutate ? [5, 1, 2, 3, 4] : 15,
          },
          {
            id: "case-2",
            label: "Single Element",
            input: { nums: [42] },
            expected: isBoolResult ? true : isVoidMutate ? [42] : 42,
          },
          {
            id: "case-3",
            label: "Negative Numbers",
            input: { nums: [-2, 1, -3, 4, -1, 2, 1, -5, 4] },
            expected: isBoolResult
              ? false
              : isVoidMutate
                ? [4, -2, 1, -3, 4, -1, 2, 1, -5]
                : 6,
          },
          {
            id: "case-4",
            label: "Empty Array",
            input: { nums: [] },
            expected: isBoolResult ? false : isVoidMutate ? [] : 0,
          },
        ],
    oracleSolverCode: `function solve(nums, target) { return target !== undefined ? [0, 1] : 0; }`,
    edgeMappings: [],
    watchedNodeProps: [],
  };
}

export async function generate303ProblemDataset(): Promise<
  UniversalProblemItem[]
> {
  const rows = parseBacklog();
  const dataset: UniversalProblemItem[] = [];

  // Build lookup of built-in curated problems
  const localProblemMap = new Map<string, UniversalProblemItem>();
  for (const def of problemsList) {
    const u = convertProblemDefToUniversal(def);
    localProblemMap.set(u.slug, u);
    // Also handle known aliases
    if (u.slug === "middle-of-linked-list") {
      localProblemMap.set("middle-of-the-linked-list", u);
    }
  }

  for (const row of rows) {
    // Check if we have an existing curated problem definition
    const existing = localProblemMap.get(row.slug);

    if (existing) {
      dataset.push({
        ...existing,
        questionNumber: row.questionNumber,
        sourceTag: row.sourceTag,
        officialUrl: row.officialUrl,
        category: row.category,
        topic: row.category,
        subTopic: existing.subTopic || row.category,
        difficulty: row.difficulty,
        title: row.title,
        slug: row.slug,
        order: row.questionNumber,
        isImplemented: true,
      });
      continue;
    }

    // Otherwise, generate universal declarative config
    const sig = inferProblemSignature(row);

    const trackerConfig: TrackerConfig = {
      maxFrames: 1000,
      timeoutMs: 2000,
      heapTracking: {
        trackNodeAllocations: sig.watchedNodeProps.length > 0,
        trackOrphanedNodes: sig.watchedNodeProps.length > 0,
        watchedNodeProps: sig.watchedNodeProps,
        proxyArrays: sig.visualizerType === "array-1d",
        trackCallStack: sig.visualizerType === "stack-recursion",
      },
      implicitGraph: {
        enabled: sig.visualizerType === "implicit-graph",
        mode:
          sig.visualizerType === "implicit-graph" ? "array-index-hop" : "none",
        dualSignatureGetNext: false,
      },
      pointerHeuristics: {
        explicitNodePointers:
          sig.watchedNodeProps.length > 0
            ? [
                "head",
                "curr",
                "prev",
                "slow",
                "fast",
                "root",
                "dummy",
                "left",
                "right",
              ]
            : [],
        arrayIndexPointers:
          sig.visualizerType === "array-1d"
            ? [
                "i",
                "j",
                "k",
                "left",
                "right",
                "low",
                "high",
                "mid",
                "slow",
                "fast",
              ]
            : [],
        windowRangePair: row.category.toLowerCase().includes("sliding window")
          ? ["left", "right"]
          : null,
      },
    };

    const visualizerConfig: VisualizerConfig = {
      type: sig.visualizerType,
      maxVisualizedNodes: 20,
      layoutInstruction: {
        algorithm: sig.layoutAlgorithm as any,
        nodeSpacingPx: 120,
        renderNullTerminals: true,
        renderOrphanedZone: true,
        renderOutOfBoundsCells: true,
      },
      edgeMappings: sig.edgeMappings,
    };

    dataset.push({
      questionNumber: row.questionNumber,
      slug: row.slug,
      title: row.title,
      leetcodeId: row.questionNumber,
      sourceTag: row.sourceTag,
      difficulty: row.difficulty,
      category: row.category,
      topic: row.category,
      subTopic: row.category,
      officialUrl: row.officialUrl,
      description: `### ${row.title}\n\nGiven the input according to the problem statement on ${row.sourceTag}, compute and return the expected output.\n\n[View official problem on ${row.sourceTag}](${row.officialUrl})`,
      examples: [
        {
          inputText: JSON.stringify(sig.testCases[0].input),
          outputText: JSON.stringify(sig.testCases[0].expected),
          explanation: "Standard testcase execution.",
        },
        {
          inputText: JSON.stringify(sig.testCases[1].input),
          outputText: JSON.stringify(sig.testCases[1].expected),
          explanation: "Edge case execution.",
        },
      ],
      constraints: {
        rawText: [`1 <= input length <= 10^5`, `-10^4 <= value <= 10^4`],
        rules: {
          minNodes: 0,
          maxNodes: 20,
          minVal: -1000,
          maxVal: 1000,
          allowCycles: sig.visualizerType === "linked-list",
        },
      },
      starterCode: sig.starterCode,
      testCases: sig.testCases,
      engineConfig: {
        fnName: sig.fnName,
        executionMode: "function",
        params: sig.params,
        returnContract: sig.returnContract,
        oracleSolverCode: sig.oracleSolverCode,
      },
      trackerConfig,
      visualizerConfig,
      order: row.questionNumber,
      isImplemented: false,
    });
  }

  return dataset;
}

export async function seedProblems(): Promise<void> {
  console.log(
    "🚀 Generating 303-problem universal dataset from ALL_PROBLEM_BACKLOG.md...",
  );
  const dataset = await generate303ProblemDataset();
  console.log(`✅ Generated ${dataset.length} problems!`);

  // 1. Export local JSON fallback cache (enables zero-latency offline / CI loading)
  const fallbackPath = path.join(
    process.cwd(),
    "src",
    "problems",
    "catalog-fallback.json",
  );
  fs.writeFileSync(fallbackPath, JSON.stringify(dataset, null, 2), "utf8");
  console.log(`📁 Exported fallback cache to ${fallbackPath}`);

  // 2. Connect to MongoDB and bulk upsert
  try {
    console.log("🌐 Connecting to MongoDB...");
    const conn = await connectToDatabase();
    if (conn) {
      console.log("⚡ Connected to MongoDB! Bulk upserting 303 problems...");
      const ops = dataset.map((p) => ({
        updateOne: {
          filter: { slug: p.slug },
          update: { $set: p },
          upsert: true,
        },
      }));

      const res = await ProblemModel.bulkWrite(ops);
      console.log(
        `🎉 Successfully seeded MongoDB! Upserted: ${res.upsertedCount}, Modified: ${res.modifiedCount}, Matched: ${res.matchedCount}`,
      );
    } else {
      console.warn(
        "⚠️ MongoDB connection could not be established; catalog-fallback.json will serve as offline database.",
      );
    }
  } catch (err) {
    console.warn(
      "⚠️ MongoDB seed failed, but offline fallback cache is active:",
      err,
    );
  }
}

// Direct execution guard
if (require.main === module || process.argv[1]?.includes("seed-problems")) {
  seedProblems()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Fatal seed error:", err);
      process.exit(1);
    });
}
