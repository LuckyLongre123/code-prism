import { Frame, NodeData } from '@/types';
import {
  isProxyNode,
  isListNodeLike,
  createNodeProxy,
  NODE_ID_KEY,
} from './proxy-node';

export const MAX_FRAMES = 1000;

export interface NodeTracker {
  recordMutation(targetId: string, nextId: string | null, lineNum?: number): void;
}

export class ExecutionTracker implements NodeTracker {
  private frames: Frame[] = [];
  private currentNodes: Record<string, NodeData> = {};
  private currentPointers: Record<string, string | null> = {};
  private currentVariables: Record<string, unknown> = {};
  private stepCount: number = 0;
  private currentLine: number = 1;
  private isStopped: boolean = false;
  private newNodeIdCounter: number = 0;

  private isImplicitMode: boolean = false;
  private implicitValueToNodeId: Map<number, string> = new Map();
  private implicitNodeOrder: string[] = [];
  private implicitGetNext?: (val: any) => any;

  constructor() {}

  public getCurrentLine(): number {
    return this.currentLine;
  }

  public getFrames(): Frame[] {
    return this.frames;
  }

  /**
   * Performs an immutable snapshot of all active nodes for O(1) time-travel scrubber access.
   */
  public snapshotNodes(): Record<string, NodeData> {
    const copy: Record<string, NodeData> = {};
    for (const [id, data] of Object.entries(this.currentNodes)) {
      copy[id] = { ...data };
    }
    return copy;
  }

  private snapshotPointers(): Record<string, string | null> {
    return { ...this.currentPointers };
  }

