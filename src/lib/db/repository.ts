import { unstable_cache } from 'next/cache';
import { connectToDatabase } from './connect';
import { ProblemModel, IProblem, VisualizerInstructions, ProblemEngineConfig, UniversalTestCase } from './models/Problem';
import { problemsList, getProblemById as getLocalProblemById } from '@/problems/registry';
import { ProblemDef } from '@/types';

export interface UniversalProblemItem {
  slug: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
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
}

/**
 * Converts an existing hardcoded ProblemDef into a UniversalProblemItem
 */
export function convertProblemDefToUniversal(def: ProblemDef): UniversalProblemItem {
  const visualizerInstructions: VisualizerInstructions = {
    type: (def.visualizerType === 'linked-list' ? 'linked-list' : '1d-array'),
    layout: def.id.includes('cycle') ? 'circular' : 'linear',
  };

  const starterCodeMap = {
    typescript: typeof def.starterCode === 'string' ? def.starterCode : (def.starterCode as any)?.typescript || '',
    javascript: (def.starterCode as any)?.javascript || (typeof def.starterCode === 'string' ? def.starterCode : ''),
    cpp: (def.starterCode as any)?.cpp || '',
  };

  const testCases: UniversalTestCase[] = def.testCases.map((tc, idx) => ({
    id: tc.id || `case-${idx + 1}`,
    name: tc.name,
    input: (tc as any).rawInput || tc.input,
    expected: tc.expected,
    isHidden: false,
  }));

  return {
    slug: def.id,
    title: def.title,
    difficulty: def.difficulty,
    topic: def.category || 'Linked List',
    description: def.description,
    starterCode: starterCodeMap,
    testCases,
    engineConfig: {
      paramTypes: (def as any).paramTypes || ['ListNode'],
      returnType: (def as any).returnType || 'ListNode',
      fnName: (def as any).fnName || 'solution',
      visualizerInstructions,
      constraints: def.constraints as any,
    },
    order: def.order || 0,
  };
}

/**
 * Returns all built-in problems transformed into universal format (fallback dataset).
 */
export function getLocalUniversalProblems(): UniversalProblemItem[] {
  return problemsList.map(convertProblemDefToUniversal);
}

/**
 * Fetches all problems directly from MongoDB (or local fallback).
 */
export async function fetchAllProblemsFromDb(): Promise<UniversalProblemItem[]> {
  try {
    const conn = await connectToDatabase();
    if (conn) {
      const docs = await ProblemModel.find({}).sort({ order: 1 }).lean().exec();
      if (docs && docs.length > 0) {
        return docs.map((doc: any) => ({
          slug: doc.slug,
          title: doc.title,
          difficulty: doc.difficulty,
          topic: doc.topic,
          description: doc.description,
          starterCode: doc.starterCode,
          testCases: doc.testCases,
          engineConfig: doc.engineConfig,
          order: doc.order,
        }));
      }
    }
  } catch (err) {
    console.warn('MongoDB query failed, falling back to built-in problems:', err);
  }

  // Graceful fallback to built-in problems
  return getLocalUniversalProblems();
}

/**
 * Fetches a single problem by slug directly from MongoDB (or local fallback).
 */
export async function fetchProblemBySlugFromDb(slug: string): Promise<UniversalProblemItem | null> {
  try {
    const conn = await connectToDatabase();
    if (conn) {
      const doc = await ProblemModel.findOne({ slug }).lean().exec();
      if (doc) {
        return {
          slug: doc.slug,
          title: doc.title,
          difficulty: doc.difficulty,
          topic: doc.topic,
          description: doc.description,
          starterCode: doc.starterCode,
          testCases: doc.testCases,
          engineConfig: doc.engineConfig,
          order: doc.order,
        };
      }
    }
  } catch (err) {
    console.warn(`MongoDB query for slug "${slug}" failed, falling back to local:`, err);
  }

  // Fallback to local
  const localDef = getLocalProblemById(slug);
  if (localDef) {
    return convertProblemDefToUniversal(localDef);
  }

  return null;
}

/**
 * Next.js App Router cached problem list.
 * Tags: ['problems']
 * Cache duration: 3600 seconds with ISR / on-demand revalidation.
 */
export const getCachedProblems = unstable_cache(
  async () => fetchAllProblemsFromDb(),
  ['all-problems-cache'],
  {
    revalidate: 3600,
    tags: ['problems'],
  }
);

/**
 * Next.js App Router cached problem detail.
 * Tags: ['problems', `problem-${slug}`]
 */
export const getCachedProblemBySlug = (slug: string) =>
  unstable_cache(
    async () => fetchProblemBySlugFromDb(slug),
    [`problem-detail-${slug}`],
    {
      revalidate: 3600,
      tags: ['problems', `problem-${slug}`],
    }
  )();
