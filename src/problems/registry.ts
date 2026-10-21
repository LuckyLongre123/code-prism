import { ProblemDef, DataStructureCategory } from '@/types';
import { reverseLinkedList } from './reverse-linked-list';
import { middleOfLinkedList } from './middle-of-linked-list';
import { palindromeLinkedList } from './palindrome-linked-list';
import { linkedListCycle } from './linked-list-cycle';
import { linkedListCycleII } from './linked-list-cycle-ii';
import { reorderList } from './reorder-list';
import { happyNumber } from './happy-number';
import { findTheDuplicateNumber } from './find-the-duplicate-number';

/**
 * Registry of all available AlgoTrace problems across all data structures.
 * Problems are sequenced in curated pedagogical progression order (D-18).
 * Adding a new problem only requires creating a ProblemDef config file
 * and adding it to this array (CFG-03).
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

const problemMap = new Map<string, ProblemDef>(
  problemsList.map((problem) => [problem.id, problem])
);

/**
 * Returns all registered problems in pedagogical progression order.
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
  reverseLinkedList,
  middleOfLinkedList,
  palindromeLinkedList,
  linkedListCycle,
  linkedListCycleII,
  reorderList,
  happyNumber,
  findTheDuplicateNumber,
};
