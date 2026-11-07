import { transformUserCode } from "@/lib/instrumentation/babel-transformer";
import { ExecutionTracker } from "@/lib/tracker/execution-tracker";
import { wrapLinkedList } from "@/lib/tracker/proxy-node";
import { ListNode } from "@/types";
import { describe, expect, it } from "bun:test";

describe("Function Tracking Safety & Narrative Messages", () => {
  it("does not record functions in setVar or emit variable frames for functions", () => {
    const tracker = new ExecutionTracker();
    tracker.init(
      { node_0: { id: "node_0", value: 1, nextId: null, isOrphaned: false } },
      { head: "node_0" },
    );

    const dummyFn = () => 42;
    const res = tracker.setVar("myFn", dummyFn, 10, true);
    expect(res).toBe(dummyFn);

    const frames = tracker.getFrames();
    // Only the init frame should exist
    expect(frames.length).toBe(1);
    expect(frames[0].event).toBe("init");
    expect((tracker as any).currentVariables["myFn"]).toBeUndefined();
  });

  it("safely formats values in messages without expanding functions into large code blocks", () => {
    const tracker = new ExecutionTracker();
    tracker.init(
      { node_0: { id: "node_0", value: 1, nextId: null, isOrphaned: false } },
      { head: "node_0" },
    );

    // Number
    tracker.setVar("count", 10, 2);
    // Boolean
    tracker.setVar("isValid", true, 3);
    // String (short)
    tracker.setVar("msg", "hello", 4);
    // String (long - truncated)
    tracker.setVar("longStr", "a".repeat(200), 5);
    // Return val
    tracker.returnVal(true, 6);

    const frames = tracker.getFrames();
    const countFrame = frames.find((f) => f.variables?.["count"] !== undefined);
    expect(countFrame?.message).toBe("Variable count set to 10");

    const longFrame = frames.find(
      (f) => f.variables?.["longStr"] !== undefined,
    );
    expect(longFrame?.message?.length).toBeLessThan(120);
    expect(longFrame?.message).toContain("...");

    const returnFrame = frames.find((f) => f.event === "return");
    expect(returnFrame?.message).toBe("Returned true");
  });

  it("runs user code with var isPalindrome = function(head) producing clean frames without function dump", () => {
    const code = `
      function getMid(head) {
        let slow = head;
        let fast = head;
        while (fast && fast.next) {
          slow = slow.next;
          fast = fast.next.next;
        }
        return slow;
      }

      function reverse(head) {
        let prev = null;
        let cur = head;
        let next = null;
        while (cur) {
          next = cur.next;
          cur.next = prev;
          prev = cur;
          cur = next;
        }
        return prev;
      }

      var isPalindrome = function (head) {
        if (!head || !head.next) return true;
        let midPoint = getMid(head);
        let mid = reverse(midPoint);
        let midCopy = mid;
        let cur = head;
        let result = true;
        while (mid) {
          if (cur.val !== mid.val) {
            result = false;
            break;
          }
          cur = cur.next;
          mid = mid.next;
        }
        reverse(midCopy);
        return result;
      };
    `;

    const instrumented = transformUserCode(code, "isPalindrome", "javascript");
    const tracker = new ExecutionTracker();

    // 1 -> 2 -> 2 -> 1
    const n4 = new ListNode(1);
    const n3 = new ListNode(2, n4);
    const n2 = new ListNode(2, n3);
    const n1 = new ListNode(1, n2);

    const initialNodes = {
      node_0: { id: "node_0", value: 1, nextId: "node_1", isOrphaned: false },
      node_1: { id: "node_1", value: 2, nextId: "node_2", isOrphaned: false },
      node_2: { id: "node_2", value: 2, nextId: "node_3", isOrphaned: false },
      node_3: { id: "node_3", value: 1, nextId: null, isOrphaned: false },
    };
    const initialPointers = { head: "node_0" };

    tracker.init(initialNodes, initialPointers);
    const proxiedHead = wrapLinkedList(n1, tracker);

    const runner = new Function(
      "__inputs",
      "__trace",
      `return ${instrumented}(__inputs, __trace);`,
    );
    const output = runner([proxiedHead], tracker);

    expect(output).toBe(true);

    const frames = tracker.getFrames();
    expect(frames.length).toBeGreaterThan(0);

    // Frame 0 is init
    expect(frames[0].event).toBe("init");

    // NONE of the frames should contain "Variable isPalindrome set to function" or function dump
    for (const frame of frames) {
      expect(frame.message).not.toContain(
        "Variable isPalindrome set to function",
      );
      expect(frame.message).not.toContain("__opCount");
      expect(frame.message).not.toContain("__trace");
    }

    // Frame 1 should be the first algorithmic step (e.g. slow pointer initialization in getMid)
    expect(frames[1].event).toBe("pointer");
    expect(frames[1].message).toBe("Pointer slow points to node_0");
  });
});
