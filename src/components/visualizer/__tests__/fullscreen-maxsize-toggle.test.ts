import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { useExecutionStore } from '@/lib/store/execution-store';

describe('Global Debugger: Full Size vs Max Size Layout State', () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  afterEach(() => {
    useExecutionStore.getState().reset();
  });

  it('initializes with isFullScreen as false', () => {
    const state = useExecutionStore.getState();
    expect(state.isFullScreen).toBe(false);
    expect(state.visualizerFullscreen).toBe(false);
  });

  it('updates isFullScreen and synchronizes with visualizerFullscreen', () => {
    useExecutionStore.getState().setIsFullScreen(true);
    expect(useExecutionStore.getState().isFullScreen).toBe(true);
    expect(useExecutionStore.getState().visualizerFullscreen).toBe(true);

    useExecutionStore.getState().setIsFullScreen(false);
    expect(useExecutionStore.getState().isFullScreen).toBe(false);
    expect(useExecutionStore.getState().visualizerFullscreen).toBe(false);
  });

  it('toggles isFullScreen correctly via toggleFullScreen()', () => {
    expect(useExecutionStore.getState().isFullScreen).toBe(false);

    useExecutionStore.getState().toggleFullScreen();
    expect(useExecutionStore.getState().isFullScreen).toBe(true);
    expect(useExecutionStore.getState().visualizerFullscreen).toBe(true);

    useExecutionStore.getState().toggleFullScreen();
    expect(useExecutionStore.getState().isFullScreen).toBe(false);
    expect(useExecutionStore.getState().visualizerFullscreen).toBe(false);
  });

  it('resets isFullScreen to false when stopDebugging() is called', () => {
    useExecutionStore.setState({
      isDebugMode: true,
      isFullScreen: true,
      visualizerFullscreen: true,
    });

    useExecutionStore.getState().stopDebugging();

    const state = useExecutionStore.getState();
    expect(state.isDebugMode).toBe(false);
    expect(state.isFullScreen).toBe(false);
    expect(state.visualizerFullscreen).toBe(false);
  });

  it('resets isFullScreen to false on complete store reset()', () => {
    useExecutionStore.setState({
      isFullScreen: true,
      visualizerFullscreen: true,
    });

    useExecutionStore.getState().reset();

    const state = useExecutionStore.getState();
    expect(state.isFullScreen).toBe(false);
    expect(state.visualizerFullscreen).toBe(false);
  });
});

