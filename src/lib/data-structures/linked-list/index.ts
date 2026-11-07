import { ListNode } from "@/types";

/**
 * Creates a linked list from an array of numbers.
 * If pos is provided (0-indexed) and within bounds, the tail connects back
 * to the node at index `pos` to create a cycle.
 */
export function createLinkedList(
  values: number[],
  pos?: number,
): ListNode | null {
  if (!values || values.length === 0) {
    return null;
  }

  const nodes: ListNode[] = values.map((val, idx) => {
    const node = new ListNode(val);
    (node as any).__id = `node_${idx}`;
    return node;
  });

  for (let i = 0; i < nodes.length - 1; i++) {
    nodes[i].next = nodes[i + 1];
  }

  if (pos !== undefined && pos >= 0 && pos < nodes.length) {
    nodes[nodes.length - 1].next = nodes[pos];
  }

  return nodes[0];
}

/**
 * Serializes a linked list to an array of numbers.
 * Tracks visited nodes to handle cyclic graphs safely and prevents runaway loops.
 */
export function linkedListToArray(
  head: ListNode | null,
  maxNodes: number = 1000,
): {
  values: number[];
  hasCycle: boolean;
  cycleStartIndex?: number;
} {
  const values: number[] = [];
  const visited = new Map<ListNode, number>();

  let curr = head;
  let count = 0;

  while (curr !== null && count < maxNodes) {
    if (visited.has(curr)) {
      return {
        values,
        hasCycle: true,
        cycleStartIndex: visited.get(curr),
      };
    }

    visited.set(curr, values.length);
    values.push(curr.val);
    curr = curr.next;
    count++;
  }

  return {
    values,
    hasCycle: false,
  };
}

/**
 * Uses Floyd's Tortoise and Hare algorithm to detect cycles
 * and identify the cycle entry node.
 */
export function detectCycle(head: ListNode | null): {
  hasCycle: boolean;
  entryNode: ListNode | null;
} {
  if (!head || !head.next) {
    return { hasCycle: false, entryNode: null };
  }

  let slow: ListNode | null = head;
  let fast: ListNode | null = head;

  while (fast && fast.next) {
    slow = slow!.next;
    fast = fast.next.next;

    if (slow === fast) {
      // Cycle detected, find the entry node
      let ptr1: ListNode | null = head;
      let ptr2: ListNode | null = slow;

      while (ptr1 !== ptr2) {
        ptr1 = ptr1!.next;
        ptr2 = ptr2!.next;
      }

      return {
        hasCycle: true,
        entryNode: ptr1,
      };
    }
  }

  return {
    hasCycle: false,
    entryNode: null,
  };
}

/**
 * Helper to get a node at a 0-based index.
 */
export function getNodeAt(
  head: ListNode | null,
  index: number,
): ListNode | null {
  let curr = head;
  let i = 0;
  while (curr && i < index) {
    curr = curr.next;
    i++;
  }
  return curr;
}

export { ListNode };

/**
 * Random ListNode (LeetCode 138 - Copy List with Random Pointer)
 */
export class RandomListNode {
  val: number;
  next: RandomListNode | null;
  random: RandomListNode | null;

  constructor(
    val?: number,
    next?: RandomListNode | null,
    random?: RandomListNode | null,
  ) {
    this.val = val === undefined ? 0 : val;
    this.next = next === undefined ? null : next;
    this.random = random === undefined ? null : random;
  }
}

/**
 * Builds a linked list with random pointers from an array of [val, randomIndex] tuples.
 */
export function createRandomLinkedList(
  data: [number, number | null][],
): RandomListNode | null {
  if (!data || data.length === 0) return null;
  const nodes = data.map(([val]) => new RandomListNode(val));
  for (let i = 0; i < nodes.length; i++) {
    if (i < nodes.length - 1) {
      nodes[i].next = nodes[i + 1];
    }
    const randomIndex = data[i][1];
    if (
      randomIndex !== null &&
      randomIndex !== undefined &&
      randomIndex >= 0 &&
      randomIndex < nodes.length
    ) {
      nodes[i].random = nodes[randomIndex];
    }
  }
  return nodes[0];
}

/**
 * Serializes a random linked list into [[val, randomIndex], ...].
 */
export function randomLinkedListToArray(
  head: RandomListNode | null,
): [number, number | null][] {
  if (!head) return [];
  const nodes: RandomListNode[] = [];
  const nodeToIndex = new Map<RandomListNode, number>();
  let curr: RandomListNode | null = head;
  while (curr && !nodeToIndex.has(curr)) {
    nodeToIndex.set(curr, nodes.length);
    nodes.push(curr);
    curr = curr.next;
  }
  return nodes.map((node) => [
    node.val,
    node.random && nodeToIndex.has(node.random)
      ? nodeToIndex.get(node.random)!
      : null,
  ]);
}
