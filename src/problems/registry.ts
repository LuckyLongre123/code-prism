import {
  ProblemDef,
  DataStructureCategory,
  Category,
  Difficulty,
} from "@/types";
import { UniversalEngineDriver } from "@/lib/engine/driver-factory";
import catalogFallback from "./catalog-fallback.json";
import { reverseLinkedList } from "./reverse-linked-list";
import { middleOfLinkedList } from "./middle-of-linked-list";
import { palindromeLinkedList } from "./palindrome-linked-list";
import { linkedListCycle } from "./linked-list-cycle";
import { linkedListCycleII } from "./linked-list-cycle-ii";
import { reorderList } from "./reorder-list";
import { happyNumber } from "./happy-number";
import { findTheDuplicateNumber } from "./find-the-duplicate-number";

/**
 * Curated 8 core problems with handcrafted testcases and step-by-step visualizations (PROB-04, CFG-02, D-18).
 * Kept in exact pedagogical progression order.
 */
export const problemsList: ProblemDef[] = [
  reverseLinkedList,
  middleOfLinkedList,
  palindromeLinkedList,
  linkedListCycle,
  linkedListCycleII,
  reorderList,
  happyNumber,
  findTheDuplicateNumber,
];

const curatedFnNames: Record<string, string> = {
  "reverse-linked-list": "reverseList",
  "middle-of-linked-list": "middleNode",
  "middle-of-the-linked-list": "middleNode",
  "palindrome-linked-list": "isPalindrome",
  "linked-list-cycle": "hasCycle",
  "linked-list-cycle-ii": "detectCycle",
  "reorder-list": "reorderList",
  "happy-number": "isHappy",
  "find-the-duplicate-number": "findDuplicate",
};

const curatedMap = new Map<string, ProblemDef>();
for (const p of problemsList) {
  p.slug = p.slug || p.id;
  const fn = curatedFnNames[p.id] || p.fnName || "solution";
  p.fnName = fn;
  if (!p.executionConfig) {
    p.executionConfig = {
      entryFunction: fn,
    };
  }
  curatedMap.set(p.id, p);
  if (p.slug) curatedMap.set(p.slug, p);
}
// Alias for middle of linked list
curatedMap.set("middle-of-linked-list", middleOfLinkedList);
curatedMap.set("middle-of-the-linked-list", middleOfLinkedList);

// Enrich curated ready problems with synced official LeetCode HTML descriptions and metadata
for (const item of catalogFallback as any[]) {
  const curated =
    curatedMap.get(item.slug) ||
    (item.slug === "middle-of-the-linked-list"
      ? curatedMap.get("middle-of-linked-list")
      : undefined);
  if (curated) {
    if (
      item.description &&
      item.description.length > 50 &&
      item.description.includes("<")
    ) {
      curated.description = item.description;
    }
    if (item.questionNumber && !curated.questionNumber) {
      curated.questionNumber = item.questionNumber;
    }
    if (item.officialUrl && !(curated as any).officialUrl) {
      (curated as any).officialUrl = item.officialUrl;
    }
  }
}

function mapCategoryToDataStructure(category: string): DataStructureCategory {
  const cat = (category || "").toLowerCase();
  if (
    cat.includes("linked list") ||
    cat.includes("pointer tracking") ||
    cat.includes("mutation")
  )
    return "LinkedList";
  if (cat.includes("tree")) return "Tree";
  if (cat.includes("graph") || cat.includes("union-find")) return "Graph";
  if (cat.includes("string")) return "String";
  if (cat.includes("dynamic programming")) return "DynamicProgramming";
  if (cat.includes("stack")) return "Stack";
  if (cat.includes("heap")) return "Heap";
  if (cat.includes("trie")) return "Trie";
  return "Array";
}

