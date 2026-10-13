import { ProblemDef, DataStructureCategory } from '@/types';
import { linkedListCycle } from './linked-list-cycle';
import { middleOfLinkedList } from './middle-of-linked-list';
import { reorderList } from './reorder-list';
import { happyNumber } from './happy-number';

/**
 * Registry of all available AlgoTrace problems across all data structures.
 * Adding a new problem only requires creating a ProblemDef config file
 * and adding it to this array.
 */
export const problemsList: ProblemDef[] = [
  linkedListCycle,
  middleOfLinkedList,
  reorderList,
  happyNumber,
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

/**
 * Returns all problems filtered by data structure category.
 * Enables tabs/filters for LinkedList, Tree, Graph, etc. in v2.
 */
export function getProblemsByDataStructure(
  category: DataStructureCategory
): ProblemDef[] {
  return problemsList.filter((problem) => problem.dataStructureCategory === category);
}

export {
  linkedListCycle,
  middleOfLinkedList,
  reorderList,
  happyNumber,
};
