import mongoose, { Schema, Document, Model } from 'mongoose';

export type ProblemDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface VisualizerInstructions {
  type: 'linked-list' | '1d-array' | 'binary-tree' | 'graph' | 'matrix' | 'code-only';
  pointerNames?: string[];
  highlightColors?: Record<string, string>;
  layout?: 'linear' | 'circular' | 'tree-dag' | 'force-directed' | 'grid';
  showIndices?: boolean;
  [key: string]: unknown;
}

export interface ProblemEngineConfig {
  paramTypes: string[];
  returnType: string;
  fnName: string;
  visualizerInstructions: VisualizerInstructions;
  constraints?: {
    minLen?: number;
    maxLen?: number;
    minVal?: number;
    maxVal?: number;
    [key: string]: unknown;
  };
  oracleCode?: string;
}

export interface UniversalTestCase {
  id: string;
  name?: string;
  input: unknown;
  expected: unknown;
  isHidden?: boolean;
}

export interface IProblem extends Document {
  slug: string;
  title: string;
  difficulty: ProblemDifficulty;
  topic: string;
  description: string;
  starterCode: {
    typescript: string;
    javascript: string;
    cpp: string;
  };
  testCases: UniversalTestCase[];
  engineConfig: ProblemEngineConfig;
  order?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const TestCaseSchema = new Schema<UniversalTestCase>(
  {
    id: { type: String, required: true },
    name: { type: String },
    input: { type: Schema.Types.Mixed, required: true },
    expected: { type: Schema.Types.Mixed, required: true },
    isHidden: { type: Boolean, default: false },
  },
  { _id: false }
);

const EngineConfigSchema = new Schema<ProblemEngineConfig>(
  {
    paramTypes: { type: [String], required: true },
    returnType: { type: String, required: true },
    fnName: { type: String, required: true },
    visualizerInstructions: {
      type: Schema.Types.Mixed,
      required: true,
      default: { type: 'code-only' },
    },
    constraints: { type: Schema.Types.Mixed },
    oracleCode: { type: String },
  },
  { _id: false }
);

const ProblemSchema = new Schema<IProblem>(
  {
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
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      required: true,
      index: true,
    },
    topic: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    starterCode: {
      typescript: { type: String, default: '' },
      javascript: { type: String, default: '' },
      cpp: { type: String, default: '' },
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
    order: {
      type: Number,
      default: 0,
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
        return ret;
      },
    },
  }
);

// Prevent re-compilation of model in Next.js HMR
export const ProblemModel: Model<IProblem> =
  (mongoose.models && mongoose.models.Problem) ||
  mongoose.model<IProblem>('Problem', ProblemSchema);