export function convertFallbackToProblemDef(item: any): ProblemDef {
  if (!item) return undefined as any;
  const curated = curatedMap.get(item.slug);
  if (curated) {
    return {
      ...curated,
      isImplemented:
        item.isImplemented !== undefined
          ? item.isImplemented
          : curated.isImplemented,
      visualizerConfig:
        item.visualizerConfig || (curated as any).visualizerConfig,
      executionConfig: item.executionConfig || curated.executionConfig,
      engineConfig: item.engineConfig || (curated as any).engineConfig,
      trackerConfig: item.trackerConfig || (curated as any).trackerConfig,
      description: item.description || curated.description,
      testCases:
        item.testCases && item.testCases.length > 0
          ? item.testCases.map((tc: any, idx: number) => ({
              id: tc.id || `case-${idx + 1}`,
              name: tc.name || tc.label || `Case ${idx + 1}`,
              input: tc.input,
              expected: tc.expected,
              explanation: tc.explanation,
            }))
          : curated.testCases,
      starterCodes: item.starterCode || (curated as any).starterCodes,
    };
  }

  const driver = new UniversalEngineDriver(item.engineConfig, item.constraints);

  return {
    id: item.slug,
    title: item.title,
    order: item.questionNumber || item.order || 1,
    questionNumber: item.questionNumber || item.order || 1,
    slug: item.slug,
    isImplemented: item.isImplemented ?? false,
    dataStructureCategory: mapCategoryToDataStructure(item.category),
    category: item.category as Category,
    difficulty: item.difficulty as Difficulty,
    visualizerType: item.visualizerConfig?.type || "array-1d",
    description: item.description,
    examples: (item.examples || []).map((ex: any) => ({
      input: ex.inputText,
      output: ex.outputText,
      explanation: ex.explanation,
    })),
    constraints: item.constraints?.rawText || [],
    rules: item.constraints?.rules,
    starterCode:
      item.starterCode?.typescript || item.starterCode?.javascript || "",
    starterCodes: item.starterCode,
    testCases: (item.testCases || []).map((tc: any, idx: number) => ({
      id: tc.id || `case-${idx + 1}`,
      name: tc.name || tc.label || `Case ${idx + 1}`,
      input: tc.input,
      expected: tc.expected,
      explanation: tc.explanation,
    })),
    buildInput: (tcInput: any) => {
      const res = driver.deserializeInput(tcInput);
      return res.problemInput;
    },
    validate: (result: unknown, context: any) => {
      return driver.validate(
        result,
        context.testCase.expected,
        context.originalInput,
      );
    },
    validateInput: (input: any) => {
      return driver.validateConstraints(input);
    },
    executionConfig: {
      entryFunction:
        item.executionConfig?.entryFunction ||
        item.engineConfig?.entryFunction ||
        item.engineConfig?.fnName ||
        item.fnName ||
        "",
      ...(item.executionConfig || {}),
    },
    engineConfig: item.engineConfig,
    trackerConfig: item.trackerConfig,
    visualizerConfig: item.visualizerConfig,
    driverCode: item.driverCode,
    paramTypes: item.engineConfig?.paramTypes,
    returnType: item.engineConfig?.returnType,
    fnName:
      item.executionConfig?.entryFunction ||
      item.engineConfig?.entryFunction ||
      item.engineConfig?.fnName ||
      item.fnName,
  };
}

/**
 * Complete collection of all 303 problems.
 */
export const all303Problems: ProblemDef[] = (catalogFallback as any[]).map(
  (item) => {
    if (curatedMap.has(item.slug)) {
      return curatedMap.get(item.slug)!;
    }
    return convertFallbackToProblemDef(item);
  },
);

const allProblemMap = new Map<string, ProblemDef>();
for (const p of all303Problems) {
  allProblemMap.set(p.id, p);
  if (p.slug) allProblemMap.set(p.slug, p);
}
// Ensure curated entries take precedence
for (const [key, p] of curatedMap.entries()) {
  allProblemMap.set(key, p);
}

/**
 * Returns all registered problems across the 303 catalogue.
 */
export function getAllProblems(): ProblemDef[] {
  return all303Problems;
}

/**
 * Finds a problem by its unique string ID or slug.
 */
export function getProblemById(id: string): ProblemDef | undefined {
  return allProblemMap.get(id) || curatedMap.get(id);
}

/**
 * Returns all problems filtered by data structure category.
 */
export function getProblemsByDataStructure(
  category: DataStructureCategory,
): ProblemDef[] {
  return all303Problems.filter(
    (problem) => problem.dataStructureCategory === category,
  );
}

/**
 * Evaluates whether a problem is Ready to Run:
 * Strictly checks if the problem document from the DB has a valid executionConfig
 * (with entryFunction) and a non-empty testCases array.
 */
