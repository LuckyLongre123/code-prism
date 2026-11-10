import {
  getProblemById as getLocalProblemById,
  problemsList,
} from "@/problems/registry";
import { ProblemDef } from "@/types";
import fs from "fs";
import { unstable_noStore as noStore } from "next/cache";
import path from "path";
import { connectToDatabase } from "./connect";
import {
  ProblemConstraints,
  ProblemDifficulty,
  ProblemEngineConfig,
  ProblemExample,
  ProblemModel,
  SourceTag,
  TrackerConfig,
  UniversalTestCase,
  VisualizerConfig,
  VisualizerInstructions,
} from "./models/Problem";

export interface UniversalProblemItem {
  questionNumber: number;
  slug: string;
  title: string;
  leetcodeId?: number | null;
  sourceTag?: SourceTag;
  difficulty: ProblemDifficulty;
  category: string;
  topic: string;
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
  updatedAt?: Date | string;
}

/**
 * Converts an existing hardcoded ProblemDef into a UniversalProblemItem
 */
export function convertProblemDefToUniversal(
  def: ProblemDef,
): UniversalProblemItem {
  const visualizerInstructions: VisualizerInstructions = {
    type:
      def.visualizerType === "linked-list" || def.visualizerType === "mutation"
        ? "linked-list"
        : def.visualizerType === "implicit-array"
          ? "implicit-graph"
          : "1d-array",
    layout: def.id.includes("cycle") ? "circular" : "linear",
  };

  const starterCodeMap = {
    typescript:
      typeof def.starterCode === "string"
        ? def.starterCode
        : (def.starterCode as any)?.typescript || "",
    javascript:
      (def.starterCode as any)?.javascript ||
      (typeof def.starterCode === "string" ? def.starterCode : ""),
    cpp: (def.starterCode as any)?.cpp || "",
  };

  const testCases: UniversalTestCase[] = def.testCases.map((tc, idx) => ({
    id: tc.id || `case-${idx + 1}`,
    label: (tc as any).label || tc.name || `Case ${idx + 1}`,
    name: tc.name,
    input: (tc as any).rawInput || tc.input,
    expected: tc.expected,
    isHidden: false,
    explanation: (tc as any).explanation,
  }));

  const paramTypes = (def as any).paramTypes || ["ListNode"];
  const returnType = (def as any).returnType || "ListNode";
  const fnName = (def as any).fnName || "solution";

  const engineConfig: ProblemEngineConfig = (def as any).engineConfig || {
    fnName,
    executionMode: "function",
    params: paramTypes.map((pt: string) => ({
      name: pt === "ListNode" ? "head" : "input",
      type: pt,
      cyclePosParam: pt === "CyclicListNode" ? "pos" : undefined,
      hiddenFromUserFn: pt === "CyclicListNode",
    })),
    returnContract: {
      type: returnType,
      comparator:
        returnType === "boolean" ? "strict-boolean" : "strict-deep-equal",
      resultFormatter: def.id.includes("cycle-ii")
        ? "leetcode-cycle-node"
        : "standard",
    },
    oracleSolverCode: (def as any).oracle?.toString(),
    paramTypes,
    returnType,
    visualizerInstructions,
    constraints: def.constraints as any,
  };

  const trackerConfig: TrackerConfig = (def as any).trackerConfig || {
    maxFrames: 1000,
    timeoutMs: 2000,
    heapTracking: {
      trackNodeAllocations: true,
      trackOrphanedNodes: true,
      watchedNodeProps: ["val", "next", "prev", "random", "left", "right"],
      proxyArrays: def.visualizerType === "implicit-array",
      trackCallStack: false,
    },
    implicitGraph: {
      enabled:
        def.visualizerType === "implicit-array" || def.id === "happy-number",
      mode:
        def.visualizerType === "implicit-array"
          ? "array-index-hop"
          : def.id === "happy-number"
            ? "math-sequence"
            : "none",
      dualSignatureGetNext: false,
    },
    pointerHeuristics: {
      explicitNodePointers: [
        "head",
        "slow",
        "fast",
        "curr",
        "prev",
        "next",
        "nextTemp",
        "dummy",
        "tail",
      ],
      arrayIndexPointers: [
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
      ],
      windowRangePair: null,
    },
  };

  const visualizerConfig: VisualizerConfig = (def as any).visualizerConfig || {
    type:
      def.visualizerType === "linked-list" || def.visualizerType === "mutation"
        ? "linked-list"
        : def.visualizerType === "implicit-array"
          ? "implicit-graph"
          : "array-1d",
    maxVisualizedNodes: 20,
    layoutInstruction: {
      algorithm: def.id.includes("cycle")
        ? "linear-with-2d-cycle-ring"
        : "contiguous-tape",
      nodeSpacingPx: 120,
      renderNullTerminals: true,
      renderOrphanedZone: true,
      renderOutOfBoundsCells: true,
    },
    edgeMappings: [
      {
        property: "next",
        label: "next",
        style:
          def.visualizerType === "implicit-array"
            ? "dashed-virtual"
            : "solid-directed",
        strokeColor:
          def.visualizerType === "implicit-array" ? "#38bdf8" : "#8A8A8A",
        cycleStrokeColor: "#FFA116",
        mutationFlashColor: "#10B981",
        mutationFlashDurationMs: 300,
      },
    ],
  };

  const questionNumber = (def as any).questionNumber || def.order || 1;
  const category =
    def.category || (def as any).dataStructureCategory || "Linked List";

  return {
    questionNumber,
    slug: def.id,
    title: def.title,
    leetcodeId: (def as any).leetcodeId || null,
    sourceTag: "LeetCode",
    difficulty: def.difficulty,
    category,
    topic: category,
    subTopic: (def as any).subTopic || category,
    description: def.description,
    examples: (def.examples || []).map((ex) => ({
      inputText: ex.input,
      outputText: ex.output,
      explanation: ex.explanation,
    })),
    constraints: {
      rawText: Array.isArray(def.constraints) ? def.constraints : [],
      rules: (def as any).rules,
    },
    starterCode: starterCodeMap,
    testCases,
    engineConfig,
    trackerConfig,
    visualizerConfig,
    order: def.order || questionNumber,
    isImplemented: def.isImplemented ?? true,
  };
}

