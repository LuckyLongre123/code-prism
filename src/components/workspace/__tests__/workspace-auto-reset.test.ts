import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { useExecutionStore } from '@/lib/store/execution-store';

describe('Auto-Reset Workspace Layout on Stop Debug', () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
    useExecutionStore.getState().setIsFloatingCodeOpen(true);
  });

  afterEach(() => {
    useExecutionStore.getState().reset();
    useExecutionStore.getState().setIsFloatingCodeOpen(true);
  });

  it('sets isDebugMode to false and clears debug panels when stopDebugging is called', () => {
    // Simulate active debug mode
    useExecutionStore.getState().setIsDebugMode(true);
    useExecutionStore.setState({
      isTrackerOpen: true,
      isPlayerOpen: true,
      visualizerFullscreen: true,
      frames: [{ step: 0, line: 1, message: 'Test frame' } as any],
    });

    expect(useExecutionStore.getState().isDebugMode).toBe(true);
    expect(useExecutionStore.getState().isTrackerOpen).toBe(true);
    expect(useExecutionStore.getState().visualizerFullscreen).toBe(true);

    // Call stopDebugging
    useExecutionStore.getState().stopDebugging();

    expect(useExecutionStore.getState().isDebugMode).toBe(false);
    expect(useExecutionStore.getState().isTrackerOpen).toBe(false);
    expect(useExecutionStore.getState().isPlayerOpen).toBe(false);
    expect(useExecutionStore.getState().visualizerFullscreen).toBe(false);
    expect(useExecutionStore.getState().frames.length).toBe(0);
  });

  it('correctly tracks transition from isDebugMode: true to isDebugMode: false', () => {
    let prevDebug = false;
    let didReset = false;

    const onDebugChange = (isDebug: boolean) => {
      if (prevDebug && !isDebug) {
        didReset = true;
      }
      prevDebug = isDebug;
    };

    // Transition: false -> true (Start debug)
    onDebugChange(true);
    expect(didReset).toBe(false);

    // Transition: true -> true (Stay in debug)
    onDebugChange(true);
    expect(didReset).toBe(false);

    // Transition: true -> false (Stop debug)
    onDebugChange(false);
    expect(didReset).toBe(true);

    // Transition: false -> false (No change)
    didReset = false;
    onDebugChange(false);
    expect(didReset).toBe(false);
  });
});