  private snapshotVariables(): Record<string, unknown> {
    const copy: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(this.currentVariables)) {
      if (typeof v === 'function' || typeof v === 'symbol') {
        continue;
      }
      if (isProxyNode(v) || isListNodeLike(v)) {
        continue;
      }
      try {
        copy[k] = typeof v === 'object' && v !== null ? JSON.parse(JSON.stringify(v)) : v;
      } catch {
        // Skip circular or non-serializable objects to prevent postMessage DataCloneError
      }
    }
    return copy;
  }

  /**
   * Checks whether the execution step limit has been exceeded.
   * If exceeded, marks tracker stopped, records an error frame, and throws.
   */
  public checkStepLimit(): void {
    if (this.isStopped) {
      throw new Error(`StepLimitExceeded: Step limit of ${MAX_FRAMES} exceeded`);
    }

    if (this.frames.length >= MAX_FRAMES - 1) {
      this.isStopped = true;
      this.recordError(
        new Error(`Step limit of ${MAX_FRAMES} exceeded (possible infinite loop)`),
        this.currentLine
      );
      throw new Error(`StepLimitExceeded: Step limit of ${MAX_FRAMES} exceeded`);
    }
  }

  /**
   * Initializes the tracker with the initial node graph and initial pointers (e.g. head).
   */
  public init(
    initialNodes: Record<string, NodeData> = {},
    initialPointers: Record<string, string | null> = {}
  ): void {
    this.isImplicitMode = false;
    this.implicitGetNext = undefined;
    this.implicitValueToNodeId = new Map();
    this.implicitNodeOrder = [];

    this.currentNodes = {};
    for (const [id, node] of Object.entries(initialNodes)) {
      this.currentNodes[id] = { ...node };
    }

    this.currentPointers = { ...initialPointers };
    this.currentVariables = {};
    this.frames = [];
    this.stepCount = 0;
    this.isStopped = false;
    this.newNodeIdCounter = 0;

    // Record initial frame
    this.frames.push({
      step: 0,
      line: this.currentLine,
      event: 'init',
      nodes: this.snapshotNodes(),
      pointers: this.snapshotPointers(),
      variables: this.snapshotVariables(),
      message: 'Initialized problem input',
    });
  }

  /**
   * Initializes tracker in implicit linked list mode (e.g. Happy Number).
   * Dynamically tracks numerical sequence values as graph nodes.
   */
  public initImplicit(
    initialValue: number,
    getNext?: (val: any) => any
  ): void {
    this.isImplicitMode = true;
    this.implicitGetNext = getNext;
    this.implicitValueToNodeId = new Map();
    this.implicitNodeOrder = [];

    this.currentNodes = {};
    this.currentPointers = {};
    this.currentVariables = {};
    this.frames = [];
    this.stepCount = 0;
    this.isStopped = false;
    this.newNodeIdCounter = 0;

    const initialId = 'node_0';
    this.currentNodes[initialId] = {
      id: initialId,
      value: initialValue,
      nextId: null,
    };
    this.implicitValueToNodeId.set(initialValue, initialId);
    this.implicitNodeOrder.push(initialId);

    this.currentPointers = {
      head: initialId,
      n: initialId,
    };

    this.frames.push({
      step: 0,
      line: this.currentLine,
      event: 'init',
      nodes: this.snapshotNodes(),
      pointers: this.snapshotPointers(),
      variables: this.snapshotVariables(),
      message: `Initialized implicit list with ${initialValue}`,
    });
  }

  /**
   * Discovers and registers nodes dynamically in implicit mode.
   * If getNext is available, seamlessly fills in intermediate sequence nodes.
   */
  public registerOrGetImplicitNode(value: number): string {
    // If there is an existing chain and implicitGetNext, bridge intermediate transitions
    if (this.implicitGetNext && this.implicitNodeOrder.length > 0) {
      let currentTailId = this.implicitNodeOrder[this.implicitNodeOrder.length - 1];
      let currentTailVal = this.currentNodes[currentTailId]?.value;
      let safetyHopCount = 0;

      while (
        currentTailVal !== undefined &&
        currentTailVal !== value &&
        safetyHopCount < 25
      ) {
        const nextVal = this.implicitGetNext(currentTailVal);
        safetyHopCount++;

        if (this.implicitValueToNodeId.has(nextVal)) {
          // Reconnected to an existing node (cycle or target)
          const existingTargetId = this.implicitValueToNodeId.get(nextVal)!;
          if (this.currentNodes[currentTailId] && !this.currentNodes[currentTailId].nextId) {
            this.currentNodes[currentTailId] = {
              ...this.currentNodes[currentTailId],
              nextId: existingTargetId,
            };
          }
          currentTailId = existingTargetId;
          currentTailVal = nextVal;
          if (nextVal === value) break;
          // Reconnected to a cycle without matching value, break to prevent infinite loop
          break;
        }

        const newId = `node_${this.implicitNodeOrder.length}`;
        this.currentNodes[newId] = {
          id: newId,
          value: nextVal,
          nextId: null,
        };
        if (this.currentNodes[currentTailId] && !this.currentNodes[currentTailId].nextId) {
          this.currentNodes[currentTailId] = {
            ...this.currentNodes[currentTailId],
            nextId: newId,
          };
        }
        this.implicitValueToNodeId.set(nextVal, newId);
        this.implicitNodeOrder.push(newId);

        currentTailId = newId;
        currentTailVal = nextVal;
        if (nextVal === value) break;
      }
    }

    if (this.implicitValueToNodeId.has(value)) {
      return this.implicitValueToNodeId.get(value)!;
    }

    // Direct creation fallback
    const newId = `node_${this.implicitNodeOrder.length}`;
    this.currentNodes[newId] = {
      id: newId,
      value,
      nextId: null,
    };
    if (this.implicitNodeOrder.length > 0) {
      const lastId = this.implicitNodeOrder[this.implicitNodeOrder.length - 1];
      if (this.currentNodes[lastId] && !this.currentNodes[lastId].nextId) {
        this.currentNodes[lastId] = {
          ...this.currentNodes[lastId],
          nextId: newId,
        };
      }
    }
    this.implicitValueToNodeId.set(value, newId);
    this.implicitNodeOrder.push(newId);
    return newId;
  }

  /**
   * Registers a newly constructed node (e.g. from new ListNode()).
   */
  public registerNewNode(value: number, nextId: string | null = null): string {
    const id = `runtime_node_${this.newNodeIdCounter++}`;
    this.currentNodes[id] = {
      id,
      value,
      nextId,
    };
    return id;
  }

  /**
   * Records a line execution step.
   * Returns true to allow inline evaluation inside condition expressions: (__trace.line(n) && cond).
   */
  public line(lineNum: number): boolean {
    this.currentLine = lineNum;
    this.checkStepLimit();
    this.stepCount++;

    this.frames.push({
      step: this.stepCount,
      line: lineNum,
      event: 'line',
      nodes: this.snapshotNodes(),
      pointers: this.snapshotPointers(),
      variables: this.snapshotVariables(),
    });

    return true;
  }

  /**
   * Intercepts variable assignment or declaration.
   * Updates pointer references or local scalar variables, then returns the value unchanged.
   */
  public setVar(name: string, value: unknown, lineNum: number): unknown {
    this.currentLine = lineNum;
    this.checkStepLimit();

    let isPointer = false;
    let targetNodeId: string | null = null;

    if (this.isImplicitMode && typeof value === 'number') {
      const isPointerVar = /^(head|slow|fast|curr|prev|tail|n|ptr|hare|tortoise|runner|node|p[0-9]*|val|cur)$/i.test(name);
      if (isPointerVar) {
        targetNodeId = this.registerOrGetImplicitNode(value);
        this.currentPointers[name] = targetNodeId;
        this.currentVariables[name] = value;
        isPointer = true;
      } else {
        this.currentVariables[name] = value;
      }
    } else if (isProxyNode(value)) {
      isPointer = true;
      targetNodeId = (value as any)[NODE_ID_KEY] ?? null;
      this.currentPointers[name] = targetNodeId;
    } else if (isListNodeLike(value)) {
      isPointer = true;
      let nodeId = (value as any).__id;
      if (!nodeId) {
        nodeId = this.registerNewNode((value as any).val ?? 0);
      }
      targetNodeId = nodeId;
      this.currentPointers[name] = targetNodeId;
      value = createNodeProxy(value as any, this, targetNodeId ?? undefined);
    } else if (
      value === null &&
      (name in this.currentPointers ||
        ['head', 'slow', 'fast', 'curr', 'prev', 'tail', 'dummy'].includes(name))
    ) {
      isPointer = true;
      this.currentPointers[name] = null;
    } else {
      this.currentVariables[name] = value;
    }

    this.stepCount++;

    this.frames.push({
      step: this.stepCount,
      line: lineNum,
      event: isPointer ? 'pointer' : 'line',
      nodes: this.snapshotNodes(),
      pointers: this.snapshotPointers(),
      variables: this.snapshotVariables(),
      message: isPointer
        ? `Pointer ${name} points to ${targetNodeId ?? 'null'}`
        : `Variable ${name} set to ${String(value)}`,
    });

    return value;
  }

  /**
   * Records a .next mutation intercepted by the ListNode Proxy.
   */
  public recordMutation(
    targetId: string,
    nextId: string | null,
    lineNum?: number
  ): void {
    if (lineNum !== undefined) {
      this.currentLine = lineNum;
    }

    this.checkStepLimit();

    if (this.currentNodes[targetId]) {
      this.currentNodes[targetId] = {
        ...this.currentNodes[targetId],
        nextId,
      };
    } else {
      this.currentNodes[targetId] = {
        id: targetId,
        value: 0,
        nextId,
      };
    }

    this.stepCount++;

    this.frames.push({
      step: this.stepCount,
      line: this.currentLine,
      event: 'mutation',
      nodes: this.snapshotNodes(),
      pointers: this.snapshotPointers(),
      variables: this.snapshotVariables(),
      message: `Node ${targetId}.next changed to ${nextId ?? 'null'}`,
    });
  }

  /**
   * Records a return value step.
   */
  public returnVal(value: unknown, lineNum: number): unknown {
    this.currentLine = lineNum;
    this.checkStepLimit();
    this.stepCount++;

    this.frames.push({
      step: this.stepCount,
      line: lineNum,
      event: 'return',
      nodes: this.snapshotNodes(),
      pointers: this.snapshotPointers(),
      variables: this.snapshotVariables(),
      message: `Returned ${String(value)}`,
    });

    return value;
  }

  /**
   * Records an error event frame.
   */
  public recordError(error: Error | string, lineNum?: number): void {
    const message = typeof error === 'string' ? error : error.message;
    const stack = typeof error === 'string' ? undefined : error.stack;
    const line = lineNum ?? this.currentLine;

    this.stepCount++;

    this.frames.push({
      step: this.stepCount,
      line,
      event: 'error',
      nodes: this.snapshotNodes(),
      pointers: this.snapshotPointers(),
      variables: this.snapshotVariables(),
      message: `Error: ${message}`,
      error: {
        message,
        line,
        stack,
      },
    });
  }
}
