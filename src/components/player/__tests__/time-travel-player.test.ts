import { describe, it, expect, beforeEach } from 'bun:test';
import { useExecutionStore } from '@/lib/store/execution-store';
import { Frame } from '@/types';

function createMockFrames(count: number): Frame[] {
  return Array.from({ length: count }, (_, i) => ({
    step: i,
    line: i + 1,
    event: i === 0 ? 'init' : i === count - 1 ? 'return' : 'line',
    nodes: {
      node_0: { id: 'node_0', value: 1, nextId: 'node_1' },
      node_1: { id: 'node_1', value: 2, nextId: null },
    },
    pointers: {
      head: 'node_0',
      curr: i === 0 ? 'node_0' : 'node_1',
    },
    variables: { step: i },
    message: `Executing line ${i + 1}`,
  }));
}

describe('TimeTravelPlayer Dock & Store Integration', () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  it('manages player transport controls smoothly across frame sequences', () => {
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

  it('cycles playback speeds accurately across [0.5, 1, 2, 4]', () => {
    const store = useExecutionStore.getState();
    expect(useExecutionStore.getState().playbackSpeed).toBe(1);

    store.setPlaybackSpeed(2);
    expect(useExecutionStore.getState().playbackSpeed).toBe(2);

    store.setPlaybackSpeed(4);
    expect(useExecutionStore.getState().playbackSpeed).toBe(4);

    store.setPlaybackSpeed(0.5);
    expect(useExecutionStore.getState().playbackSpeed).toBe(0.5);
  });

  it('toggles player dock open/close and auto-follow state', () => {
    const store = useExecutionStore.getState();
    expect(useExecutionStore.getState().isPlayerOpen).toBe(false);

    store.setIsPlayerOpen(true);
    expect(useExecutionStore.getState().isPlayerOpen).toBe(true);

    expect(useExecutionStore.getState().autoFollow).toBe(true);
    store.toggleAutoFollow();
    expect(useExecutionStore.getState().autoFollow).toBe(false);
  });
});
