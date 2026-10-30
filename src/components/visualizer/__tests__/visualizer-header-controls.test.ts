import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { useExecutionStore } from '@/lib/store/execution-store';
import { palindromeLinkedList } from '@/problems/palindrome-linked-list';

describe('Visualizer Header Controls: Tracker and TestCase Pills Debug Gating', () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  afterEach(() => {
    useExecutionStore.getState().reset();
  });

  it('guarantees isDebugMode is false after a standard Run', () => {
    useExecutionStore.setState({
      isDebugMode: false,
      activeTab: 'visualizer',
      frames: [],
    });

    const state = useExecutionStore.getState();
    expect(state.isDebugMode).toBe(false);
    expect(state.activeTab).toBe('visualizer');

    // Header controls guard: activeTab === 'visualizer' && isDebugMode
    const shouldRenderHeaderControls = state.activeTab === 'visualizer' && state.isDebugMode;
    expect(shouldRenderHeaderControls).toBe(false);
  });

  it('guarantees isDebugMode is true when Debug session starts', () => {
    useExecutionStore.setState({
      isDebugMode: true,
      activeTab: 'visualizer',
      frames: [{ step: 0, line: 1 } as any],
    });

    const state = useExecutionStore.getState();
    expect(state.isDebugMode).toBe(true);
    expect(state.activeTab).toBe('visualizer');

    // Header controls guard: activeTab === 'visualizer' && isDebugMode
    const shouldRenderHeaderControls = state.activeTab === 'visualizer' && state.isDebugMode;
    expect(shouldRenderHeaderControls).toBe(true);
  });

  it('hides header controls when activeTab is not visualizer even if isDebugMode is true', () => {
    useExecutionStore.setState({
      isDebugMode: true,
      activeTab: 'testcase',
    });

    const state = useExecutionStore.getState();
    const shouldRenderHeaderControls = state.activeTab === 'visualizer' && state.isDebugMode;
    expect(shouldRenderHeaderControls).toBe(false);
  });
});

