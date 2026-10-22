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
  private totalExecutionSteps: number = 0;
  private currentLine: number = 1;
  private isStopped: boolean = false;
  private newNodeIdCounter: number = 0;

  private isImplicitMode: boolean = false;
  private isImplicitArrayMode: boolean = false;
  private hasIllegalMutation: boolean = false;
  private implicitValueToNodeId: Map<number, string> = new Map();
  private implicitNodeOrder: string[] = [];
  private implicitGetNext?: (val: any) => any;

  private readonly INSIGNIFICANT_VAR_REGEX =
    /^(d|digit|rem|remainder|totalSum|sum|num|tmp|temp|_)$/i;
  private breakpoints: number[] = [];

  constructor(breakpoints: number[] = []) {
    this.breakpoints = Array.isArray(breakpoints) ? breakpoints : [];
  }

  public setBreakpoints(breakpoints: number[]): void {
    this.breakpoints = Array.isArray(breakpoints) ? breakpoints : [];
  }

  public getCurrentLine(): number {
    return this.currentLine;
  }

  public getFrames(): Frame[] {
    return this.frames;
  }

  /**
   * Compares the visual graph state (nodes structure, values, next pointers and tracked pointers)
   * between the previous snapshot and current tracker state.
   */
  private isVisualGraphEqual(
    prevNodes: Record<string, NodeData>,
    currNodes: Record<string, NodeData>,
    prevPointers: Record<string, string | null>,
    currPointers: Record<string, string | null>
  ): boolean {
    const prevPKeys = Object.keys(prevPointers);
    const currPKeys = Object.keys(currPointers);
    if (prevPKeys.length !== currPKeys.length) return false;
    for (const k of currPKeys) {
      if (currPointers[k] !== prevPointers[k]) return false;
    }

    const prevNKeys = Object.keys(prevNodes);
    const currNKeys = Object.keys(currNodes);
    if (prevNKeys.length !== currNKeys.length) return false;
    for (const k of currNKeys) {
      const pn = prevNodes[k];
      const cn = currNodes[k];
      if (!pn || cn.value !== pn.value || cn.nextId !== pn.nextId) return false;
    }

    return true;
  }

  /**
   * Determines whether an updated non-pointer scalar variable represents a meaningful
   * algorithm-level change (like count, carry, pos) rather than micro-step loop noise.
   */
  private isSignificantVariableUpdate(
    name: string,
    value: unknown,
    prevVars: Record<string, unknown>
  ): boolean {
    if (this.INSIGNIFICANT_VAR_REGEX.test(name)) {
      return false;
    }
    const prev = prevVars[name];
    if (prev === value) return false;
    if (typeof prev === 'object' && typeof value === 'object' && prev !== null && value !== null) {
      try {
        return JSON.stringify(prev) !== JSON.stringify(value);
      } catch {
        return true;
      }
    }
    return true;
  }

  /**
   * Evaluates whether a candidate frame contains meaningful visual changes or significant variable updates.
   * Discards redundant consecutive micro-step frames where the visual graph has not changed.
   */
  private maybePushFrame(
    event: Frame['event'],
    lineNum: number,
    message?: string,
    error?: Frame['error'],
    changedVarName?: string,
    changedVarValue?: unknown
  ): boolean {
    // Initial, return, error frames, and any line matching user breakpoints are ALWAYS preserved
    if (
      this.frames.length === 0 ||
      event === 'init' ||
      event === 'return' ||
      event === 'error' ||
      (this.breakpoints.length > 0 && this.breakpoints.includes(lineNum))
    ) {
      this.stepCount++;
      this.frames.push({
        step: this.stepCount,
        line: lineNum,
        event,
        nodes: this.snapshotNodes(),
        pointers: this.snapshotPointers(),
        variables: this.snapshotVariables(),
        message,
        error,
      });
      return true;
    }

    const lastFrame = this.frames[this.frames.length - 1];
    const graphEqual = this.isVisualGraphEqual(
      lastFrame.nodes,
      this.currentNodes,
      lastFrame.pointers,
      this.currentPointers
    );

    let shouldEmit = !graphEqual;

    if (!shouldEmit && changedVarName !== undefined) {
      shouldEmit = this.isSignificantVariableUpdate(
        changedVarName,
        changedVarValue,
        lastFrame.variables
      );
    }

    if (!shouldEmit && this.breakpoints.length > 0 && this.breakpoints.includes(lineNum)) {
      shouldEmit = true;
    }

    if (!shouldEmit) {
      // Discard duplicate consecutive frame where visual state and significant variables haven't changed
      return false;
    }

    this.stepCount++;
    this.frames.push({
      step: this.stepCount,
      line: lineNum,
      event,
      nodes: this.snapshotNodes(),
      pointers: this.snapshotPointers(),
      variables: this.snapshotVariables(),
      message,
      error,
    });
    return true;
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

    if (this.totalExecutionSteps >= MAX_FRAMES - 1 || this.frames.length >= MAX_FRAMES - 1) {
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
    this.totalExecutionSteps = 0;
    this.isStopped = false;
    this.newNodeIdCounter = 0;

    // Record initial frame
    this.maybePushFrame(
      'init',
      this.currentLine,
      'Initialized problem input'
    );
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
    this.totalExecutionSteps = 0;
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

    this.maybePushFrame(
      'init',
      this.currentLine,
      `Initialized implicit list with ${initialValue}`
    );
  }

  /**
   * Initializes tracker in implicit array mode (Find the Duplicate Number #287).
   * Graph nodes represent array indices 0..n with value nums[i],
   * and directed edges connect index i to nums[i] (D-02).
   */
  public initImplicitArray(nums: number[]): void {
    this.isImplicitMode = true;
    this.isImplicitArrayMode = true;
    this.implicitGetNext = undefined;
    this.implicitValueToNodeId = new Map();
    this.implicitNodeOrder = [];

    this.currentNodes = {};
    this.currentPointers = {};
    this.currentVariables = {};
    this.frames = [];
    this.stepCount = 0;
    this.totalExecutionSteps = 0;
    this.isStopped = false;
    this.newNodeIdCounter = 0;
    this.hasIllegalMutation = false;

    for (let i = 0; i < nums.length; i++) {
      const nodeId = `node_${i}`;
      const targetIndex = nums[i];
      const nextId = targetIndex >= 0 && targetIndex < nums.length ? `node_${targetIndex}` : null;
      this.currentNodes[nodeId] = {
        id: nodeId,
        value: nums[i],
        nextId,
      };
      this.implicitValueToNodeId.set(i, nodeId);
      this.implicitNodeOrder.push(nodeId);
    }

    this.currentPointers = {
      head: 'node_0',
    };

    this.maybePushFrame(
      'init',
      this.currentLine,
      `Initialized array graph with ${nums.length} index nodes`
    );
  }

  public recordIllegalArrayMutation(): void {
    this.hasIllegalMutation = true;
  }

  public hasIllegalArrayMutation(): boolean {
    return this.hasIllegalMutation;
  }

  public recordImplicitAccess(_index: number, _val: number): void {
    // Implicit access hook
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
    this.totalExecutionSteps++;
    this.checkStepLimit();
    // Micro-step statement lines without graph changes are filtered from scrubber frames
    return true;
  }

  /**
   * Intercepts variable assignment or declaration.
   * Updates pointer references or local scalar variables, then returns the value unchanged.
   */
  public setVar(name: string, value: unknown, lineNum: number): unknown {
    this.currentLine = lineNum;
    this.totalExecutionSteps++;
    this.checkStepLimit();

    let isPointer = false;
    let targetNodeId: string | null = null;

    if (this.isImplicitMode && typeof value === 'number') {
      const isPointerVar = /^(head|slow|fast|curr|prev|tail|n|ptr|hare|tortoise|runner|node|p[0-9]*|val|cur)$/i.test(name);
      if (isPointerVar) {
        if (this.isImplicitArrayMode) {
          targetNodeId = `node_${value}`;
          if (this.currentNodes[targetNodeId]) {
            this.currentPointers[name] = targetNodeId;
            this.currentVariables[name] = value;
            isPointer = true;
          } else {
            this.currentVariables[name] = value;
          }
        } else {
          targetNodeId = this.registerOrGetImplicitNode(value);
          this.currentPointers[name] = targetNodeId;
          this.currentVariables[name] = value;
          isPointer = true;
        }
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

    this.maybePushFrame(
      isPointer ? 'pointer' : 'line',
      lineNum,
      isPointer
        ? `Pointer ${name} points to ${targetNodeId ?? 'null'}`
        : `Variable ${name} set to ${String(value)}`,
      undefined,
      isPointer ? undefined : name,
      isPointer ? undefined : value
    );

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

    this.totalExecutionSteps++;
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

    this.maybePushFrame(
      'mutation',
      this.currentLine,
      `Node ${targetId}.next changed to ${nextId ?? 'null'}`
    );
  }

  /**
   * Records a return value step.
   */
  public returnVal(value: unknown, lineNum: number): unknown {
    this.currentLine = lineNum;
    this.totalExecutionSteps++;
    this.checkStepLimit();

    let valStr = String(value);
    if (value === null) {
      valStr = 'null';
    } else if (value === undefined) {
      valStr = 'undefined';
    } else if (isListNodeLike(value) || (typeof value === 'object' && value !== null && 'val' in value)) {
      valStr = `ListNode(val=${(value as any).val})`;
    } else if (typeof value === 'object') {
      try {
        valStr = JSON.stringify(value);
      } catch {
        valStr = String(value);
      }
    }

    this.maybePushFrame(
      'return',
      lineNum,
      `Returned ${valStr}`
    );

    return value;
  }

  /**
   * Records an error event frame.
   */
  public recordError(error: Error | string, lineNum?: number): void {
    const message = typeof error === 'string' ? error : error.message;
    const stack = typeof error === 'string' ? undefined : error.stack;
    const line = lineNum ?? this.currentLine;

    this.totalExecutionSteps++;

    this.maybePushFrame(
      'error',
      line,
      `Error: ${message}`,
      {
        message,
        line,
        stack,
      }
    );
  }
}
