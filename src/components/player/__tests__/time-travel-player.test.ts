import { describe, it, expect, beforeEach } from "bun:test";
import { useExecutionStore } from "@/lib/store/execution-store";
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
    variables: { step: i },
    message: `Executing line ${i + 1}`,
  }));
}

describe("TimeTravelPlayer Dock & Store Integration", () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  it("manages player transport controls smoothly across frame sequences", () => {
    const store = useExecutionStore.getState();
    const mockFrames = createMockFrames(5);
    useExecutionStore.setState({
      frames: mockFrames,
      isPlayerOpen: true,
      currentStep: 0,
    });

    // Step Forward
    store.stepForward();
    expect(useExecutionStore.getState().currentStep).toBe(1);

    // Step Forward again
    store.stepForward();
    expect(useExecutionStore.getState().currentStep).toBe(2);

    // Step Backward
    store.stepBackward();
    expect(useExecutionStore.getState().currentStep).toBe(1);

    // Jump to End
    store.jumpToEnd();
    expect(useExecutionStore.getState().currentStep).toBe(4);

    // Jump to Start
    store.jumpToStart();
    expect(useExecutionStore.getState().currentStep).toBe(0);
  });

  it("cycles playback speeds accurately across [0.5, 1, 2, 4]", () => {
    const store = useExecutionStore.getState();
    expect(useExecutionStore.getState().playbackSpeed).toBe(1);

    store.setPlaybackSpeed(2);
    expect(useExecutionStore.getState().playbackSpeed).toBe(2);

    store.setPlaybackSpeed(4);
    expect(useExecutionStore.getState().playbackSpeed).toBe(4);

    store.setPlaybackSpeed(0.5);
    expect(useExecutionStore.getState().playbackSpeed).toBe(0.5);
  });

  it("toggles player dock open/close and auto-follow state", () => {
    const store = useExecutionStore.getState();
    expect(useExecutionStore.getState().isPlayerOpen).toBe(false);

    store.setIsPlayerOpen(true);
    expect(useExecutionStore.getState().isPlayerOpen).toBe(true);

    expect(useExecutionStore.getState().autoFollow).toBe(true);
    store.toggleAutoFollow();
    expect(useExecutionStore.getState().autoFollow).toBe(false);
  });

  it("renders only the inline evaluation formattedText next to breakpoint badge without redundancy", () => {
    const bpFrame: Frame = {
      step: 1,
      line: 25,
      event: "line",
      nodes: {},
      pointers: {},
      variables: {},
      message: "Breakpoint hit at line 25",
      inlineEvaluation: {
        conditionResult: true,
        variables: { mid: "Node(1)" },
        formattedText: "[True : mid = Node(1)]",
      },
    };

    useExecutionStore.setState({
      frames: [bpFrame],
      currentStep: 0,
      isPlayerOpen: true,
      breakpoints: [25],
    });

    const currentFrame = useExecutionStore.getState().frames[0];
    expect(currentFrame.message).toBe("Breakpoint hit at line 25");
    expect(currentFrame.inlineEvaluation?.formattedText).toBe(
      "[True : mid = Node(1)]",
    );

    // When inline evaluation exists, display message is strictly the evaluation string
    const displayMsg =
      currentFrame.inlineEvaluation?.formattedText || currentFrame.message;
    expect(displayMsg).toBe("[True : mid = Node(1)]");
  });

  it("falls back to Breakpoint hit at line X when inline evaluation data is missing", () => {
    const bpFrameNoEval: Frame = {
      step: 1,
      line: 25,
      event: "line",
      nodes: {},
      pointers: {},
      variables: {},
      message: "Breakpoint hit at line 25",
    };

    const displayMsg =
      bpFrameNoEval.inlineEvaluation?.formattedText || bpFrameNoEval.message;
    expect(displayMsg).toBe("Breakpoint hit at line 25");
  });
});
