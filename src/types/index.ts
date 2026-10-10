/**
 * Core AlgoTrace Data Models & Types
 */

export class ListNode {
  val: number;
  next: ListNode | null;

  constructor(val?: number, next?: ListNode | null) {
    this.val = val === undefined ? 0 : val;
    this.next = next === undefined ? null : next;
  }
}

export type Category =
  | 'Pointer Tracking'
  | 'Mutation/Reordering'
  | 'Implicit Linked Lists';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type VisualizerType = 'linked-list' | 'mutation' | 'implicit-array';

export interface TestCase {
  id: string;
  name: string;
  input: {
    list: number[];
    pos?: number;
  };
  expected: unknown;
  explanation?: string;
}

export interface ValidationContext {
  testCase: TestCase;
  originalInput: unknown;
}

export interface ValidationResult {
  passed: boolean;
  message?: string;
  actual?: unknown;
}

export interface ProblemDef {
  id: string;
  title: string;
  category: Category;
  difficulty: Difficulty;
  visualizerType: VisualizerType;
  description: string;
  examples: Array<{
    input: string;
    output: string;
    explanation?: string;
  }>;
  constraints: string[];
  starterCode: string;
  testCases: TestCase[];
  validate: (result: unknown, context: ValidationContext) => ValidationResult;
}
