import mongoose, { Schema, Document, Model } from "mongoose";

export type ProblemDifficulty = "Easy" | "Medium" | "Hard";
export type SourceTag = "LeetCode" | "GFG" | "Other";

export type ParamType =
  | "ListNode"
  | "CyclicListNode"
  | "RandomListNode"
  | "TreeNode"
  | "GraphAdjacencyList"
  | "number"
  | "string"
  | "boolean"
  | "number[]"
  | "string[]"
  | "number[][]"
  | "char[][]";

export type ReturnType =
  | "ListNode"
  | "ListNodeRef"
  | "TreeNode"
  | "number"
  | "string"
  | "boolean"
  | "number[]"
  | "string[]"
  | "number[][]"
  | "void-in-place"
  | "void-mutate"
  | "void-mutated-head";

export type ReturnComparator =
  | "strict-deep-equal"
  | "strict-boolean"
  | "node-reference-id"
  | "unordered-set-equal"
  | "float-epsilon";

export type ResultFormatter =
  "standard" | "leetcode-cycle-node" | "in-place-prefix-slice";

export interface ConstraintRules {
  minNodes?: number;
  maxNodes?: number;
  minVal?: number;
  maxVal?: number;
  allowCycles?: boolean;
  readOnlyInput?: boolean;
  customExpression?: string;
}

export interface ProblemConstraints {
  rawText: string[];
  rules?: ConstraintRules;
}

export interface EngineParam {
  name: string;
  type: ParamType | string;
  cyclePosParam?: string;
  hiddenFromUserFn?: boolean;
}

export interface ReturnContract {
  type: ReturnType | string;
  mutatedParamTarget?: string;
  comparator: ReturnComparator | string;
  resultFormatter?: ResultFormatter | string;
}

export interface VisualizerInstructions {
  type:
    | "linked-list"
    | "1d-array"
    | "binary-tree"
    | "graph"
    | "matrix"
    | "code-only"
    | string;
  pointerNames?: string[];
  highlightColors?: Record<string, string>;
  layout?:
    "linear" | "circular" | "tree-dag" | "force-directed" | "grid" | string;
  showIndices?: boolean;
  [key: string]: unknown;
}

export interface ProblemEngineConfig {
  fnName: string;
  entryFunction?: string;
  executionMode?: "function" | "class-design";
  params?: EngineParam[];
  returnContract?: ReturnContract;
  oracleSolverCode?: string;

  // Backward-compatible properties
  paramTypes?: string[];
  returnType?: string;
  visualizerInstructions?: VisualizerInstructions;
  constraints?: ProblemConstraints | any;
  oracleCode?: string;
}

export interface HeapTrackingConfig {
  trackNodeAllocations: boolean;
  trackOrphanedNodes: boolean;
  watchedNodeProps: string[];
  proxyArrays: boolean;
  trackCallStack: boolean;
}

export interface ImplicitGraphConfig {
  enabled: boolean;
  mode: "none" | "math-sequence" | "array-index-hop" | "circular-offset-hop";
  dualSignatureGetNext?: boolean;
}

export interface PointerHeuristicsConfig {
  explicitNodePointers: string[];
  arrayIndexPointers: string[];
  windowRangePair?: [string, string] | null;
}

export interface TrackerConfig {
  maxFrames?: number;
  timeoutMs?: number;
  heapTracking: HeapTrackingConfig;
  implicitGraph?: ImplicitGraphConfig;
  pointerHeuristics: PointerHeuristicsConfig;
}

export type VisualizerConfigType =
  | "linked-list"
  | "implicit-graph"
  | "array-1d"
  | "matrix-2d"
  | "tree-hierarchy"
  | "graph-network"
  | "stack-recursion"
  | "code-only";

export interface LayoutInstruction {
  algorithm:
    | "linear-with-2d-cycle-ring"
    | "multi-list-parallel"
    | "contiguous-tape"
    | "matrix-grid"
    | "dagre-tree"
    | "force-directed-graph"
    | string;
  nodeSpacingPx?: number;
  renderNullTerminals?: boolean;
  renderOrphanedZone?: boolean;
  renderOutOfBoundsCells?: boolean;
}

export interface NodeMapping {
  idField?: string;
  valueField?: string;
  subLabelField?: string;
}

