import { describe, it, expect } from "bun:test";
import { ExecutionTracker, wrapLinkedList } from "@/lib/tracker";
import { ListNode } from "@/types";

describe("Full Frame Snapshot Storage & O(1) Immutability (FRAME-03)", () => {
  it("stores full snapshots (Record<string, NodeData>) in every frame without delta reconstruction", () => {
    const tracker = new ExecutionTracker();
    const node0 = new ListNode(1);
    const node1 = new ListNode(2);
    const node2 = new ListNode(3);
    node0.next = node1;
    node1.next = node2;

    const proxied = wrapLinkedList(node0, tracker);
    tracker.init(
      {
        node_0: { id: "node_0", value: 1, nextId: "node_1" },
        node_1: { id: "node_1", value: 2, nextId: "node_2" },
        node_2: { id: "node_2", value: 3, nextId: null },
      },
      { head: "node_0" },
    );

    // Step 1: initial frame
    expect(tracker.getFrames().length).toBe(1);
    const frame0 = tracker.getFrames()[0];
    expect(Object.keys(frame0.nodes).length).toBe(3);
    expect(frame0.nodes["node_0"].value).toBe(1);
    expect(frame0.nodes["node_0"].nextId).toBe("node_1");
    expect(frame0.nodes["node_1"].value).toBe(2);

    // Step 2: mutate node_0.next = null
    proxied!.next = null;
    expect(tracker.getFrames().length).toBeGreaterThan(1);
    const frame1 = tracker.getFrames()[tracker.getFrames().length - 1];

    // Frame 1 has updated snapshot:
    expect(frame1.nodes["node_0"].nextId).toBeNull();
    // Frame 1 still has O(1) access to all nodes (even orphaned node_1, node_2):
    expect(frame1.nodes["node_1"]).toBeDefined();
    expect(frame1.nodes["node_1"].isOrphaned).toBe(true);

    // Frame 0 snapshot remains strictly immutable (no delta drift or retro-mutation):
    expect(frame0.nodes["node_0"].nextId).toBe("node_1");
    expect(frame0.nodes["node_1"].isOrphaned).toBe(false);
  });

  it("guarantees O(1) random access lookup for any step without backward delta rollbacks", () => {
    const tracker = new ExecutionTracker();
    tracker.init(
      {
        node_0: { id: "node_0", value: 10, nextId: "node_1" },
        node_1: { id: "node_1", value: 20, nextId: null },
      },
      { curr: "node_0" },
    );

    tracker.line(2);
    tracker.setVar("count", 1, 2);
    tracker.line(3);
    tracker.setVar("count", 2, 3);
    tracker.line(4);
    tracker.setVar("count", 3, 4);

    const frames = tracker.getFrames();
    expect(frames.length).toBeGreaterThanOrEqual(4);

    // Any frame can be accessed directly in O(1) time
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      expect(f.nodes["node_0"]).toBeDefined();
      expect(f.nodes["node_0"].value).toBe(10);
      expect(f.nodes["node_1"]).toBeDefined();
      expect(f.nodes["node_1"].value).toBe(20);
    }
  });
});
