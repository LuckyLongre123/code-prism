import { describe, it, expect } from "bun:test";
import {
  ExecutionTracker,
  wrapLinkedList,
  wrapArrayProxy,
  createInstrumentedListNodeClass,
  NODE_ID_KEY,
} from "@/lib/tracker";
import { ListNode } from "@/types";

describe("Heap Registry Execution Tracker & Dynamic Buggy Code", () => {
  it("detects orphaned nodes when pointer assignment severs remainder of list", () => {
    const tracker = new ExecutionTracker();

    // 1 -> 2 -> 3
    const n1 = new ListNode(1);
    const n2 = new ListNode(2);
    const n3 = new ListNode(3);
    n1.next = n2;
    n2.next = n3;

    const initialNodes = {
      node_0: { id: "node_0", value: 1, nextId: "node_1" },
      node_1: { id: "node_1", value: 2, nextId: "node_2" },
      node_2: { id: "node_2", value: 3, nextId: null },
    };

    const proxiedHead = wrapLinkedList(n1, tracker);
    tracker.init(initialNodes, { head: "node_0", curr: "node_0", prev: null });

    // Step: curr.next = prev (severing node_1 and node_2 from curr!)
    (proxiedHead as any).next = null;

    const frames = tracker.getFrames();
    const lastFrame = frames[frames.length - 1];

    // node_1 and node_2 must NOT be deleted from the snapshot!
    expect(lastFrame.nodes["node_0"]).toBeDefined();
    expect(lastFrame.nodes["node_1"]).toBeDefined();
    expect(lastFrame.nodes["node_2"]).toBeDefined();

    // node_0 is pointed by curr & head -> NOT orphaned
    expect(lastFrame.nodes["node_0"].isOrphaned).toBe(false);

    // node_1 and node_2 are severed from any active pointer -> IS orphaned!
    expect(lastFrame.nodes["node_1"].isOrphaned).toBe(true);
    expect(lastFrame.nodes["node_2"].isOrphaned).toBe(true);
  });

  it("tracks dynamic node allocations created via new ListNode() inside user code", () => {
    const tracker = new ExecutionTracker();
    const InstrumentedListNode = createInstrumentedListNodeClass(tracker);

    tracker.init({}, {});

    // Student creates dummy node: const dummy = new ListNode(0);
    const dummy = new InstrumentedListNode(0);
    tracker.setVar("dummy", dummy, 2);

    // Student creates new node: const newNode = new ListNode(99);
    const newNode = new InstrumentedListNode(99);
    tracker.setVar("newNode", newNode, 3);

    // Link: dummy.next = newNode
    dummy.next = newNode;

    const frames = tracker.getFrames();
    const lastFrame = frames[frames.length - 1];

    const dummyId = (dummy as any)[NODE_ID_KEY];
    const newNodeId = (newNode as any)[NODE_ID_KEY];

    expect(dummyId).toBeDefined();
    expect(newNodeId).toBeDefined();

    expect(lastFrame.nodes[dummyId]).toBeDefined();
    expect(lastFrame.nodes[dummyId].value).toBe(0);
    expect(lastFrame.nodes[dummyId].nextId).toBe(newNodeId);

    expect(lastFrame.nodes[newNodeId]).toBeDefined();
    expect(lastFrame.nodes[newNodeId].value).toBe(99);

    // Mutated edge must be recorded
    expect(lastFrame.mutatedEdge).toBeDefined();
    expect(lastFrame.mutatedEdge?.sourceId).toBe(dummyId);
    expect(lastFrame.mutatedEdge?.newTargetId).toBe(newNodeId);
  });

  it("tracks out-of-bounds array index pointers", () => {
    const tracker = new ExecutionTracker();
    tracker.init({}, {});

    const nums = [10, 20, 30, 40, 50];
    wrapArrayProxy(nums, tracker, "nums");

    // Set valid pointer: left = 0
    tracker.setVar("left", 0, 1);
    let frames = tracker.getFrames();
    expect(frames[frames.length - 1].heapArrays?.nums?.isOutOfBounds).toBe(
      false,
    );

    // Move left out of bounds: left = -1
    tracker.setVar("left", -1, 2);
    frames = tracker.getFrames();
    expect(frames[frames.length - 1].heapArrays?.nums?.isOutOfBounds).toBe(
      true,
    );

    // Move right out of bounds: right = 10
    tracker.setVar("right", 10, 3);
    frames = tracker.getFrames();
    expect(frames[frames.length - 1].heapArrays?.nums?.isOutOfBounds).toBe(
      true,
    );
  });

  it("preserves user breakpoints with immunity against micro-step filtering", () => {
    const tracker = new ExecutionTracker([42]);
    tracker.init({}, {});

    // Normal non-breakpoint line
    tracker.line(10);
    // Breakpoint line
    tracker.line(42);

    const frames = tracker.getFrames();
    const bpFrame = frames.find((f) => f.line === 42);
    expect(bpFrame).toBeDefined();
    expect(bpFrame?.message).toContain("Breakpoint hit at line 42");
  });
});
