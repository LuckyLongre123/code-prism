import { describe, it, expect, beforeEach } from "bun:test";
import { ExecutionTracker } from "@/lib/tracker/execution-tracker";

describe("ExecutionTracker Map Serialization & Mutation Tracking", () => {
  let tracker: ExecutionTracker;

  beforeEach(() => {
    tracker = new ExecutionTracker();
    tracker.init({}, {});
  });

  it("captures Map declaration and tracks it via createMapProxy", () => {
    const map = new Map<string, number>();
    const tracked = tracker.setVar("myMap", map, 5, true);

    expect(tracked).toBeDefined();
    expect((tracked as any).__isMapProxy).toBe(true);
  });

  it("records mutation frames on Map.set with serialized entries", () => {
    const map = new Map<string, number>();
    const tracked = tracker.setVar("counts", map, 5, true) as Map<
      string,
      number
    >;

    // Mutate map via .set()
    tracked.set("first", 10);
    tracked.set("second", 20);

    const frames = tracker.getFrames();
    expect(frames.length).toBeGreaterThan(0);

    const lastFrame = frames[frames.length - 1];
    expect(lastFrame.event).toBe("mutation");
    expect(lastFrame._maps).toBeDefined();
    expect(lastFrame._maps!["counts"]).toBeDefined();

    const entries = lastFrame._maps!["counts"];
    expect(entries.length).toBe(2);
    expect(entries[0]).toEqual({
      key: "first",
      keyType: "str",
      val: 10,
      valType: "num",
    });
    expect(entries[1]).toEqual({
      key: "second",
      keyType: "str",
      val: 20,
      valType: "num",
    });
  });

  it("records mutation frames on Map.delete and Map.clear", () => {
    const map = new Map<number, string>();
    const tracked = tracker.setVar("cache", map, 2, true) as Map<
      number,
      string
    >;

    tracked.set(1, "one");
    tracked.set(2, "two");
    expect(tracker.getFrames().length).toBeGreaterThan(0);

    // Delete key 1
    tracked.delete(1);
    let frames = tracker.getFrames();
    let lastFrame = frames[frames.length - 1];
    expect(lastFrame.event).toBe("mutation");
    expect(lastFrame._maps!["cache"].length).toBe(1);
    expect(lastFrame._maps!["cache"][0].key).toBe("2");

    // Clear map
    tracked.clear();
    frames = tracker.getFrames();
    lastFrame = frames[frames.length - 1];
    expect(lastFrame.event).toBe("mutation");
    expect(lastFrame._maps!["cache"].length).toBe(0);
  });

  it("formats Map instances as Map(size) in formatInlineValue and variables snapshot", () => {
    const map = new Map<string, number>();
    map.set("a", 1);
    map.set("b", 2);

    expect(tracker.formatInlineValue(map)).toBe("Map(2)");

    tracker.setVar("myMap", map, 10, true);
    const frames = tracker.getFrames();
    const lastFrame = frames[frames.length - 1];
    expect(lastFrame.variables["myMap"]).toBe("Map(2)");
  });
});
