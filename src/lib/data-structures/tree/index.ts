/**
 * Binary Tree Data Structure Definition and Serialization Helpers (LeetCode standard)
 */
export class TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;

  constructor(val?: number, left?: TreeNode | null, right?: TreeNode | null) {
    this.val = val === undefined ? 0 : val;
    this.left = left === undefined ? null : left;
    this.right = right === undefined ? null : right;
  }
}

/**
 * Builds a binary tree from a level-order array representation (LeetCode format).
 * Example: [3, 9, 20, null, null, 15, 7]
 */
export function createBinaryTree(values: (number | null)[]): TreeNode | null {
  if (
    !values ||
    values.length === 0 ||
    values[0] === null ||
    values[0] === undefined
  ) {
    return null;
  }

  const root = new TreeNode(values[0]);
  const queue: TreeNode[] = [root];
  let i = 1;

  while (queue.length > 0 && i < values.length) {
    const current = queue.shift()!;

    // Left child
    if (i < values.length) {
      const leftVal = values[i++];
      if (leftVal !== null && leftVal !== undefined) {
        current.left = new TreeNode(leftVal);
        queue.push(current.left);
      }
    }

    // Right child
    if (i < values.length) {
      const rightVal = values[i++];
      if (rightVal !== null && rightVal !== undefined) {
        current.right = new TreeNode(rightVal);
        queue.push(current.right);
      }
    }
  }

  return root;
}

/**
 * Serializes a binary tree into a level-order array (LeetCode format).
 */
export function binaryTreeToArray(root: TreeNode | null): (number | null)[] {
  if (!root) return [];

  const result: (number | null)[] = [];
  const queue: (TreeNode | null)[] = [root];

  while (queue.length > 0) {
    const current = queue.shift();
    if (current) {
      result.push(current.val);
      queue.push(current.left);
      queue.push(current.right);
    } else {
      result.push(null);
    }
  }

  // Trim trailing nulls
  while (result.length > 0 && result[result.length - 1] === null) {
    result.pop();
  }

  return result;
}
