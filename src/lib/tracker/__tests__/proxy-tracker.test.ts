import { describe, it, expect } from 'bun:test';
import { ListNode, Frame } from '@/types';
import {
  createNodeProxy,
  wrapLinkedList,
  isProxyNode,
  PROXY_TAG,
  NODE_ID_KEY,
} from '../proxy-node';
import { ExecutionTracker, MAX_FRAMES } from '../execution-tracker';

describe('ListNode Proxy & Execution Tracker', () => {
  it('creates Proxied ListNode instances that report PROXY_TAG and NODE_ID_KEY', () => {
    const tracker = new ExecutionTracker();
    const rawNode = new ListNode(42);
    const proxy = createNodeProxy(rawNode, tracker, 'node_0');

    expect(isProxyNode(proxy)).toBe(true);
    expect((proxy as any)[PROXY_TAG]).toBe(true);
    expect((proxy as any)[NODE_ID_KEY]).toBe('node_0');
    expect(proxy.val).toBe(42);
  });

  it('wraps an entire linked list with deterministic proxy nodes', () => {
    const tracker = new ExecutionTracker();
    const n1 = new ListNode(1);
    const n2 = new ListNode(2);
    const n3 = new ListNode(3);
    n1.next = n2;
    n2.next = n3;

    const wrappedHead = wrapLinkedList(n1, tracker);
    expect(wrappedHead).not.toBeNull();
    expect(isProxyNode(wrappedHead)).toBe(true);
    expect((wrappedHead as any)[NODE_ID_KEY]).toBe('node_0');
    expect(isProxyNode(wrappedHead!.next)).toBe(true);
    expect((wrappedHead!.next as any)[NODE_ID_KEY]).toBe('node_1');
    expect((wrappedHead!.next!.next as any)[NODE_ID_KEY]).toBe('node_2');
    expect(wrappedHead!.next!.next!.next).toBeNull();
  });

  it('intercepts .next = ... assignments and records mutation frames', () => {
    const tracker = new ExecutionTracker();
    const n1 = new ListNode(1);
    const n2 = new ListNode(2);
    n1.next = n2;

    const head = wrapLinkedList(n1, tracker)!;
    tracker.init({
      node_0: { id: 'node_0', value: 1, nextId: 'node_1' },
      node_1: { id: 'node_1', value: 2, nextId: null },
    }, { head: 'node_0' });

    // Mutate next
    head.next = null;

    const frames = tracker.getFrames();
    const mutationFrame = frames.find((f: Frame) => f.event === 'mutation');
    expect(mutationFrame).toBeDefined();
    expect(mutationFrame?.nodes['node_0'].nextId).toBeNull();
  });

  it('tracks pointer variables (head, slow, fast, curr, prev, etc.) and non-node variables', () => {
    const tracker = new ExecutionTracker();
    const n1 = new ListNode(10);
    const head = createNodeProxy(n1, tracker, 'node_0');

    tracker.init({
      node_0: { id: 'node_0', value: 10, nextId: null },
    }, { head: 'node_0' });

    // Track pointer variable
    tracker.setVar('slow', head, 5);
    // Track non-node scalar variable
    tracker.setVar('count', 42, 6);

    const frames = tracker.getFrames();
    const lastFrame = frames[frames.length - 1];
    expect(lastFrame.pointers['slow']).toBe('node_0');
    expect(lastFrame.variables['count']).toBe(42);
  });

  it('stores full immutable snapshots with zero delta drift', () => {
    const tracker = new ExecutionTracker();
    const n1 = new ListNode(1);
    const n2 = new ListNode(2);
    n1.next = n2;
    const head = wrapLinkedList(n1, tracker)!;

    tracker.init({
      node_0: { id: 'node_0', value: 1, nextId: 'node_1' },
      node_1: { id: 'node_1', value: 2, nextId: null },
    }, { head: 'node_0' });

    const initialFrameCount = tracker.getFrames().length;
    expect(tracker.getFrames()[0].nodes['node_0'].nextId).toBe('node_1');

    // Mutate in a subsequent step
    head.next = null;

    // First frame must NOT have been modified retroactively
    expect(tracker.getFrames()[0].nodes['node_0'].nextId).toBe('node_1');
    // New mutation frame reflects the change
    const latestFrame = tracker.getFrames()[tracker.getFrames().length - 1];
    expect(latestFrame.nodes['node_0'].nextId).toBeNull();
  });

  it('enforces MAX_FRAMES = 1000 step limit cutoff', () => {
    const tracker = new ExecutionTracker();
    tracker.init({}, {});

    let threw = false;
    try {
      for (let i = 0; i < MAX_FRAMES + 10; i++) {
        tracker.line(10);
      }
    } catch (e: any) {
      threw = true;
      expect(e.message).toContain('StepLimitExceeded');
    }

    expect(threw).toBe(true);
    expect(tracker.getFrames().length).toBeLessThanOrEqual(MAX_FRAMES);
    const lastFrame = tracker.getFrames()[tracker.getFrames().length - 1];
    expect(lastFrame.event).toBe('error');
    expect(lastFrame.error?.message).toContain('Step limit of 1000 exceeded');
  });
});