/**
 * Returns all built-in problems transformed into universal format (fallback dataset).
 */
export function getLocalUniversalProblems(): UniversalProblemItem[] {
  // Check if seeded catalog fallback exists on disk
  try {
    const catalogPath = path.join(
      process.cwd(),
      "src",
      "problems",
      "catalog-fallback.json",
    );
    if (fs.existsSync(catalogPath)) {
      const content = fs.readFileSync(catalogPath, "utf8");
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore and proceed to registry fallback
  }

  return problemsList.map(convertProblemDefToUniversal);
}

/**
 * Fetches all problems directly from MongoDB (or local fallback).
 */
export async function fetchAllProblemsFromDb(): Promise<
  UniversalProblemItem[]
> {
  try {
    const conn = await connectToDatabase();
    if (conn) {
      const docs = await ProblemModel.find({})
        .sort({ questionNumber: 1, order: 1 })
        .lean()
        .exec();
      if (docs && docs.length > 0) {
        return docs.map((doc: any) => ({
          questionNumber: doc.questionNumber || doc.order || 1,
          slug: doc.slug,
          title: doc.title,
          leetcodeId: doc.leetcodeId,
          sourceTag: doc.sourceTag || "LeetCode",
          difficulty: doc.difficulty,
          category: doc.category || doc.topic || "Array / String",
          topic: doc.category || doc.topic || "Array / String",
          subTopic: doc.subTopic,
          officialUrl: doc.officialUrl,
          description: doc.description,
          examples: doc.examples || [],
          constraints: doc.constraints,
          starterCode: doc.starterCode,
          testCases: doc.testCases || [],
          engineConfig: doc.engineConfig,
          trackerConfig: doc.trackerConfig,
          visualizerConfig: doc.visualizerConfig,
          order: doc.order || doc.questionNumber || 0,
          isImplemented: doc.isImplemented ?? false,
          updatedAt: doc.updatedAt,
        }));
      }
    }
  } catch (err: any) {
    if (err?.message?.includes("DB_CIRCUIT_BREAKER_ACTIVE")) {
      // Circuit breaker is active: silently drop to built-in fallback without log spam
    } else {
      console.warn(
        "MongoDB query failed, falling back to built-in problems:",
        err?.message || err,
      );
    }
  }

  // Graceful fallback to built-in problems
  return getLocalUniversalProblems();
}

/**
 * Fetches a single problem by slug directly from MongoDB (or local fallback).
 * Workspace Page (Always Fresh): Uses noStore() to guarantee fresh data on every request.
 */
export async function fetchProblemBySlugFromDb(
  slug: string,
): Promise<UniversalProblemItem | null> {
  noStore();
  try {
    const conn = await connectToDatabase();
    if (conn) {
      const doc = await ProblemModel.findOne({ slug }).lean().exec();
      if (doc) {
        return {
          questionNumber:
            (doc as any).questionNumber || (doc as any).order || 1,
          slug: doc.slug,
          title: doc.title,
          leetcodeId: (doc as any).leetcodeId,
          sourceTag: (doc as any).sourceTag || "LeetCode",
          difficulty: doc.difficulty,
          category: (doc as any).category || doc.topic || "Array / String",
          topic: (doc as any).category || doc.topic || "Array / String",
          subTopic: (doc as any).subTopic,
          officialUrl: (doc as any).officialUrl,
          description: doc.description,
          examples: (doc as any).examples || [],
          constraints: (doc as any).constraints,
          starterCode: doc.starterCode,
          testCases: doc.testCases || [],
          engineConfig: doc.engineConfig,
          trackerConfig: (doc as any).trackerConfig,
          visualizerConfig: (doc as any).visualizerConfig,
          order: doc.order || (doc as any).questionNumber || 0,
          isImplemented: (doc as any).isImplemented ?? false,
          updatedAt: (doc as any).updatedAt,
        };
      }
    }
  } catch (err: any) {
    if (err?.message?.includes("DB_CIRCUIT_BREAKER_ACTIVE")) {
      // Circuit breaker is active: silently drop to local built-in fallback
    } else {
      console.warn(
        `MongoDB query for slug "${slug}" failed, falling back to local:`,
        err?.message || err,
      );
    }
  }

  // Fallback to seeded fallback JSON or local registry
  const allLocal = getLocalUniversalProblems();
  const matched = allLocal.find((p) => p.slug === slug);
  if (matched) {
    return matched;
  }

  const localDef = getLocalProblemById(slug);
  if (localDef) {
    return convertProblemDefToUniversal(localDef);
  }

  return null;
}

/**
 * Problem list fetcher with strict DB-first priority and zero stale cache.
 */
export async function getCachedProblems(): Promise<UniversalProblemItem[]> {
  return fetchAllProblemsFromDb();
}

/**
 * Problem detail fetcher with strict DB-first priority and zero stale cache.
 */
export async function getCachedProblemBySlug(
  slug: string,
): Promise<UniversalProblemItem | null> {
  return fetchProblemBySlugFromDb(slug);
}