export interface EdgeMapping {
  property: string;
  label?: string;
  style?: "solid-directed" | "dashed-virtual" | "curved-random" | "tree-branch";
  strokeColor?: string;
  cycleStrokeColor?: string;
  mutationFlashColor?: string;
  mutationFlashDurationMs?: number;
}

export type EdgeMappingConfig = EdgeMapping;

export interface VisualizerConfig {
  type: VisualizerConfigType | string;
  maxVisualizedNodes?: number;
  layoutInstruction: LayoutInstruction;
  nodeMapping?: NodeMapping;
  edgeMappings?: EdgeMapping[];
}

export interface ProblemExample {
  inputText: string;
  outputText: string;
  explanation?: string;
}

export interface UniversalTestCase {
  id: string;
  label?: string;
  name?: string;
  input: unknown;
  expected: unknown;
  isHidden?: boolean;
  explanation?: string;
}

export interface IProblem extends Document {
  questionNumber: number;
  slug: string;
  title: string;
  leetcodeId?: number | null;
  sourceTag?: SourceTag;
  difficulty: ProblemDifficulty;
  category: string;
  topic?: string;
  subTopic?: string;
  officialUrl?: string;
  description: string;
  examples?: ProblemExample[];
  constraints?: ProblemConstraints;
  starterCode: {
    typescript: string;
    javascript: string;
    cpp: string;
  };
  testCases: UniversalTestCase[];
  engineConfig: ProblemEngineConfig;
  trackerConfig?: TrackerConfig;
  visualizerConfig?: VisualizerConfig;
  order?: number;
  isImplemented?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const TestCaseSchema = new Schema<UniversalTestCase>(
  {
    id: { type: String, required: true },
    label: { type: String },
    name: { type: String },
    input: { type: Schema.Types.Mixed, required: true },
    expected: { type: Schema.Types.Mixed, required: true },
    isHidden: { type: Boolean, default: false },
    explanation: { type: String },
  },
  { _id: false },
);

const EngineConfigSchema = new Schema<ProblemEngineConfig>(
  {
    fnName: { type: String, required: true },
    executionMode: {
      type: String,
      enum: ["function", "class-design"],
      default: "function",
    },
    params: { type: [Schema.Types.Mixed], default: [] },
    returnContract: { type: Schema.Types.Mixed },
    oracleSolverCode: { type: String },
    paramTypes: { type: [String] },
    returnType: { type: String },
    visualizerInstructions: { type: Schema.Types.Mixed },
    constraints: { type: Schema.Types.Mixed },
    oracleCode: { type: String },
  },
  { _id: false },
);

const ProblemSchema = new Schema<IProblem>(
  {
    questionNumber: {
      type: Number,
      required: true,
      index: true,
      default: 1,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    leetcodeId: {
      type: Number,
      default: null,
    },
    sourceTag: {
      type: String,
      enum: ["LeetCode", "GFG", "Other"],
      default: "LeetCode",
    },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    subTopic: {
      type: String,
      trim: true,
    },
    officialUrl: {
      type: String,
    },
    description: {
      type: String,
      required: true,
    },
    examples: {
      type: [Schema.Types.Mixed],
      default: [],
    },
    constraints: {
      type: Schema.Types.Mixed,
    },
    starterCode: {
      typescript: { type: String, default: "" },
      javascript: { type: String, default: "" },
      cpp: { type: String, default: "" },
    },
    testCases: {
      type: [TestCaseSchema],
      required: true,
      default: [],
    },
    engineConfig: {
      type: EngineConfigSchema,
      required: true,
    },
    trackerConfig: {
      type: Schema.Types.Mixed,
    },
    visualizerConfig: {
      type: Schema.Types.Mixed,
    },
    order: {
      type: Number,
      default: 0,
      index: true,
    },
    isImplemented: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, any>) => {
        delete ret._id;
        delete ret.__v;
        if (!ret.topic && ret.category) {
          ret.topic = ret.category;
        }
        return ret;
      },
    },
  },
);

// Virtual topic getter for backward compatibility
ProblemSchema.virtual("topic").get(function (this: IProblem) {
  return this.category;
});

// Prevent re-compilation of model in Next.js HMR
export const ProblemModel: Model<IProblem> =
  (mongoose.models && mongoose.models.Problem) ||
  mongoose.model<IProblem>("Problem", ProblemSchema);
