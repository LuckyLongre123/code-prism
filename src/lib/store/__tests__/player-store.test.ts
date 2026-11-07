import { describe, it, expect, beforeEach } from "bun:test";
import { useExecutionStore } from "../execution-store";
import { Frame } from "@/types";

function createMockFrames(count: number): Frame[] {
  return Array.from({ length: count }, (_, i) => ({
    step: i,
    line: i + 1,
    event: i === 0 ? "init" : i === count - 1 ? "return" : "line",
    nodes: {
      node_0: { id: "node_0", value: 1, nextId: "node_1" },
      node_1: { id: "node_1", value: 2, nextId: null },
    },
    pointers: {
      head: "node_0",
      curr: i === 0 ? "node_0" : "node_1",
    },
    variables: { i },
    message: `Step ${i}`,
  }));
}

describe("Zustand Player Store Slice (Time-Travel)", () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  it("initializes with default player state", () => {
    const state = useExecutionStore.getState();
    expect(state.currentStep).toBe(0);
    expect(state.isPlaying).toBe(false);
    expect(state.playbackSpeed).toBe(1);
    expect(state.isPlayerOpen).toBe(false);
    expect(state.autoFollow).toBe(true);
  });

  it("clamps setCurrentStep strictly within [0, frames.length - 1] (T-04-04)", () => {
    const store = useExecutionStore.getState();
    useExecutionStore.setState({ frames: createMockFrames(5) });

    // Valid index
    store.setCurrentStep(3);
    expect(useExecutionStore.getState().currentStep).toBe(3);

    // Negative index clamps to 0
    store.setCurrentStep(-10);
    expect(useExecutionStore.getState().currentStep).toBe(0);

    // Out of bounds clamps to frames.length - 1 (4)
    store.setCurrentStep(999);
    expect(useExecutionStore.getState().currentStep).toBe(4);
  });

  it("clamps currentStep to 0 when frames are empty", () => {
    const store = useExecutionStore.getState();
    useExecutionStore.setState({ frames: [] });

    store.setCurrentStep(5);
    expect(useExecutionStore.getState().currentStep).toBe(0);
    store.setCurrentStep(-2);
    expect(useExecutionStore.getState().currentStep).toBe(0);
  });

  it("steps forward by 1 and auto-pauses at the last frame", () => {
    const store = useExecutionStore.getState();
    useExecutionStore.setState({
      frames: createMockFrames(3),
      isPlaying: true,
      currentStep: 0,
    });

    store.stepForward();
    expect(useExecutionStore.getState().currentStep).toBe(1);
    expect(useExecutionStore.getState().isPlaying).toBe(true);

    store.stepForward();
    expect(useExecutionStore.getState().currentStep).toBe(2);
    // Reached last frame: should pause
    expect(useExecutionStore.getState().isPlaying).toBe(false);

    // Stepping forward again stays at last frame
    store.stepForward();
    expect(useExecutionStore.getState().currentStep).toBe(2);
  });

  it("steps backward by 1 until step 0", () => {
    const store = useExecutionStore.getState();
    useExecutionStore.setState({ frames: createMockFrames(3), currentStep: 2 });

    store.stepBackward();
    expect(useExecutionStore.getState().currentStep).toBe(1);

    store.stepBackward();
    expect(useExecutionStore.getState().currentStep).toBe(0);

    // Stepping backward again stays at 0
    store.stepBackward();
    expect(useExecutionStore.getState().currentStep).toBe(0);
  });

  it("jumpToStart and jumpToEnd navigate to boundaries", () => {
    const store = useExecutionStore.getState();
    useExecutionStore.setState({
      frames: createMockFrames(10),
      currentStep: 4,
    });

    store.jumpToStart();
    expect(useExecutionStore.getState().currentStep).toBe(0);

    store.jumpToEnd();
    expect(useExecutionStore.getState().currentStep).toBe(9);
  });

  it("toggles isPlaying and rewinds if starting from end", () => {
    const store = useExecutionStore.getState();
    useExecutionStore.setState({
      frames: createMockFrames(5),
      currentStep: 2,
      isPlaying: false,
    });

    store.togglePlay();
    expect(useExecutionStore.getState().isPlaying).toBe(true);

    store.togglePlay();
    expect(useExecutionStore.getState().isPlaying).toBe(false);

    // If at end, togglePlay resets to 0 and starts playing
    useExecutionStore.setState({ currentStep: 4, isPlaying: false });
    store.togglePlay();
    expect(useExecutionStore.getState().currentStep).toBe(0);
    expect(useExecutionStore.getState().isPlaying).toBe(true);
  });

  it("sets playback speed only to valid preset values (0.5, 1, 2, 4)", () => {
    const store = useExecutionStore.getState();
    store.setPlaybackSpeed(2);
    expect(useExecutionStore.getState().playbackSpeed).toBe(2);

    store.setPlaybackSpeed(0.5);
    expect(useExecutionStore.getState().playbackSpeed).toBe(0.5);

    store.setPlaybackSpeed(4);
    expect(useExecutionStore.getState().playbackSpeed).toBe(4);

    // Invalid speed defaults or falls back to 1
    store.setPlaybackSpeed(3 as any);
    expect(useExecutionStore.getState().playbackSpeed).toBe(1);
  });

  it("controls isPlayerOpen and toggles autoFollow", () => {
    const store = useExecutionStore.getState();
    store.setIsPlayerOpen(true);
    expect(useExecutionStore.getState().isPlayerOpen).toBe(true);

    store.setIsPlayerOpen(false);
    expect(useExecutionStore.getState().isPlayerOpen).toBe(false);

    expect(useExecutionStore.getState().autoFollow).toBe(true);
    store.toggleAutoFollow();
    expect(useExecutionStore.getState().autoFollow).toBe(false);
    store.toggleAutoFollow();
    expect(useExecutionStore.getState().autoFollow).toBe(true);
  });

  it("clears player state on reset()", () => {
    useExecutionStore.setState({
      frames: createMockFrames(5),
      currentStep: 3,
      isPlaying: true,
      isPlayerOpen: true,
    });

    useExecutionStore.getState().reset();
    const state = useExecutionStore.getState();
    expect(state.currentStep).toBe(0);
    expect(state.isPlaying).toBe(false);
    expect(state.isPlayerOpen).toBe(false);
    expect(state.frames).toHaveLength(0);
  });
});
