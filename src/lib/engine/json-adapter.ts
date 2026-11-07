import { ProblemDef } from "@/types";
import { ProblemEngineConfig } from "@/lib/db/models/Problem";

export interface AdaptedProblemJson {
  slug: string;
  title: string;
  difficulty?: string;
  category?: string;
  description?: string;
  starterCode?: any;
  testCases?: any[];
  engineConfig: ProblemEngineConfig & {
    entryFunction: string;
    fnName: string;
  };
}

/**
 * Extracts and adapts problem metadata from either a database document,
 * a ProblemDef, or raw JSON object into a consistent, serializable format for the Web Worker.
 * Ensures engineConfig.entryFunction is guaranteed to match the authoritative DB configuration.
 */
export function adaptProblemJsonForWorker(
  problem: ProblemDef | any,
): AdaptedProblemJson {
  if (!problem) {
    return {
      slug: "unknown",
      title: "Unknown",
      engineConfig: {
        entryFunction: "solve",
        fnName: "solve",
        executionMode: "function",
        params: [],
        returnContract: {
          type: "standard",
          comparator: "strict-deep-equal",
          resultFormatter: "standard",
        },
      },
    };
  }

  const rawJson = problem.rawJson || problem;

  const entryFunction =
    rawJson?.engineConfig?.entryFunction ||
    rawJson?.engineConfig?.fnName ||
    rawJson?.executionConfig?.entryFunction ||
    problem.executionConfig?.entryFunction ||
    problem.engineConfig?.entryFunction ||
    problem.engineConfig?.fnName ||
    problem.fnName ||
    "solve";

  const engineConfig: ProblemEngineConfig & {
    entryFunction: string;
    fnName: string;
  } = {
    ...(rawJson?.engineConfig || problem.engineConfig || {}),
    entryFunction,
    fnName: entryFunction,
    executionMode:
      rawJson?.engineConfig?.executionMode ||
      problem.engineConfig?.executionMode ||
      "function",
    params: rawJson?.engineConfig?.params || problem.engineConfig?.params || [],
    returnContract: rawJson?.engineConfig?.returnContract ||
      problem.engineConfig?.returnContract || {
        type: "standard",
        comparator: "strict-deep-equal",
        resultFormatter: "standard",
      },
  };

  return {
    slug: rawJson?.slug || problem.slug || problem.id || "unknown",
    title: rawJson?.title || problem.title || "Problem",
    difficulty: rawJson?.difficulty || problem.difficulty,
    category: rawJson?.category || problem.category,
    description: rawJson?.description || problem.description,
    starterCode:
      rawJson?.starterCode || problem.starterCodes || problem.starterCode,
    testCases: rawJson?.testCases || problem.testCases || [],
    engineConfig,
  };
}
