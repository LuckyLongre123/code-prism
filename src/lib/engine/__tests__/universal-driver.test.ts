import { describe, it, expect } from "bun:test";
import {
  UniversalEngineDriver,
  createUniversalProblemDef,
} from "../driver-factory";
import { TreeNode } from "@/lib/data-structures/tree";
import { ListNode } from "@/types";

describe("Universal Engine Driver Factory (Multi-DS Scalability)", () => {
  it("deserializes and validates Linked List problems", () => {
    const driver = new UniversalEngineDriver({
      paramTypes: ["ListNode"],
      returnType: "ListNode",
      fnName: "reverseList",
      visualizerInstructions: { type: "linked-list" },
    });

    const { args, problemInput } = driver.deserializeInput([1, 2, 3]);
    expect(args.length).toBe(1);
    expect((args[0] as ListNode).val).toBe(1);
    expect((args[0] as ListNode).next?.val).toBe(2);
    expect(problemInput.type).toBe("explicit");

    // Validation
    const validation = driver.validate(args[0], [1, 2, 3]);
    expect(validation.passed).toBe(true);

    const failValidation = driver.validate(args[0], [3, 2, 1]);
    expect(failValidation.passed).toBe(false);
  });

  it("deserializes and validates Binary Tree problems from LeetCode level-order arrays", () => {
    const driver = new UniversalEngineDriver({
      paramTypes: ["BinaryTreeNode"],
      returnType: "BinaryTreeNode",
      fnName: "invertTree",
      visualizerInstructions: { type: "binary-tree" },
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
    expect(serialized.__type).toBe("BinaryTreeNode");
    expect(serialized.values).toEqual([4, 2, 7, 1, 3, 6, 9]);

    // Validation
    const validation = driver.validate(root, [4, 2, 7, 1, 3, 6, 9]);
    expect(validation.passed).toBe(true);
  });

  it("handles in-place void-mutate problems (e.g. reorder-list, in-place sort)", () => {
    const driver = new UniversalEngineDriver({
      paramTypes: ["ListNode"],
      returnType: "void-mutate",
      fnName: "reorderList",
      visualizerInstructions: { type: "linked-list" },
    });

    const { args } = driver.deserializeInput([1, 2, 3, 4]);
    const _head = args[0] as ListNode;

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

  it("strictly validates boolean outputs without falsey coercion", () => {
    const driver = new UniversalEngineDriver({
      paramTypes: ["ListNode"],
      returnType: "boolean",
      fnName: "hasCycle",
      visualizerInstructions: { type: "linked-list" },
    });

    expect(driver.validate(true, true).passed).toBe(true);
    expect(driver.validate(false, false).passed).toBe(true);
    expect(driver.validate(null, false).passed).toBe(false);
    expect(driver.validate(0, false).passed).toBe(false);
    expect(driver.validate(undefined, false).passed).toBe(false);
  });

  it("creates a complete ProblemDef adapter from universal config", () => {
    const problemDef = createUniversalProblemDef(
      "two-sum",
      "Two Sum",
      "Easy",
      "Array",
      "Given an array of integers...",
      { typescript: "function twoSum() {}", javascript: "", cpp: "" },
      [
        {
          id: "1",
          input: { nums: [2, 7, 11, 15], target: 9 },
          expected: [0, 1],
        },
      ],
      {
        paramTypes: ["number[]", "number"],
        returnType: "number[]",
        fnName: "twoSum",
        visualizerInstructions: { type: "1d-array" },
      },
    );

    expect(problemDef.id).toBe("two-sum");
    expect(problemDef.title).toBe("Two Sum");
    expect(problemDef.testCases.length).toBe(1);

    const validation = problemDef.validate([0, 1], {
      testCase: problemDef.testCases[0],
    } as any);
    expect(validation.passed).toBe(true);
  });

  it("supports CyclicListNode with cyclePosParam and hiddenFromUserFn", () => {
    const driver = new UniversalEngineDriver({
      fnName: "detectCycle",
      params: [
        { name: "head", type: "CyclicListNode", cyclePosParam: "pos" },
        { name: "pos", type: "number", hiddenFromUserFn: true },
      ],
      returnContract: {
        type: "ListNodeRef",
        comparator: "node-reference-id",
        resultFormatter: "leetcode-cycle-node",
      },
    });

    const { args } = driver.deserializeInput({ head: [3, 2, 0, -4], pos: 1 });
    // pos is hidden from user function args
    expect(args.length).toBe(1);
    const head = args[0] as ListNode;
    expect(head.val).toBe(3);
    // Cycle exists: tail (-4) connects to node index 1 (val 2)
    expect(head.next?.next?.next?.next?.val).toBe(2);

    // Node reference validation
    const cycleEntry = head.next!; // Node with val 2
    const valid = driver.validate(cycleEntry, cycleEntry);
    expect(valid.passed).toBe(true);

    // Returning a cloned node should FAIL node-reference-id validation
    const clonedNode = new ListNode(2);
    const invalid = driver.validate(clonedNode, cycleEntry);
    expect(invalid.passed).toBe(false);

    // Formatter tests
    expect(driver.formatResult(cycleEntry, 1)).toBe(
      "tail connects to node index 1",
    );
    expect(driver.formatResult(null)).toBe("no cycle");
  });

  it("deserializes cyclic linked list when param type is ListNode and input has pos", () => {
    const driver = new UniversalEngineDriver({
      fnName: "hasCycle",
      params: [{ name: "head", type: "ListNode" }],
      returnContract: {
        type: "boolean",
        comparator: "strict-boolean",
        resultFormatter: "standard",
      },
    });

    // 1. Multi-node cycle with pos = 1: [3, 2, 0, -4], pos: 1
    const res1 = driver.deserializeInput({ list: [3, 2, 0, -4], pos: 1 });
    const head1 = res1.args[0] as ListNode;
    expect(head1).toBeDefined();
    expect(head1.val).toBe(3);
    // tail node is -4, next should be 2 (node at pos 1)
    const node1_pos1 = head1.next!;
    expect(node1_pos1.val).toBe(2);
    const node1_tail = head1.next!.next!.next!;
    expect(node1_tail.val).toBe(-4);
    expect(node1_tail.next).toBe(node1_pos1); // Exact reference identity cycle!

    // 2. Self-loop cycle with pos = 0 on two-node list: [1, 2], pos: 0
    const res2 = driver.deserializeInput({ head: [1, 2], pos: 0 });
    const head2 = res2.args[0] as ListNode;
    expect(head2.next!.next).toBe(head2); // tail connects back to head

    // 3. Linear list with pos = -1: [1], pos: -1
    const res3 = driver.deserializeInput({ list: [1], pos: -1 });
    const head3 = res3.args[0] as ListNode;
    expect(head3.val).toBe(1);
    expect(head3.next).toBeNull();

    // 4. Linear list without pos field: [1, 2, 3]
    const res4 = driver.deserializeInput({ list: [1, 2, 3] });
    const head4 = res4.args[0] as ListNode;
    expect(head4.next!.next!.next).toBeNull();
  });

  it("validates node-reference-id against LeetCode string descriptors and indices", () => {
    const driver = new UniversalEngineDriver({
      fnName: "detectCycle",
      params: [{ name: "head", type: "ListNode" }],
      returnContract: {
        type: "ListNodeRef",
        comparator: "node-reference-id",
        resultFormatter: "leetcode-cycle-node",
      },
    });

    const { args, mutatedTargetRef } = driver.deserializeInput({
      list: [3, 2, 0, -4],
      pos: 1,
    });
    const head = args[0] as ListNode;
    const cycleEntry = head.next!; // Node with val 2 at index 1

    // Validates against descriptor string 'tail connects to node index 1'
    const validDescriptor = driver.validate(
      cycleEntry,
      "tail connects to node index 1",
      mutatedTargetRef?.target,
    );
    expect(validDescriptor.passed).toBe(true);

    // Validates against number index 1
    const validIndex = driver.validate(cycleEntry, 1, mutatedTargetRef?.target);
    expect(validIndex.passed).toBe(true);

    // Fails when wrong node returned
    const invalidNode = head.next!.next!; // val 0 (index 2)
    const invalid = driver.validate(
      invalidNode,
      "tail connects to node index 1",
      mutatedTargetRef?.target,
    );
    expect(invalid.passed).toBe(false);

    // Validates no cycle
    const noCycle = driver.validate(null, "no cycle", null);
    expect(noCycle.passed).toBe(true);
  });

  it("supports RandomListNode creation and serialization", () => {
    const driver = new UniversalEngineDriver({
      fnName: "copyRandomList",
      params: [{ name: "head", type: "RandomListNode" }],
      returnContract: {
        type: "RandomListNode",
        comparator: "strict-deep-equal",
      },
    });

    const raw = [
      [7, null],
      [13, 0],
      [11, 4],
      [10, 2],
      [1, 0],
    ];
    const { args } = driver.deserializeInput(raw);
    const head = args[0] as any;
    expect(head.val).toBe(7);
    expect(head.next.val).toBe(13);
    expect(head.next.random.val).toBe(7);

    const serialized = driver.serializeOutput(head) as any;
    expect(serialized.__type).toBe("RandomListNode");
    expect(serialized.values).toEqual(raw);
  });

  it("enforces readOnlyInput constraint against in-place mutations", () => {
    const driver = new UniversalEngineDriver(
      {
        fnName: "findDuplicate",
        params: [{ name: "nums", type: "number[]" }],
        returnContract: { type: "number", comparator: "strict-deep-equal" },
      },
      {
        rawText: [],
        rules: { readOnlyInput: true },
      },
    );

    const { args, initialArgsSnapshot } = driver.deserializeInput([
      1, 3, 4, 2, 2,
    ]);
    const nums = args[0] as number[];

    // Mutate nums
    nums[0] = 99;

    const validation = driver.validate(2, 2, nums, initialArgsSnapshot);
    expect(validation.passed).toBe(false);
    expect(validation.message).toMatch(/read-only input/i);
  });

  it("validates custom testcase constraints and evaluates dynamic oracle code", () => {
    const driver = new UniversalEngineDriver({
      fnName: "twoSum",
      params: [
        { name: "nums", type: "number[]" },
        { name: "target", type: "number" },
      ],
      returnContract: { type: "number[]", comparator: "strict-deep-equal" },
      oracleSolverCode: `
        function solve(nums, target) {
          const map = new Map();
          for (let i = 0; i < nums.length; i++) {
            const diff = target - nums[i];
            if (map.has(diff)) return [map.get(diff), i];
            map.set(nums[i], i);
          }
          return [];
        }
      `,
    });

    // Constraint validation: maxNodes limit
    const valid = driver.validateConstraints([1, 2, 3], { maxNodes: 5 });
    expect(valid.isValid).toBe(true);

    const invalid = driver.validateConstraints([1, 2, 3, 4, 5, 6], {
      maxNodes: 5,
    });
    expect(invalid.isValid).toBe(false);

    // Dynamic oracle solver
    const expected = driver.evaluateOracle({ nums: [2, 7, 11, 15], target: 9 });
    expect(expected).toEqual([0, 1]);
  });
});
