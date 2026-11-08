/**
 * Core AlgoTrace Data Models & Generic Type System
 * Designed for multi-data structure scalability (Linked Lists, Trees, Graphs, Arrays, DP, Strings)
 */

export class ListNode {
  val: number;
  next: ListNode | null;

  constructor(val?: number, next?: ListNode | null) {
    this.val = val === undefined ? 0 : val;
    this.next = next === undefined ? null : next;
  }
}

export class TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;

  constructor(val?: number, left?: TreeNode | null, right?: TreeNode | null) {
    this.val = val === undefined ? 0 : val;
    this.left = left === undefined ? null : left;
    this.right = right === undefined ? null : right;
  }
}

export class Node {
  val: number;
  next: Node | null;
  random?: Node | null;
  left?: Node | null;
  right?: Node | null;
  neighbors?: Node[];

  constructor(val?: number, ...args: any[]) {
    this.val = val === undefined ? 0 : val;
    this.next = args[0] === undefined ? null : args[0];
    this.random = args[1] === undefined ? null : args[1];
  }
}

/**
 * Standardized Node shape for rendering and tracking.
 */
export interface NodeData {
  id: string;
  value: number;
  nextId: string | null;
  prevId?: string | null;
  randomId?: string | null;
  leftId?: string | null;
  rightId?: string | null;
  isOrphaned?: boolean;
  isOutOfBounds?: boolean;
  invalidValueMessage?: string;
  lastMutated?: { step: number; line: number };
  [key: string]: unknown;
}

/**
 * Event triggers that produce visual trace frames.
 */
export type FrameEventType =
  "init" | "line" | "mutation" | "pointer" | "return" | "error";

/**
 * Standardized Execution Trace Frame.
 *
 * ARCHITECTURAL CONTRACTS:
 * 1. Nodes map is a Record<string, NodeData> for O(1) lookups during graph render & pointer alignment.
 * 2. For v1 stability, full snapshots are stored per frame (no delta reconstruction)
 *    to eliminate synchronization bugs in time-travel scrubbers.
 */
export interface CallStackFrame {
  name: string;
  callerLine: number;
}

export interface InlineEvaluation {
  conditionResult?: boolean;
  variables: Record<string, string | number | boolean | null>;
  formattedText: string;
}

export interface SerializedMapEntry {
  key: string;
  keyType: string;
  val: unknown;
  valType: string;
}

export interface Frame {
  step: number;
  line: number;
  event: FrameEventType;
  /** Full snapshot of all active nodes keyed by node ID for O(1) canvas lookup */
  nodes: Record<string, NodeData>;
  /** Pointer locations mapped by pointer variable name, e.g. { slow: 'node_1', fast: 'node_3' } */
  pointers: Record<string, string | null>;
  /** Tracked local variables map for the variables inspection panel */
  variables: Record<string, unknown>;
  /** Explanatory narrative of this step's operation */
  message?: string;
  /** Error details if a runtime failure occurred */
  error?: {
    message: string;
    line?: number;
    stack?: string;
  };
  /** Details of pointer/edge mutation in this step for visual edge flash */
  mutatedEdge?: {
    sourceId: string;
    property: string;
    oldTargetId: string | null;
    newTargetId: string | null;
    timestamp?: number;
  };
  /** Tracked heap arrays with read/write access indices for 1D/2D visualizers */
  heapArrays?: Record<
    string,
    {
      values: unknown[];
      lastReadIndex?: number;
      lastMutatedIndex?: number;
      isOutOfBounds?: boolean;
    }
  >;
  /** Tracked recursive function call stack */
  callStack?: CallStackFrame[];
  /** Step-level stdout captured in this execution frame */
  stdout?: string[];
  /** Inline variable & condition evaluation for debugger annotations */
  inlineEvaluation?: InlineEvaluation;
  /** Serialized Map objects for HashMap inspector: { mapName: [{ key, keyType, val, valType }] } */
  _maps?: Record<string, SerializedMapEntry[]>;
}

/**
 * Discriminated union for problem inputs.
 * Supports both explicit linked-list graph nodes and implicit virtual linked lists
 * (e.g. Happy Number, Find Duplicate, Circular Array Loop) for v2 scalability.
 */
export type ProblemInput =
  | {
      type: "explicit";
      head: ListNode | null;
    }
  | {
      type: "implicit";
      getNext: (value: any) => any;
      initialValue: any;
    };

/**
 * Top-level Data Structure Category classification.
 * Scalable for v2 expansion into Trees, Graphs, Arrays, DP, etc.
 */
export type DataStructureCategory =
  | "LinkedList"
  | "Tree"
  | "Graph"
  | "Array"
  | "DynamicProgramming"
  | "String"
  | "Stack"
  | "Heap"
  | "Trie"
  | "Other";

/**
 * Algorithmic pattern categories.
 */
