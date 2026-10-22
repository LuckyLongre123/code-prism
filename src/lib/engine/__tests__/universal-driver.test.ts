import { describe, it, expect } from 'bun:test';
import { UniversalEngineDriver, createUniversalProblemDef } from '../driver-factory';
import { TreeNode } from '@/lib/data-structures/tree';
import { ListNode } from '@/types';

describe('Universal Engine Driver Factory (Multi-DS Scalability)', () => {
  it('deserializes and validates Linked List problems', () => {
    const driver = new UniversalEngineDriver({
      paramTypes: ['ListNode'],
      returnType: 'ListNode',
      fnName: 'reverseList',
      visualizerInstructions: { type: 'linked-list' },
    });

    const { args, problemInput } = driver.deserializeInput([1, 2, 3]);
    expect(args.length).toBe(1);
    expect((args[0] as ListNode).val).toBe(1);
    expect((args[0] as ListNode).next?.val).toBe(2);
    expect(problemInput.type).toBe('explicit');

    // Validation
    const validation = driver.validate(args[0], [1, 2, 3]);
    expect(validation.passed).toBe(true);

    const failValidation = driver.validate(args[0], [3, 2, 1]);
    expect(failValidation.passed).toBe(false);
  });

  it('deserializes and validates Binary Tree problems from LeetCode level-order arrays', () => {
    const driver = new UniversalEngineDriver({
      paramTypes: ['BinaryTreeNode'],
      returnType: 'BinaryTreeNode',
      fnName: 'invertTree',
      visualizerInstructions: { type: 'binary-tree' },
    });

    // LeetCode tree [4, 2, 7, 1, 3, 6, 9]
    const { args } = driver.deserializeInput([4, 2, 7, 1, 3, 6, 9]);
    const root = args[0] as TreeNode;
    expect(root).toBeDefined();
    expect(root.val).toBe(4);
    expect(root.left?.val).toBe(2);
    expect(root.right?.val).toBe(7);
    expect(root.left?.left?.val).toBe(1);
    expect(root.left?.right?.val).toBe(3);

    // Serialization
    const serialized = driver.serializeOutput(root) as any;
    expect(serialized.__type).toBe('BinaryTreeNode');
    expect(serialized.values).toEqual([4, 2, 7, 1, 3, 6, 9]);

    // Validation
    const validation = driver.validate(root, [4, 2, 7, 1, 3, 6, 9]);
    expect(validation.passed).toBe(true);
  });

  it('handles in-place void-mutate problems (e.g. reorder-list, in-place sort)', () => {
    const driver = new UniversalEngineDriver({
      paramTypes: ['ListNode'],
      returnType: 'void-mutate',
      fnName: 'reorderList',
      visualizerInstructions: { type: 'linked-list' },
    });

    const { args } = driver.deserializeInput([1, 2, 3, 4]);
    const head = args[0] as ListNode;

    // Mutate list in-place: 1 -> 4 -> 2 -> 3
    const n1 = new ListNode(1);
    const n4 = new ListNode(4);
    const n2 = new ListNode(2);
    const n3 = new ListNode(3);
    n1.next = n4;
    n4.next = n2;
    n2.next = n3;

    // Actual return of function is undefined
    const validation = driver.validate(undefined, [1, 4, 2, 3], n1);
    expect(validation.passed).toBe(true);
  });

  it('strictly validates boolean outputs without falsey coercion', () => {
    const driver = new UniversalEngineDriver({
      paramTypes: ['ListNode'],
      returnType: 'boolean',
      fnName: 'hasCycle',
      visualizerInstructions: { type: 'linked-list' },
    });

    expect(driver.validate(true, true).passed).toBe(true);
    expect(driver.validate(false, false).passed).toBe(true);
    expect(driver.validate(null, false).passed).toBe(false);
    expect(driver.validate(0, false).passed).toBe(false);
    expect(driver.validate(undefined, false).passed).toBe(false);
  });

  it('creates a complete ProblemDef adapter from universal config', () => {
    const problemDef = createUniversalProblemDef(
      'two-sum',
      'Two Sum',
      'Easy',
      'Array',
      'Given an array of integers...',
      { typescript: 'function twoSum() {}', javascript: '', cpp: '' },
      [{ id: '1', input: { nums: [2, 7, 11, 15], target: 9 }, expected: [0, 1] }],
      {
        paramTypes: ['number[]', 'number'],
        returnType: 'number[]',
        fnName: 'twoSum',
        visualizerInstructions: { type: '1d-array' },
      }
    );

    expect(problemDef.id).toBe('two-sum');
    expect(problemDef.title).toBe('Two Sum');
    expect(problemDef.testCases.length).toBe(1);

    const validation = problemDef.validate([0, 1], { testCase: problemDef.testCases[0] } as any);
    expect(validation.passed).toBe(true);
  });
});