export function isProblemReadyToRun(problem: ProblemDef | any): boolean {
  if (!problem) return false;

  // Must be explicitly marked as implemented/ready
  if (problem.isImplemented !== true) {
    return false;
  }

  const entryFunction =
    problem.executionConfig?.entryFunction ||
    problem.engineConfig?.entryFunction ||
    problem.engineConfig?.fnName ||
    problem.fnName;

  const hasValidExecutionConfig = Boolean(
    (problem.executionConfig || problem.engineConfig) &&
    typeof entryFunction === "string" &&
    entryFunction.trim().length > 0,
  );

  const hasTestCases = Boolean(
    Array.isArray(problem.testCases) && problem.testCases.length > 0,
  );

  return hasValidExecutionConfig && hasTestCases;
}

/**
 * Evaluates whether a catalog or cached problem item is Ready to Run,
 * supporting both lightweight CachedProblemItem summaries (via isImplemented)
 * and full ProblemDef objects (via isProblemReadyToRun).
 */
export function isCatalogProblemReadyToRun(problem: any): boolean {
  if (!problem) return false;
  if (problem.isImplemented === true) return true;
  if (isProblemReadyToRun(problem)) return true;
  if (problem.isImplemented === undefined) {
    const slugOrId = problem.slug || problem.id;
    if (slugOrId) {
      const full = getProblemById(slugOrId);
      if (full) {
        return Boolean(full.isImplemented || isProblemReadyToRun(full));
      }
    }
  }
  return false;
}

/**
 * Evaluates whether a catalog or cached problem item matches a search query
 * across title, category, topic, id/slug, difficulty, and question number.
 */
export function matchesProblemSearchQuery(
  problem: any,
  rawQuery: string,
): boolean {
  const query = rawQuery.toLowerCase().trim();
  if (query === "") return true;

  const titleMatch = (problem.title || "").toLowerCase().includes(query);
  const categoryMatch = (problem.category || "").toLowerCase().includes(query);
  const topicMatch = (problem.topic || "").toLowerCase().includes(query);
  const idMatch = (problem.id || "").toLowerCase().includes(query);
  const slugMatch = (problem.slug || "").toLowerCase().includes(query);
  const diffMatch = (problem.difficulty || "").toLowerCase().includes(query);
  const numMatch = problem.questionNumber
    ? String(problem.questionNumber).includes(query)
    : false;

  return (
    titleMatch ||
    categoryMatch ||
    topicMatch ||
    idMatch ||
    slugMatch ||
    diffMatch ||
    numMatch
  );
}

/**
 * Evaluates whether a problem is Ready to Visualize:
 * Checks if isImplemented is true AND visualizerConfig.type exists (and is not null or 'none' or 'code-only').
 */
export function isProblemReadyToVisualize(problem: ProblemDef | any): boolean {
  if (!problem) return false;
  if (problem.isImplemented !== true) return false;

  const visType =
    problem.visualizerConfig?.type ??
    problem.engineConfig?.visualizerInstructions?.type ??
    problem.visualizerInstructions?.type ??
    problem.visualizerType;

  if (!visType) return false;
  const normalized = String(visType).toLowerCase().trim();
  if (
    normalized === "none" ||
    normalized === "null" ||
    normalized === "code-only" ||
    normalized === ""
  ) {
    return false;
  }

  return true;
}

/**
 * Checks whether a problem is either curated/implemented or has an updated official LeetCode description.
 */
export function isProblemImplementedOrSynced(
  problem: ProblemDef | any,
): boolean {
  if (problem.isImplemented) return true;
  if (!problem.description) return false;
  const desc = problem.description.trim();
  // Has official LeetCode HTML description
  if (
    desc.includes("<p>") ||
    desc.includes("<code>") ||
    desc.includes("<div") ||
    desc.includes("<pre>")
  ) {
    return true;
  }
  // Rich description that is not placeholder text
  if (
    desc.length > 50 &&
    !desc.includes("problem statement on GFG") &&
    !desc.startsWith("Write a function to solve")
  ) {
    return true;
  }
  return false;
}

export {
  reverseLinkedList,
  middleOfLinkedList,
  palindromeLinkedList,
  linkedListCycle,
  linkedListCycleII,
  reorderList,
  happyNumber,
  findTheDuplicateNumber,
};
