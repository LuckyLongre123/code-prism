import { ListNode } from "@/types";
import type { ExecutionTracker } from "./execution-tracker";

export const PROXY_TAG = Symbol("isProxyNode");
export const NODE_ID_KEY = Symbol("nodeId");
export const ARRAY_PROXY_TAG = Symbol("isArrayProxy");

/**
 * Checks if a value is a proxied ListNode or TreeNode.
 */
export function isProxyNode(val: unknown): boolean {
  return (
    typeof val === "object" && val !== null && (val as any)[PROXY_TAG] === true
  );
}

/**
 * Checks if a value is a proxied array.
 */
export function isArrayProxy(val: unknown): boolean {
  return (
    typeof val === "object" &&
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
  if (typeof val !== "object" || val === null) {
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
  const hasVal = "val" in val;
  const hasNext = "next" in val;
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
      vType !== "number" &&
      vType !== "string" &&
      vType !== "boolean"
    ) {
      return false;
    }
  }

  // Validate next when present: must be null, undefined, or an object
  if (hasNext) {
    const n = (val as any).next;
    if (n !== null && n !== undefined && typeof n !== "object") {
      return false;
    }
  }

  return true;
}

/**
 * Checks if a value is a raw or proxied TreeNode.
 */
export function isTreeNodeLike(val: unknown): boolean {
  if (typeof val !== "object" || val === null) return false;
  if ((val as any)[PROXY_TAG] === true) return true;
  return "val" in val && ("left" in val || "right" in val);
}

/**
 * Extracts the internal node ID from a proxied or raw ListNode / TreeNode.
 */
export function getNodeId(node: unknown): string | null {
  if (!node || typeof node !== "object") return null;
  return (node as any)[NODE_ID_KEY] ?? (node as any).__id ?? null;
}

const WATCHED_POINTER_PROPS = new Set([
  "next",
  "prev",
  "random",
  "left",
  "right",
]);

/**
 * Creates a Proxy around a ListNode or TreeNode instance that intercepts property access and mutation.
 * - get intercepts PROXY_TAG and NODE_ID_KEY
 * - set intercepts pointer assignments (next, prev, random, left, right) and notifies tracker.recordMutation
 */
export function createNodeProxy<T extends object>(
  node: T,
  tracker: ExecutionTracker,
  id?: string,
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
      if (prop === NODE_ID_KEY || prop === "__id") {
        return (target as any).__id ?? nodeId;
      }
      return Reflect.get(target, prop, receiver);
    },

    set(target, prop, value, receiver) {
      const propStr = String(prop);
      if (propStr === "val" && typeof value === "number") {
        const targetId = (target as any).__id ?? nodeId;
        if (targetId && tracker) {
          tracker.recordValueMutation(
            targetId,
            value,
            tracker.getCurrentLine(),
          );
        }
        return Reflect.set(target, prop, value, receiver);
      }
      if (WATCHED_POINTER_PROPS.has(propStr)) {
        const targetId = (target as any).__id ?? nodeId;

        // Retrieve previous target ID
        const oldVal = (target as any)[propStr];
        let oldTargetId: string | null = null;
        if (oldVal && typeof oldVal === "object") {
          oldTargetId =
            (oldVal as any)[NODE_ID_KEY] ?? (oldVal as any).__id ?? null;
        }

        let nextId: string | null = null;
        let valueToSet = value;
        let invalidMessage: string | null = null;

        if (value !== null && value !== undefined) {
          if (isProxyNode(value)) {
            nextId = (value as any)[NODE_ID_KEY] ?? (value as any).__id ?? null;
          } else if (isListNodeLike(value) || isTreeNodeLike(value)) {
            const existingId = (value as any).__id;
            if (existingId) {
              nextId = existingId;
            } else {
              nextId = tracker.registerNewNode((value as any).val ?? 0);
            }
            valueToSet = createNodeProxy(
              value as any,
              tracker,
              nextId ?? undefined,
            );
          } else {
            // User bug: assigned a primitive like curr.next = 5
            invalidMessage = `Invalid .${propStr} = ${String(value)} (Expected Node)`;
          }
        }

        // Record mutation before updating target in memory
        tracker.recordMutation(
          targetId,
          nextId,
          tracker.getCurrentLine(),
          propStr,
          oldTargetId,
          invalidMessage,
        );
        return Reflect.set(target, prop, valueToSet, receiver);
      }
      return Reflect.set(target, prop, value, receiver);
    },
  };

  return new Proxy(node, handler);
}

