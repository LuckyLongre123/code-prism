import { ProblemDef } from '@/types';
import { linkedListCycle } from './linked-list-cycle';
import { middleOfLinkedList } from './middle-of-linked-list';
import { reorderList } from './reorder-list';

/**
 * Registry of all available AlgoTrace problems.
 * Adding a new problem only requires creating a ProblemDef config file
 * and adding it to this array.
 */
export const problemsList: ProblemDef[] = [
  linkedListCycle,
  middleOfLinkedList,
  reorderList,
];

const problemMap = new Map<string, ProblemDef>(
  problemsList.map((problem) => [problem.id, problem])
);

/**
 * Returns all registered problems.
 */
export function getAllProblems(): ProblemDef[] {
  return problemsList;
}

/**
 * Finds a problem by its unique string ID.
 */
export function getProblemById(id: string): ProblemDef | undefined {
  return problemMap.get(id);
}
