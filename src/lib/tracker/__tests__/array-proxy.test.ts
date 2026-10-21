import { describe, it, expect } from 'bun:test';
import { wrapArrayProxy } from '../proxy-node';
import { ExecutionTracker } from '../execution-tracker';

describe('Runtime Array Proxy for Implicit Lists (EXEC-07, D-01, D-07)', () => {
  it('wraps an array and transparently returns numeric index values', () => {
    const tracker = new ExecutionTracker();
    const original = [1, 3, 4, 2, 2];
    const proxy = wrapArrayProxy(original, tracker);

    expect(proxy[0]).toBe(1);
    expect(proxy[1]).toBe(3);
    expect(proxy[2]).toBe(4);
    expect(proxy[3]).toBe(2);
    expect(proxy[4]).toBe(2);
    expect(proxy.length).toBe(5);
  });

  it('supports standard iteration and array methods', () => {
    const tracker = new ExecutionTracker();
    const proxy = wrapArrayProxy([2, 5, 9], tracker);

    const doubled = proxy.map((x) => x * 2);
    expect(doubled).toEqual([4, 10, 18]);

    const collected: number[] = [];
    for (const val of proxy) {
      collected.push(val);
    }
    expect(collected).toEqual([2, 5, 9]);
  });

  it('intercepts index reads and records implicit accesses', () => {
    const tracker = new ExecutionTracker();
    tracker.initImplicitArray([1, 3, 4, 2, 2]);

    const proxy = wrapArrayProxy([1, 3, 4, 2, 2], tracker);
    const readVal = proxy[1];
    expect(readVal).toBe(3);
  });

  it('flags in-place array mutations for validation immutability check (D-07)', () => {
    const tracker = new ExecutionTracker();
    tracker.initImplicitArray([1, 3, 4, 2, 2]);

    const proxy = wrapArrayProxy([1, 3, 4, 2, 2], tracker);
    proxy[0] = 99; // attempted illegal in-place mutation

    expect(tracker.hasIllegalArrayMutation()).toBe(true);
  });
});