/**
 * Creates an instrumented constructor for ListNode so `new ListNode(val, next)` inside
 * user code automatically registers the node in the tracker heap and wraps it in a Proxy.
 */
export function createInstrumentedListNodeClass(tracker: ExecutionTracker) {
  function InstrumentedListNode(this: any, val?: number, next?: any) {
    this.val = val === undefined ? 0 : val;
    this.next = next === undefined ? null : next;
    const id = tracker.registerNewNode(this.val, null);
    (this as any).__id = id;
    return createNodeProxy(this, tracker, id);
  }
  return InstrumentedListNode as unknown as {
    new (val?: number, next?: any): ListNode;
  };
}

/**
 * Creates an instrumented constructor for TreeNode so `new TreeNode(val, left, right)`
 * inside user code automatically registers in the tracker heap.
 */
export function createInstrumentedTreeNodeClass(tracker: ExecutionTracker) {
  function InstrumentedTreeNode(
    this: any,
    val?: number,
    left?: any,
    right?: any,
  ) {
    this.val = val === undefined ? 0 : val;
    this.left = left === undefined ? null : left;
    this.right = right === undefined ? null : right;
    const id = tracker.registerNewNode(this.val, null);
    (this as any).__id = id;
    return createNodeProxy(this, tracker, id);
  }
  return InstrumentedTreeNode as unknown as {
    new (val?: number, left?: any, right?: any): any;
  };
}

/**
 * Creates an instrumented constructor for generic Node (LeetCode N-ary tree, linked list with random pointer, etc.)
 */
export function createInstrumentedGenericNodeClass(tracker: ExecutionTracker) {
  function InstrumentedNode(
    this: any,
    val?: any,
    next?: any,
    random?: any,
    left?: any,
    right?: any,
    neighbors?: any[],
  ) {
    this.val = val === undefined ? 0 : val;
    this.next = next === undefined ? null : next;
    this.random = random === undefined ? null : random;
    this.left = left === undefined ? null : left;
    this.right = right === undefined ? null : right;
    this.neighbors = neighbors === undefined ? [] : neighbors;
    const id = tracker.registerNewNode(
      typeof this.val === "number" ? this.val : 0,
      null,
    );
    (this as any).__id = id;
    return createNodeProxy(this, tracker, id);
  }
  return InstrumentedNode as unknown as { new (...args: any[]): any };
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
  tracker: ExecutionTracker,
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
 * Wraps a numeric or generic array in a runtime Proxy to intercept element reads (nums[i])
 * and element writes (nums[i] = x), recording access indices and mutation guards.
 */
export function wrapArrayProxy(
  arr: number[] | any[],
  tracker: ExecutionTracker,
  arrayName: string = "nums",
): any[] {
  if (!Array.isArray(arr)) return arr;

  tracker.registerHeapArray(arrayName, arr);

  return new Proxy(arr, {
    get(target, prop, receiver) {
      if (prop === ARRAY_PROXY_TAG) return true;
      if (typeof prop === "string" && /^[0-9]+$/.test(prop)) {
        const index = Number(prop);
        tracker.recordArrayAccess(arrayName, index, "read");
        if (index >= 0 && index < target.length) {
          tracker.recordImplicitAccess(index, target[index]);
        }
        return target[index];
      }
      return Reflect.get(target, prop, receiver);
    },
    set(target, prop, value, receiver) {
      if (typeof prop === "string" && /^[0-9]+$/.test(prop)) {
        const index = Number(prop);
        tracker.recordArrayAccess(arrayName, index, "write");
        if (tracker.isReadOnlyArray(arrayName)) {
          tracker.recordIllegalArrayMutation();
        }
      }
      return Reflect.set(target, prop, value, receiver);
    },
  });
}
