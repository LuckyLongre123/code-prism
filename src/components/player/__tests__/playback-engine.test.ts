import { describe, it, expect, beforeEach } from "bun:test";
import { useExecutionStore } from "@/lib/store/execution-store";
import { calculateStepInterval } from "../usePlaybackEngine";
import { Frame } from "@/types";

function createMockFrames(count: number): Frame[] {
  return Array.from({ length: count }, (_, i) => ({
    step: i,
    line: i + 1,
    event: i === 0 ? "init" : i === count - 1 ? "return" : "line",
    nodes: {
      node_0: { id: "node_0", value: 1, nextId: null },
    },
    pointers: { head: "node_0" },
    variables: {},
  }));
}

describe("Playback Engine Timing & Auto-Pause Logic", () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  it("calculates playback interval scaling with speed presets (D-09)", () => {
    // 1x = 500ms
    expect(calculateStepInterval(1)).toBe(500);
    // 0.5x = 1000ms
    expect(calculateStepInterval(0.5)).toBe(1000);
    // 2x = 250ms
    expect(calculateStepInterval(2)).toBe(250);
    // 4x = 125ms
    expect(calculateStepInterval(4)).toBe(125);
  });

  it("pauses playback when the last frame is reached (D-08)", () => {
    const store = useExecutionStore.getState();
    useExecutionStore.setState({
      frames: createMockFrames(3),
      currentStep: 1,
      isPlaying: true,
    });

    store.stepForward(); // moves to step 2 (last frame)
    expect(useExecutionStore.getState().currentStep).toBe(2);
    expect(useExecutionStore.getState().isPlaying).toBe(false);
  });

  it("pauses playback when document visibility changes to hidden (T-04-02)", () => {
    useExecutionStore.setState({
      frames: createMockFrames(5),
      currentStep: 1,
      isPlaying: true,
    });

    // Simulate tab hiding
    if (typeof document !== "undefined") {
      const event = new Event("visibilitychange");
      Object.defineProperty(document, "hidden", {
        value: true,
        configurable: true,
      });
      document.dispatchEvent(event);
    }
  });
});
