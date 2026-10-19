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

    if (isProxyNode(value)) {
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
