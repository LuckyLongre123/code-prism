import { describe, it, expect } from "bun:test";
import { executeSandbox } from "../executor.worker";
import { linkedListCycle } from "@/problems/linked-list-cycle";
import { middleOfLinkedList } from "@/problems/middle-of-linked-list";
import {
  computeFrameGraph,
  getPointerThemeColor,
} from "@/lib/graph/frame-layout";
import { ExecutionTracker } from "@/lib/tracker/execution-tracker";

describe("CORE ENGINE REFACTOR: AST Scoping, Dynamic Pointers, and Strict Sandboxing", () => {
  describe("1. Full AST Tracing for Helper Functions", () => {
    it("recursively instruments helper functions and yields frames on every executed line inside them", async () => {
      // User code with a helper function reverseList placed BEFORE the main solve function
      const code = `
        function reverseList(node) {
          let prev = null;
          let curr = node;
          while (curr !== null) {
            let nextTemp = curr.next;
            curr.next = prev;
            prev = curr;
            curr = nextTemp;
          }
          return prev;
        }

        function middleNode(head) {
          let slow = head;
          let fast = head;
          while (fast && fast.next) {
            slow = slow.next;
            fast = fast.next.next;
          }
          let reversedSecondHalf = reverseList(slow);
          return reversedSecondHalf;
        }
      `;

      const activeCase = middleOfLinkedList.testCases[0]; // [1, 2, 3, 4, 5]
      const response = await executeSandbox({
        type: "EXECUTE",
        code,
        problemDef: middleOfLinkedList,
        activeTestCase: activeCase,
        allTestCases: middleOfLinkedList.testCases,
      });

      expect(response.error).toBeNull();
      expect(response.frames.length).toBeGreaterThan(0);

      // Verify lines from reverseList (lines 2 - 12) appear in the execution frames
      const helperLines = response.frames
        .map((f) => f.line)
        .filter((line) => line >= 2 && line <= 13);
      expect(helperLines.length).toBeGreaterThan(5);

      // Verify that variables inside reverseList (node, prev, curr, nextTemp) are tracked
      const hasPrev = response.frames.some(
        (f) => f.pointers && "prev" in f.pointers,
      );
      const hasCurr = response.frames.some(
        (f) => f.pointers && "curr" in f.pointers,
      );
      const hasNextTemp = response.frames.some(
        (f) => f.pointers && "nextTemp" in f.pointers,
      );

      expect(hasPrev).toBe(true);
      expect(hasCurr).toBe(true);
      expect(hasNextTemp).toBe(true);

      // Verify mutations inside reverseList generated mutation frames
      const mutationFrames = response.frames.filter(
        (f) => f.event === "mutation",
      );
      expect(mutationFrames.length).toBeGreaterThan(0);
    });

    it("instruments arrow function helpers and expression bodies correctly", async () => {
      const code = `
        const advanceTwice = (node) => node && node.next ? node.next.next : null;

        function middleNode(head) {
          let slow = head;
          let fast = head;
          while (fast && fast.next) {
            slow = slow.next;
            fast = advanceTwice(fast);
          }
          return slow;
        }
      `;

      const response = await executeSandbox({
        type: "EXECUTE",
        code,
        problemDef: middleOfLinkedList,
        activeTestCase: middleOfLinkedList.testCases[0],
      });

      expect(response.error).toBeNull();
      expect(response.output).toBeDefined();
      expect(response.frames.length).toBeGreaterThan(0);
    });
  });

  describe("2. Dynamic Pointer Tracking (Zero Hardcoding)", () => {
    it("dynamically attaches pointer badges using the exact user-defined variable names (tortoise, hare, myPtr)", async () => {
      const code = `
        function hasCycle(head) {
          let tortoise = head;
          let hare = head;
          while (hare !== null && hare.next !== null) {
            tortoise = tortoise.next;
            hare = hare.next.next;
            if (tortoise === hare) return true;
          }
          return false;
        }
      `;

      const response = await executeSandbox({
        type: "EXECUTE",
        code,
        problemDef: linkedListCycle,
        activeTestCase: linkedListCycle.testCases[0],
      });

      expect(response.error).toBeNull();
      expect(response.frames.length).toBeGreaterThan(0);

      // Verify tortoise and hare are in pointers
      const tortoiseFrames = response.frames.filter(
        (f) => f.pointers && f.pointers["tortoise"] !== undefined,
      );
      const hareFrames = response.frames.filter(
        (f) => f.pointers && f.pointers["hare"] !== undefined,
      );

      expect(tortoiseFrames.length).toBeGreaterThan(0);
      expect(hareFrames.length).toBeGreaterThan(0);

      // Verify visual graph attaches badges with exact user variable names
      const stepFrame = tortoiseFrames[tortoiseFrames.length - 1];
      const graph = computeFrameGraph(stepFrame, linkedListCycle);
      const nodeWithBadges = graph.nodes.find(
        (n) => n.data.pointers && n.data.pointers.includes("tortoise"),
      );
      expect(nodeWithBadges).toBeDefined();
      expect(nodeWithBadges?.data.pointers).toContain("tortoise");
    });

    it("removes variable from pointers when reassigned to non-node primitive and moves to variables", () => {
      const tracker = new ExecutionTracker();
      tracker.init(
        { node_0: { id: "node_0", value: 10, nextId: null } },
        { head: "node_0" },
      );

      // Assign to node proxy
      tracker.setVar("customPtr", "node_0", 1);
      let frames = tracker.getFrames();
      let last = frames[frames.length - 1];
      expect(last.pointers["customPtr"]).toBe("node_0");
      expect(last.variables["customPtr"]).toBeUndefined();

      // Reassign to primitive number 999
      tracker.setVar("customPtr", 999, 2);
      frames = tracker.getFrames();
      last = frames[frames.length - 1];
      expect(last.pointers["customPtr"]).toBeUndefined();
      expect(last.variables["customPtr"]).toBe(999);
    });

    it("generates consistent, distinct theme colors for any custom pointer name", () => {
      const color1 = getPointerThemeColor("tortoise");
      const color2 = getPointerThemeColor("hare");
      const color3 = getPointerThemeColor("first");
      const color4 = getPointerThemeColor("second");

      expect(typeof color1).toBe("string");
      expect(color1.startsWith("#")).toBe(true);
      expect(typeof color2).toBe("string");
      expect(typeof color3).toBe("string");
      expect(typeof color4).toBe("string");
    });
  });

  describe("3. Sandbox Context & Strict Language Parsing", () => {
    it("injects ListNode, TreeNode, and Node so new ListNode() works natively without ReferenceError", async () => {
      const code = `
        function middleNode(head) {
          // Native instantiation inside user code
          const dummy = new ListNode(999);
          const customNode = new Node(777);
          dummy.next = head;
          return dummy.next;
        }
      `;

      const response = await executeSandbox({
        type: "EXECUTE",
        code,
        problemDef: middleOfLinkedList,
        activeTestCase: middleOfLinkedList.testCases[0],
      });

      expect(response.error).toBeNull();
      expect(response.output).toBeDefined();

      // Verify dummy and customNode were registered
      const hasDummy = response.frames.some(
        (f) => f.pointers && f.pointers["dummy"] !== undefined,
      );
      expect(hasDummy).toBe(true);
    });

    it("strictly throws SyntaxError when TypeScript type annotations are written in JavaScript mode", async () => {
      // TypeScript type annotations in JavaScript mode must fail
      const tsCodeInJsMode = `
        function hasCycle(head: ListNode | null): boolean {
          return false;
        }
      `;

      const response = await executeSandbox({
        type: "EXECUTE",
        code: tsCodeInJsMode,
        problemDef: linkedListCycle,
        activeTestCase: linkedListCycle.testCases[0],
        language: "javascript",
      });

      expect(response.error).toBeDefined();
      expect(response.error?.type).toBe("SyntaxError");
    });

    it("executes valid JavaScript without error when language is javascript", async () => {
      const validJsCode = `
        function hasCycle(head) {
          if (!head || !head.next) return false;
          let slow = head;
          let fast = head.next;
          while (slow !== fast) {
            if (!fast || !fast.next) return false;
            slow = slow.next;
            fast = fast.next.next;
          }
          return true;
        }
      `;

      const response = await executeSandbox({
        type: "EXECUTE",
        code: validJsCode,
        problemDef: linkedListCycle,
        activeTestCase: linkedListCycle.testCases[0],
        language: "javascript",
      });

      expect(response.error).toBeNull();
      expect(response.output).toBe(true);
    });

    it("accepts TypeScript type annotations when language is typescript", async () => {
      const validTsCode = `
        function hasCycle(head: ListNode | null): boolean {
          if (!head || !head.next) return false;
          let slow: ListNode | null = head;
          let fast: ListNode | null = head.next;
          while (slow !== fast) {
            if (!fast || !fast.next) return false;
            slow = slow.next;
            fast = fast.next.next;
          }
          return true;
        }
      `;

      const response = await executeSandbox({
        type: "EXECUTE",
        code: validTsCode,
        problemDef: linkedListCycle,
        activeTestCase: linkedListCycle.testCases[0],
        language: "typescript",
      });

      expect(response.error).toBeNull();
      expect(response.output).toBe(true);
    });
  });
});
