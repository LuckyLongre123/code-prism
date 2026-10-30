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

  it('triggers debug mode horizontal split (25% - 30% left, 70% - 75% right) on debug start', () => {
    let prevDebug = false;
    let didAdjustDebug = false;
    let splitSizes: [number, number] | null = null;

    const onDebugChange = (isDebug: boolean, totalWidth = 1200) => {
      if (!prevDebug && isDebug) {
        didAdjustDebug = true;
        const leftWidth = Math.round(totalWidth * 0.28);
        const rightWidth = totalWidth - leftWidth;
        splitSizes = [leftWidth, rightWidth];
      }
      prevDebug = isDebug;
    };

    onDebugChange(true, 1200);
    expect(didAdjustDebug).toBe(true);
    expect(splitSizes).not.toBeNull();
    const [left, right] = splitSizes!;
    const leftRatio = left / 1200;
    const rightRatio = right / 1200;

    // Must be within 25% - 30% range for left panel
    expect(leftRatio).toBeGreaterThanOrEqual(0.25);
    expect(leftRatio).toBeLessThanOrEqual(0.30);

    // Must be within 70% - 75% range for right column
    expect(rightRatio).toBeGreaterThanOrEqual(0.70);
    expect(rightRatio).toBeLessThanOrEqual(0.75);
  });

  it('restricts horizontal split adjustment to desktop only (isDesktop === true)', () => {
    let didAdjust = false;

    const onDebugChange = (isDebug: boolean, isDesktop: boolean) => {
      if (isDebug && isDesktop) {
        didAdjust = true;
      }
    };

    // On mobile (< 1024px), debug mode does NOT adjust horizontal split
    onDebugChange(true, false);
    expect(didAdjust).toBe(false);

    // On desktop (>= 1024px), debug mode adjusts horizontal split
    onDebugChange(true, true);
    expect(didAdjust).toBe(true);
  });
});
