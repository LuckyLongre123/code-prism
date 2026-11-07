import { describe, expect, it } from "bun:test";
import { transformUserCode } from "../babel-transformer";
import { ExecutionTracker } from "@/lib/tracker/execution-tracker";
import { ListNode } from "@/types";
import { wrapLinkedList } from "@/lib/tracker";

describe("Feature: Inline Variable Evaluation at Breakpoints & Steps", () => {
  it("instruments conditionals with safe watch target getters and captures truthiness and runtime values", () => {
    const code = `
      function checkValues(head) {
        let cur = head;
        let mid = head.next;
        if (cur.val !== mid.val) {
          return true;
        }
        return false;
      }
    `;

    const transformed = transformUserCode(code, "checkValues", "javascript");
    expect(transformed).toContain("__trace.evalCond");

    // Create 1 -> 2
    const n2 = new ListNode(2);
    const n1 = new ListNode(1, n2);

    const tracker = new ExecutionTracker([5]); // Breakpoint on the if statement (line 5)
    tracker.init(
      {
        node_0: { id: "node_0", value: 1, nextId: "node_1", isOrphaned: false },
        node_1: { id: "node_1", value: 2, nextId: null, isOrphaned: false },
      },
      { head: "node_0" },
    );

    const proxiedHead = wrapLinkedList(n1, tracker);
    const runner = new Function(
      "__inputs",
      "__trace",
      `return ${transformed}(__inputs, __trace);`,
    );
    const output = runner([proxiedHead], tracker);

    expect(output).toBe(true);

    const frames = tracker.getFrames();
    const bpFrame = frames.find((f) => f.line === 5);
    expect(bpFrame).toBeDefined();
    expect(bpFrame?.inlineEvaluation).toBeDefined();

    const inlineEval = bpFrame!.inlineEvaluation!;
    expect(inlineEval.conditionResult).toBe(true);
    expect(inlineEval.variables["cur.val"]).toBe(1);
    expect(inlineEval.variables["mid.val"]).toBe(2);
    expect(inlineEval.formattedText).toBe("[True : cur.val = 1, mid.val = 2]");
  });

  it("safely handles null property access in watch targets without throwing TypeError", () => {
    const code = `
      function safeNullCheck(head) {
        let cur = null;
        if (cur && cur.val === 5) {
          return false;
        }
        return true;
      }
    `;

    const transformed = transformUserCode(code, "safeNullCheck", "javascript");
    const tracker = new ExecutionTracker([4]); // Breakpoint on line 4

    tracker.init({}, { head: null });
    const runner = new Function(
      "__inputs",
      "__trace",
      `return ${transformed}(__inputs, __trace);`,
    );
    const output = runner([null], tracker);

    expect(output).toBe(true);

    const frames = tracker.getFrames();
    const bpFrame = frames.find((f) => f.line === 4);
    expect(bpFrame).toBeDefined();
    expect(bpFrame?.inlineEvaluation).toBeDefined();

    const inlineEval = bpFrame!.inlineEvaluation!;
    expect(inlineEval.conditionResult).toBe(false);
    expect(inlineEval.variables["cur"]).toBe(null);
    expect(inlineEval.formattedText).toBe("[False : cur = null]");
  });

  it("formats non-conditional assignment lines with state after line evaluates (Value-Centric Node(v))", () => {
    const code = `
      function assignPointers(head) {
        let slow = head;
        let fast = head.next;
        slow = fast;
        return slow.val;
      }
    `;

    const transformed = transformUserCode(code, "assignPointers", "javascript");
    const n2 = new ListNode(2);
    const n1 = new ListNode(1, n2);

    const tracker = new ExecutionTracker();
    tracker.init(
      {
        node_0: { id: "node_0", value: 1, nextId: "node_1", isOrphaned: false },
        node_1: { id: "node_1", value: 2, nextId: null, isOrphaned: false },
      },
      { head: "node_0" },
    );

    const proxiedHead = wrapLinkedList(n1, tracker);
    const runner = new Function(
      "__inputs",
      "__trace",
      `return ${transformed}(__inputs, __trace);`,
    );
    runner([proxiedHead], tracker);

    const frames = tracker.getFrames();
    // Find frame where slow was assigned to fast (line 5)
    const assignFrame = frames.find(
      (f) => f.line === 5 && f.event === "pointer",
    );
    expect(assignFrame).toBeDefined();
    expect(assignFrame?.inlineEvaluation).toBeDefined();

    const inlineEval = assignFrame!.inlineEvaluation!;
    expect(inlineEval.conditionResult).toBeUndefined(); // non-conditional
    expect(inlineEval.variables["slow"]).toBe("Node(2)");
    expect(inlineEval.formattedText).toContain("slow = Node(2)");
  });

  it("filters out prototype tampering expressions like __proto__, constructor, and prototype", () => {
    const code = `
      function protoCheck(obj) {
        if (obj.__proto__ !== null) {
          return true;
        }
        return false;
      }
    `;

    const transformed = transformUserCode(code, "protoCheck", "javascript");
    // Prototype target shouldn't be extracted as watch target
    expect(transformed).not.toContain('"obj.__proto__"');
  });

  it("captures inline evaluation and appends formattedText to message on while (mid) breakpoint", () => {
    const code = `
      function whileTest(head) {
        let mid = head;
        while (mid) {
          return mid.val;
        }
        return -1;
      }
    `;

    const transformed = transformUserCode(code, "whileTest", "javascript");
    expect(transformed).toContain("__trace.evalCond");

    const n1 = new ListNode(1);
    const tracker = new ExecutionTracker([4]); // Breakpoint on while (mid) at line 4
    tracker.init(
      {
        node_0: { id: "node_0", value: 1, nextId: null, isOrphaned: false },
      },
      { head: "node_0" },
    );

    const proxiedHead = wrapLinkedList(n1, tracker);
    const runner = new Function(
      "__inputs",
      "__trace",
      `return ${transformed}(__inputs, __trace);`,
    );
    const output = runner([proxiedHead], tracker);

    expect(output).toBe(1);

    const frames = tracker.getFrames();
    const bpFrame = frames.find((f) => f.line === 4);
    expect(bpFrame).toBeDefined();
    expect(bpFrame?.inlineEvaluation).toBeDefined();
    expect(bpFrame!.inlineEvaluation!.conditionResult).toBe(true);
    expect(bpFrame!.inlineEvaluation!.variables["mid"]).toBe("Node(1)");
    expect(bpFrame!.inlineEvaluation!.formattedText).toBe(
      "[True : mid = Node(1)]",
    );
    // Fallback message remains clean 'Breakpoint hit at line X' without redundant evaluation concatenation
    expect(bpFrame!.message).toBe("Breakpoint hit at line 4");
  });

  it("fails silently if getter or evaluation throws an internal error, still emitting the frame", () => {
    const tracker = new ExecutionTracker([10]);
    tracker.init({}, { head: null });

    // Intentionally pass an invalid getter that throws an uncaught error
    const brokenGetters: [string, () => any][] = [
      [
        "crashingVar",
        () => {
          throw new Error("Uncaught getter explosion");
        },
      ],
    ];

    // evalCond should never crash the engine
    expect(() => {
      tracker.evalCond(true, 10, brokenGetters);
    }).not.toThrow();

    const frames = tracker.getFrames();
    const bpFrame = frames.find((f) => f.line === 10);
    expect(bpFrame).toBeDefined();
    expect(bpFrame?.message).toContain("Breakpoint hit at line 10");
  });
});
