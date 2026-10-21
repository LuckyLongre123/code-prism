import { ListNode } from '@/types';
import type { ExecutionTracker } from './execution-tracker';

export const PROXY_TAG = Symbol('isProxyNode');
export const NODE_ID_KEY = Symbol('nodeId');
export const ARRAY_PROXY_TAG = Symbol('isArrayProxy');

/**
 * Checks if a value is a proxied ListNode.
 */
export function isProxyNode(val: unknown): boolean {
  return (
    typeof val === 'object' &&
    val !== null &&
    (val as any)[PROXY_TAG] === true
  );
}

/**
 * Checks if a value is a proxied array.
 */
export function isArrayProxy(val: unknown): boolean {
  return (
    typeof val === 'object' &&
    val !== null &&
    (val as any)[ARRAY_PROXY_TAG] === true
  );
}

/**
 * Checks if a value is a raw or proxied ListNode.
 * Validates that next (if present) is null, undefined, or another object,
 * and that val (if present) is a primitive (number, string, boolean).
 */
export function isListNodeLike(val: unknown): val is ListNode {
  if (typeof val !== 'object' || val === null) {
    return false;
  }

  // Proxied nodes are always valid
  if ((val as any)[PROXY_TAG] === true) {
    return true;
  }

  // Instances of ListNode class are always valid
  if (val instanceof ListNode) {
    return true;
  }

  // Must have 'val' or 'next' property
  const hasVal = 'val' in val;
  const hasNext = 'next' in val;
  if (!hasVal && !hasNext) {
    return false;
  }

  // Validate val when present: must be primitive (or undefined/null)
  if (hasVal) {
    const v = (val as any).val;
    const vType = typeof v;
    if (
      v !== null &&
      v !== undefined &&
      vType !== 'number' &&
      vType !== 'string' &&
      vType !== 'boolean'
    ) {
      return false;
    }
  }

  // Validate next when present: must be null, undefined, or an object
  if (hasNext) {
    const n = (val as any).next;
    if (n !== null && n !== undefined && typeof n !== 'object') {
      return false;
    }
  }

  return true;
}

/**
 * Extracts the internal node ID from a proxied or raw ListNode.
 */
export function getNodeId(node: unknown): string | null {
  if (!node || typeof node !== 'object') return null;
  return (node as any)[NODE_ID_KEY] ?? (node as any).__id ?? null;
}

/**
 * Creates a Proxy around a ListNode instance that intercepts property access and mutation.
 * - get intercepts PROXY_TAG and NODE_ID_KEY
 * - set intercepts 'next' assignments and notifies tracker.recordMutation
 */
export function createNodeProxy<T extends ListNode>(
  node: T,
  tracker: ExecutionTracker,
  id?: string
): T {
  const nodeId = id ?? (node as any).__id ?? (node as any)[NODE_ID_KEY];
  if (nodeId) {
    (node as any).__id = nodeId;
  }

  const handler: ProxyHandler<T> = {
    get(target, prop, receiver) {
      if (prop === PROXY_TAG) {
        return true;
      }
      if (prop === NODE_ID_KEY || prop === '__id') {
        return (target as any).__id ?? nodeId;
      }
      return Reflect.get(target, prop, receiver);
    },

    set(target, prop, value, receiver) {
      if (prop === 'next') {
        const targetId = (target as any).__id ?? nodeId;
        let nextId: string | null = null;
        let valueToSet = value;

        if (value !== null && value !== undefined) {
          if (isProxyNode(value)) {
            nextId = (value as any)[NODE_ID_KEY];
          } else if (isListNodeLike(value)) {
            const existingId = (value as any).__id;
            if (existingId) {
              nextId = existingId;
            } else {
              nextId = tracker.registerNewNode((value as any).val ?? 0);
            }
            valueToSet = createNodeProxy(value as any, tracker, nextId ?? undefined);
          }
        }

        // Record mutation before updating target
        tracker.recordMutation(targetId, nextId, tracker.getCurrentLine());
        return Reflect.set(target, prop, valueToSet, receiver);
      }
      return Reflect.set(target, prop, value, receiver);
    },
  };

  return new Proxy(node, handler);
}

/**
 * Traverses a linked list and wraps each node with a Proxy.
 * Safely handles cycles without infinite recursion.
 *
 * @param head Head node of the raw linked list
 * @param tracker ExecutionTracker instance
 * @returns Head node wrapped in a Proxy
 */
export function wrapLinkedList(
  head: ListNode | null,
  tracker: ExecutionTracker
): ListNode | null {
  if (!head) return null;

  const entries: { raw: ListNode; proxy: ListNode }[] = [];
  const seen = new Set<ListNode>();
  let idx = 0;

  // First pass: create all proxied nodes without modifying pointers
  let curr: ListNode | null = head;
  while (curr && !seen.has(curr)) {
    seen.add(curr);
    const nodeId = (curr as any).__id ?? `node_${idx}`;
    (curr as any).__id = nodeId;

    const proxy = createNodeProxy(curr, tracker, nodeId);
    entries.push({ raw: curr, proxy });

    curr = curr.next;
    idx++;
  }

  // Second pass: rewire raw next references to proxied targets
  for (const entry of entries) {
    const rawNext = entry.raw.next;
    if (!rawNext) {
      entry.raw.next = null;
    } else {
      const targetEntry = entries.find((e) => e.raw === rawNext);
      entry.raw.next = targetEntry ? targetEntry.proxy : null;
    }
  }

  return entries[0]?.proxy ?? null;
}

/**
 * Wraps a numeric array in a runtime Proxy to intercept element reads (e.g. nums[slow])
 * and record implicit node hops, while detecting in-place array mutations.
 */
export function wrapArrayProxy(
  arr: number[],
  tracker: ExecutionTracker
): number[] {
  if (!Array.isArray(arr)) return arr;

  return new Proxy(arr, {
    get(target, prop, receiver) {
      if (prop === ARRAY_PROXY_TAG) return true;
      if (typeof prop === 'string' && /^[0-9]+$/.test(prop)) {
        const index = Number(prop);
        if (index >= 0 && index < target.length) {
          tracker.recordImplicitAccess(index, target[index]);
          return target[index];
        }
      }
      return Reflect.get(target, prop, receiver);
    },
    set(target, prop, value, receiver) {
      if (typeof prop === 'string' && /^[0-9]+$/.test(prop)) {
        tracker.recordIllegalArrayMutation();
      }
      return Reflect.set(target, prop, value, receiver);
    },
  });
}

