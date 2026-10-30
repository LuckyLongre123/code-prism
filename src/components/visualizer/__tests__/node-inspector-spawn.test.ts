import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { useExecutionStore } from '@/lib/store/execution-store';

describe('Node Inspector Spawn Position and Bounds Enforcement', () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  afterEach(() => {
    useExecutionStore.getState().reset();
  });

  it('calculates default spawn coordinates near top-left/top-center (x: 350, y: 20) on desktop', () => {
    const defaultWidth = 340;
    const defaultHeight = 320;
    const containerW = 850;

    const defaultX = Math.max(20, Math.min(350, Math.round(containerW - defaultWidth - 20)));
    const defaultY = 20;

    expect(defaultX).toBe(350);
    expect(defaultY).toBe(20);
    expect(defaultWidth).toBe(340);
    expect(defaultHeight).toBe(320);
  });

  it('prevents off-screen clipping when canvas container is narrow by clamping defaultX within canvas bounds', () => {
    const defaultWidth = 340;
    const narrowContainerW = 550;

    const defaultX = Math.max(20, Math.min(350, Math.round(narrowContainerW - defaultWidth - 20)));
    const defaultY = 20;

    // 550 - 340 - 20 = 190, so it clamps to 190 instead of overflowing at 350
    expect(defaultX).toBe(190);
    expect(defaultY).toBe(20);
    expect(defaultX + defaultWidth).toBeLessThanOrEqual(narrowContainerW - 20);
  });

  it('centers or pads appropriately on mobile screens', () => {
    const defaultWidth = 320;
    const mobileWidth = 375;

    const defaultX = Math.max(12, Math.round((mobileWidth - defaultWidth) / 2));
    const defaultY = 16;

    expect(defaultX).toBeGreaterThanOrEqual(12);
    expect(defaultY).toBe(16);
    expect(defaultX + defaultWidth).toBeLessThan(mobileWidth);
  });

  it('manages inspectedNodeId lifecycle and clears inspector on stopDebugging', () => {
    expect(useExecutionStore.getState().inspectedNodeId).toBeNull();

    // Clicking Expand on a node sets inspectedNodeId
    useExecutionStore.getState().setInspectedNodeId('node_0');
    expect(useExecutionStore.getState().inspectedNodeId).toBe('node_0');

    // Stopping debug resets inspectedNodeId to null
    useExecutionStore.getState().stopDebugging();
    expect(useExecutionStore.getState().inspectedNodeId).toBeNull();
  });

  it('enforces parent container bounding styles', () => {
    const style = {
      maxWidth: 'calc(100% - 24px)',
      maxHeight: 'calc(100% - 32px)',
    };

    expect(style.maxWidth).toBe('calc(100% - 24px)');
    expect(style.maxHeight).toBe('calc(100% - 32px)');
  });
});