export type Category =
  | "Pointer Tracking"
  | "Mutation/Reordering"
  | "Implicit Linked Lists"
  | "Two Pointers"
  | "Fast & Slow Pointers"
  | "Sliding Window"
  | "Kadane's Algo & Prefix Sum"
  | "Intervals"
  | "Linked List"
  | "Stack"
  | "Hash Maps"
  | "Binary Search"
  | "Heap / Priority Queue"
  | "Recursion & Backtracking"
  | "Tree Pattern"
  | "Tree Traversal"
  | "Graphs"
  | "Graph Search"
  | "Dynamic Programming"
  | "Greedy"
  | "Trie"
  | "Bit Manipulation"
  | "Backtracking (Extended)"
  | "Segment Tree / Fenwick Tree"
  | "String Algorithms"
  | "Union-Find (DSU)"
  | "Array / String"
  | string;

export type Difficulty = "Easy" | "Medium" | "Hard";

/**
 * Visualizer canvas engine target.
 */
export type VisualizerType =
  | "linked-list"
  | "mutation"
  | "implicit-array"
  | "implicit-graph"
  | "tree"
  | "tree-hierarchy"
  | "graph"
  | "graph-network"
  | "array"
  | "array-1d"
  | "matrix-2d"
  | "stack-recursion"
  | "code-only"
  | "dp-table";

/**
 * Generic Test Case structure.
 * Generic over input and expected types with open defaults for heterogeneous collections.
 */
export interface TestCase<TInput = any, TExpected = any> {
  id: string;
  name: string;
  input: TInput;
  expected: TExpected;
  explanation?: string;
}

/**
 * Context passed to problem verification runner.
 */
export interface ValidationContext<TInput = any, TExpected = any> {
  testCase: TestCase<TInput, TExpected>;
  originalInput: unknown;
}

export interface ValidationResult {
  passed: boolean;
  message?: string;
  actual?: unknown;
}

export interface InputValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Problem Example model for UI problem description.
 */
export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface ProblemExecutionConfig {
  entryFunction?: string;
  [key: string]: any;
}

/**
 * Generic Problem Definition contract.
 * Fully decoupled from data-structure specifics.
 * Allows concrete problems to strongly type their test cases, input builders, and validators.
 */
export interface ProblemDef<TInput = any, TExpected = any> {
  id: string;
  title: string;
  order?: number;
  dataStructureCategory: DataStructureCategory;
  category: Category;
  difficulty: Difficulty;
  visualizerType: VisualizerType;
  description: string;
  examples: ProblemExample[];
  constraints: string[];
  starterCode: string;
  starterCodes?: {
    typescript?: string;
    javascript?: string;
    cpp?: string;
  };
  testCases: TestCase<TInput, TExpected>[];
  /** Constructs the standardized ProblemInput (explicit or implicit) from test case input */
  buildInput: (testCaseInput: TInput) => ProblemInput;
  validate: (
    result: unknown,
    context: ValidationContext<TInput, TExpected>,
  ) => ValidationResult;
  /** Validates user custom test case input against problem constraints */
  validateInput?: (input: TInput) => InputValidationResult;
  /** Declarative parameter types metadata (e.g. ['ListNode'], ['CyclicListNode'], ['number'], ['number[]']) */
  paramTypes?: ("ListNode" | "CyclicListNode" | "number" | "number[]")[];
  /** Declarative return type metadata */
  returnType?:
    "ListNode" | "ListNodeRef" | "boolean" | "number" | "void-mutated-head";
  /** Declarative reference solver oracle to compute true expected output for any testcase */
  oracle?: (input: TInput) => TExpected;
  /** Function name invoked inside execution wrapper */
  fnName?: string;
  /** Master Question Number (1..303) */
  questionNumber?: number;
  /** Slug alias */
  slug?: string;
  /** Declarative Execution Config */
  executionConfig?: ProblemExecutionConfig;
  /** Declarative Engine Config */
  engineConfig?: any;
  /** Declarative Tracker Config */
  trackerConfig?: any;
  /** Declarative Visualizer Config */
  visualizerConfig?: any;
  /** Declarative Constraint Rules */
  rules?: any;
  /** Whether the problem is fully implemented with curated starter code & test cases */
  isImplemented?: boolean;
  /** Whether the problem supports visual pointer/graph rendering */
  isVisualizable?: boolean;
  /** Hidden driver code for Web Worker execution wrapping */
  driverCode?: string;
}

/**
 * Open type alias for heterogeneous problem collections.
 */
export type AnyProblemDef = ProblemDef;

/**
 * Specific Input type for Linked List problems.
 */
export interface LinkedListTestCaseInput {
  list: number[];
  pos?: number;
}

export type { EdgeMapping, EdgeMappingConfig } from "@/lib/db/models/Problem";
