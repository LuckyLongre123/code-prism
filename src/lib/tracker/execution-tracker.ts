import {
  CallStackFrame,
  Frame,
  InlineEvaluation,
  NodeData,
  SerializedMapEntry,
} from "@/types";
import {
  isProxyNode,
  isListNodeLike,
  isTreeNodeLike,
  createNodeProxy,
  NODE_ID_KEY,
} from "./proxy-node";

export const MAX_FRAMES = 1000;
export const MAX_STACK_DEPTH = 1000;
export const MAX_OP_WATCHDOG = 50000;

export interface NodeTracker {
  recordMutation(
    targetId: string,
    nextId: string | null,
    lineNum?: number,
    prop?: string,
    oldTargetId?: string | null,
    invalidValueMessage?: string | null,
  ): void;
}

export interface HeapArrayState {
  values: unknown[];
  lastReadIndex?: number;
  lastMutatedIndex?: number;
  isOutOfBounds?: boolean;
}

export interface ScopeFrame {
  fnName: string;
  pointers: Record<string, string | null>;
  variables: Record<string, unknown>;
}

export class ExecutionTracker implements NodeTracker {
  private frames: Frame[] = [];
  private currentNodes: Record<string, NodeData> = {};
  private currentPointers: Record<string, string | null> = {};
  private currentVariables: Record<string, unknown> = {};
  private initialPointers: Record<string, string | null> = {};
  private allActivePointers: Record<string, string | null> = {};
  private scopeStack: ScopeFrame[] = [];
  private callStack: CallStackFrame[] = [];
  private lastErrorCallStack: CallStackFrame[] | null = null;
  private totalOpWatchdog: number = 0;
  private heapArrays: Record<string, HeapArrayState> = {};

  private readOnlyArrays: Set<string> = new Set();
  private lastMutatedEdge?: Frame["mutatedEdge"];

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
  private mainFunctionName: string | null = null;

  private readonly INSIGNIFICANT_VAR_REGEX =
    /^(d|digit|rem|remainder|totalSum|sum|num|tmp|temp|_)$/i;

  private readonly ARRAY_INDEX_POINTER_REGEX =
    /^(i|j|k|left|right|low|high|mid|start|end|windowStart|windowEnd|slow|fast|idx|index)$/i;

  private breakpoints?: number[];
  private pendingStdout: string[] = [];
  private trackedMaps: Map<string, Map<any, any>> = new Map();
  private activeLineFrameIdx: number = -1;
  private pendingInlineEvaluation?: {
    isCondition: boolean;
    conditionResult?: boolean;
    line: number;
    assignedVar?: { name: string; value: unknown };
    getters: [string, () => any][];
  };

  constructor(breakpoints?: number[]) {
    this.breakpoints = breakpoints;
  }

  public setBreakpoints(breakpoints?: number[]): void {
    this.breakpoints = breakpoints;
  }

  public appendStdout(line: string): void {
    this.pendingStdout.push(line);
  }

  public flushPendingStdout(): string[] {
    const flushed = this.pendingStdout;
    this.pendingStdout = [];
    return flushed;
  }

  public getCurrentLine(): number {
    return this.currentLine;
  }

  public getFrames(): Frame[] {
    try {
      if (this.pendingInlineEvaluation && this.frames.length > 0) {
        const last = this.frames[this.frames.length - 1];
        if (!last.inlineEvaluation) {
          const resolved = this.resolveInlineEvaluation(
            last.line,
            Boolean(this.breakpoints?.includes(last.line)),
          );
          if (resolved) {
            last.inlineEvaluation = resolved;
          }
        }
      }
    } catch {
      // Fail silently
    }
    return this.frames;
  }

  public pushScope(fnName: string): void {
    this.activeLineFrameIdx = -1;
    if (!this.mainFunctionName && fnName !== "global") {
      this.mainFunctionName = fnName;
    }
    this.scopeStack.push({
      fnName,
      pointers: {},
      variables: {},
    });
    this.syncCurrentScope();
  }

  public popScope(): void {
    this.activeLineFrameIdx = -1;
    if (this.scopeStack.length > 1) {
      this.scopeStack.pop();
      this.syncCurrentScope();
    }
  }

  public pushFrame(name: string): void {
    this.activeLineFrameIdx = -1;
    if (this.totalOpWatchdog++ >= MAX_OP_WATCHDOG) {
      const msg = `Maximum operations watchdog limit of ${MAX_OP_WATCHDOG} exceeded`;
      this.recordError(msg, this.currentLine);
      throw new Error(`StepLimitExceeded: ${msg}`);
    }
    if (this.callStack.length >= MAX_STACK_DEPTH) {
      const errorMsg = `Maximum call stack size of ${MAX_STACK_DEPTH} exceeded in ${name}()`;
      this.recordError(errorMsg, this.currentLine);
      throw new RangeError(errorMsg);
    }
    this.callStack.push({
      name,
      callerLine: this.currentLine,
    });
  }

  public popFrame(): void {
    this.activeLineFrameIdx = -1;
    if (this.callStack.length > 0) {
      this.callStack.pop();
    }
  }

  public recordErrorStack(_err?: unknown): void {
    if (!this.lastErrorCallStack) {
      this.lastErrorCallStack = this.snapshotCallStack();
    }
  }

  public snapshotCallStack(): CallStackFrame[] {
    const len = this.callStack.length;
    if (len === 0) return [];
    if (len <= 50) {
      return [...this.callStack];
    }
    // Cap snapshot to avoid O(N) GC thrashing while preserving base and top frames (Patch 4)
    return [
      this.callStack[0],
      {
        name: `... ${len - 49} frames ...`,
        callerLine: this.callStack[1]?.callerLine ?? 1,
      },
      ...this.callStack.slice(-48),
    ];
  }

  private syncCurrentScope(): void {
    const mergedPointers: Record<string, string | null> = {
      ...this.initialPointers,
    };
    const mergedVariables: Record<string, unknown> = {};

    for (const scope of this.scopeStack) {
      for (const [k, v] of Object.entries(scope.pointers)) {
        mergedPointers[k] = v;
        delete mergedVariables[k];
      }
      for (const [k, v] of Object.entries(scope.variables)) {
        mergedVariables[k] = v;
        delete mergedPointers[k];
      }
    }

    this.currentPointers = mergedPointers;
    this.currentVariables = mergedVariables;
  }

  private extractNodeIdsFromValue(
    value: unknown,
    addRoot: (id: string | null | undefined) => void,
    depth: number = 0,
  ): void {
    if (depth > 5 || value === null || value === undefined) return;
    if (typeof value === "string" && this.currentNodes[value]) {
      addRoot(value);
      return;
    }
    if (typeof value === "object") {
      const v = value as any;
      if (NODE_ID_KEY in v && typeof v[NODE_ID_KEY] === "string") {
        addRoot(v[NODE_ID_KEY]);
      } else if ("__id" in v && typeof v.__id === "string") {
        addRoot(v.__id);
      }
      if (Array.isArray(value)) {
        for (const item of value) {
          this.extractNodeIdsFromValue(item, addRoot, depth + 1);
        }
      }
    }
  }

  /**
   * Registers a tracked array in heap memory.

   */
  public registerHeapArray(
    name: string,
    arr: unknown[],
    readOnly: boolean = false,
  ): void {
    this.heapArrays[name] = {
      values: Array.isArray(arr) ? [...arr] : [],
      isOutOfBounds: false,
    };
    if (readOnly) {
      this.readOnlyArrays.add(name);
    }
  }

  public isReadOnlyArray(name: string): boolean {
    return this.readOnlyArrays.has(name);
  }

  /**
   * Intercepts an array index read or write from wrapArrayProxy.
   */
  public recordArrayAccess(
    name: string,
    index: number,
    type: "read" | "write",
  ): void {
    if (!this.heapArrays[name]) {
      this.heapArrays[name] = { values: [], isOutOfBounds: false };
    }
    const state = this.heapArrays[name];
    if (type === "read") {
      state.lastReadIndex = index;
    } else {
      state.lastMutatedIndex = index;
    }
    state.isOutOfBounds = index < 0 || index >= state.values.length;
  }

  public snapshotHeapArrays(): Record<string, HeapArrayState> {
    const copy: Record<string, HeapArrayState> = {};
    for (const [k, v] of Object.entries(this.heapArrays)) {
      copy[k] = {
        values: Array.isArray(v.values) ? [...v.values] : [],
        lastReadIndex: v.lastReadIndex,
        lastMutatedIndex: v.lastMutatedIndex,
        isOutOfBounds: v.isOutOfBounds,
      };
    }
    return copy;
  }

  public snapshotMaps(): Record<string, SerializedMapEntry[]> {
    const res: Record<string, SerializedMapEntry[]> = {};
    for (const [name, map] of this.trackedMaps.entries()) {
      const entries: SerializedMapEntry[] = [];
      try {
        for (const [k, v] of map.entries()) {
          const keyType =
            typeof k === "string"
              ? "str"
              : typeof k === "number"
                ? "num"
                : typeof k === "boolean"
                  ? "bool"
                  : "obj";
          const valType =
            typeof v === "string"
              ? "str"
              : typeof v === "number"
                ? "num"
                : typeof v === "boolean"
                  ? "bool"
                  : "obj";
          entries.push({
            key:
              typeof k === "object" && k !== null
                ? JSON.stringify(k)
                : String(k),
            keyType,
            val: v,
            valType,
          });
        }
      } catch {
        // Safe failover
      }
      res[name] = entries;
    }
    return res;
  }

  public createMapProxy(mapName: string, rawMap: Map<any, any>): Map<any, any> {
    return new Proxy(rawMap, {
      get: (target, prop, receiver) => {
        if (prop === "__isMapProxy") return true;
        if (prop === "__rawMap") return target;
        if (prop === "__mapName") return mapName;
        const val = Reflect.get(target, prop, receiver);
        if (typeof val === "function") {
          if (prop === "set") {
            return (key: any, value: any) => {
              target.set(key, value);
              this.recordMapMutation(mapName, "set", key, value);
              return receiver;
            };
          }
          if (prop === "delete") {
            return (key: any) => {
              const res = target.delete(key);
              this.recordMapMutation(mapName, "delete", key);
              return res;
            };
          }
          if (prop === "clear") {
            return () => {
              const res = target.clear();
              this.recordMapMutation(mapName, "clear");
              return res;
            };
          }
          return val.bind(target);
        }
        return val;
      },
    });
  }

  public recordMapMutation(
    mapName: string,
    action: "set" | "delete" | "clear",
    key?: any,
    val?: any,
  ): void {
    this.totalExecutionSteps++;
    this.checkStepLimit();
    const keyStr = typeof key === "string" ? JSON.stringify(key) : String(key);
    const valStr = typeof val === "string" ? JSON.stringify(val) : String(val);
    const msg =
      action === "set"
        ? `Map ${mapName}.set(${keyStr}, ${valStr})`
        : action === "delete"
          ? `Map ${mapName}.delete(${keyStr})`
          : `Map ${mapName}.clear()`;
    this.maybePushFrame(
      "mutation",
      this.currentLine,
      msg,
      undefined,
      mapName,
      val,
    );
  }

  /**
   * Compares the visual graph state (nodes structure, values, next pointers and tracked pointers)
   * between the previous snapshot and current tracker state.
   */
  private isVisualGraphEqual(
    prevNodes: Record<string, NodeData>,
    currNodes: Record<string, NodeData>,
    prevPointers: Record<string, string | null>,
    currPointers: Record<string, string | null>,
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
      if (
        !pn ||
        cn.value !== pn.value ||
        cn.nextId !== pn.nextId ||
        cn.leftId !== pn.leftId ||
        cn.rightId !== pn.rightId ||
        cn.randomId !== pn.randomId ||
        cn.isOrphaned !== pn.isOrphaned ||
        cn.invalidValueMessage !== pn.invalidValueMessage
      ) {
        return false;
      }
    }

    return true;
  }

  /**
   * Determines whether an updated non-pointer scalar variable represents a meaningful
   * algorithm-level change rather than micro-step loop noise.
   */
  private isSignificantVariableUpdate(
    name: string,
    value: unknown,
    prevVars: Record<string, unknown>,
  ): boolean {
    if (this.INSIGNIFICANT_VAR_REGEX.test(name)) {
      return false;
    }
    const prev = prevVars[name];
    if (prev === value) return false;
    if (
      typeof prev === "object" &&
      typeof value === "object" &&
      prev !== null &&
      value !== null
    ) {
      try {
        return JSON.stringify(prev) !== JSON.stringify(value);
      } catch {
        return true;
      }
    }
    return true;
  }

  /**
   * Formats a variable value for inline evaluation display, adhering to Value-Centric Node(v) formatting.
   */
  public formatInlineValue(value: unknown): string {
    if (value === null) return "null";
    if (value === undefined) return "undefined";
    if (typeof value === "boolean") return String(value);
    if (typeof value === "number") return String(value);
    if (typeof value === "string") {
      if (this.currentNodes[value]) {
        return `Node(${this.currentNodes[value].value})`;
      }
      return JSON.stringify(
        value.length > 25 ? value.slice(0, 25) + "..." : value,
      );
    }
    if (value instanceof Map || (value as any)?.__isMapProxy) {
      const raw = (value as any)?.__rawMap ?? value;
      return `Map(${raw.size})`;
    }
    if (
      isProxyNode(value) ||
      isListNodeLike(value) ||
      isTreeNodeLike(value) ||
      (typeof value === "object" && value !== null && "val" in value)
    ) {
      const val = (value as any).val;
      return val !== undefined ? `Node(${val})` : "Node";
    }
    if (Array.isArray(value)) {
      try {
        const items = value.slice(0, 4).map((x) => this.formatInlineValue(x));
        return `[${items.join(", ")}${value.length > 4 ? ", ..." : ""}]`;
      } catch {
        return "[Array]";
      }
    }
    return String(value);
  }

  private resolveInlineEvaluation(
    lineNum: number,
    isAtBreakpoint: boolean,
  ): InlineEvaluation | undefined {
    try {
      if (this.pendingInlineEvaluation) {
        if (this.pendingInlineEvaluation.line !== lineNum) {
          this.pendingInlineEvaluation = undefined;
        } else {
          const pending = this.pendingInlineEvaluation;
          this.pendingInlineEvaluation = undefined;
        const varsMap: Record<string, string | number | boolean | null> = {};
        const formattedPairs: string[] = [];

        // If there's an assignedVar, include it first (excluding internal/compiler vars starting with _)
        if (pending.assignedVar && !pending.assignedVar.name.startsWith("_")) {
          try {
            const formatted = this.formatInlineValue(pending.assignedVar.value);
            const rawVal = pending.assignedVar.value;
            varsMap[pending.assignedVar.name] =
              typeof rawVal === "number" ||
              typeof rawVal === "boolean" ||
              rawVal === null
                ? rawVal
                : formatted;
            formattedPairs.push(`${pending.assignedVar.name} = ${formatted}`);
          } catch {
            // Safe ignore
          }
        }

        // Safely evaluate getters (excluding internal/compiler vars starting with _)
        for (const [targetName, getter] of pending.getters) {
          if (
            targetName.startsWith("_") ||
            (pending.assignedVar && targetName === pending.assignedVar.name)
          ) {
            continue;
          }
          try {
            const val = getter();
            if (val !== undefined) {
              const formatted = this.formatInlineValue(val);
              varsMap[targetName] =
                typeof val === "number" ||
                typeof val === "boolean" ||
                val === null
                  ? val
                  : formatted;
              formattedPairs.push(`${targetName} = ${formatted}`);
            }
          } catch {
            // Ignored safely
          }
        }

        let formattedText = "";
        const isOverflow = formattedPairs.length > 3;
        const displayPairs = formattedPairs.slice(0, 3);
        const suffix = isOverflow ? ", ...]" : "]";

        if (pending.isCondition) {
          const boolText = pending.conditionResult ? "True" : "False";
          if (displayPairs.length > 0) {
            formattedText = `[${boolText} : ${displayPairs.join(", ")}${suffix}`;
          } else {
            formattedText = `[${boolText}]`;
          }
        } else {
          if (displayPairs.length > 0) {
            formattedText = `[${displayPairs.join(", ")}${suffix}`;
          }
        }

        if (formattedText) {
          return {
            conditionResult: pending.isCondition
              ? pending.conditionResult
              : undefined,
            variables: varsMap,
            formattedText,
          };
        }
        return undefined;
        }
      }

      if (isAtBreakpoint) {
        // Fallback for breakpoint lines without direct AST getter
        const varMap: Record<string, string | number | boolean | null> = {};
        const pairs: string[] = [];
        for (const [pName, nodeId] of Object.entries(this.currentPointers)) {
          if (pName.startsWith("_")) continue;
          try {
            if (nodeId && this.currentNodes[nodeId]) {
              const formatted = `Node(${this.currentNodes[nodeId].value})`;
              varMap[pName] = formatted;
              pairs.push(`${pName} = ${formatted}`);
            } else if (nodeId === null) {
              varMap[pName] = null;
              pairs.push(`${pName} = null`);
            }
          } catch {
            // Safe ignore
          }
        }
        for (const [vName, vVal] of Object.entries(this.currentVariables)) {
          if (vName.startsWith("_")) continue;
          try {
            if (vVal !== undefined && typeof vVal !== "function") {
              const formatted = this.formatInlineValue(vVal);
              varMap[vName] =
                typeof vVal === "number" ||
                typeof vVal === "boolean" ||
                vVal === null
                  ? vVal
                  : formatted;
              pairs.push(`${vName} = ${formatted}`);
            }
          } catch {
            // Safe ignore
          }
        }
        if (pairs.length > 0) {
          const isOverflow = pairs.length > 3;
          const displayPairs = pairs.slice(0, 3);
          const suffix = isOverflow ? ", ...]" : "]";
          return {
            variables: varMap,
            formattedText: `[${displayPairs.join(", ")}${suffix}`,
          };
        }
      }
    } catch {
      // Safe fallback - fail silently so frame emission is never halted
      return undefined;
    }

    return undefined;
  }

  /**
   * Evaluates whether a candidate frame contains meaningful visual changes or significant variable updates.
   * Discards redundant consecutive micro-step frames where the visual graph has not changed,
   * while granting absolute immunity to user breakpoints.
   */
  private maybePushFrame(
    event: Frame["event"],
    lineNum: number,
    message?: string,
    error?: Frame["error"],
    changedVarName?: string,
    changedVarValue?: unknown,
  ): boolean {
    const isBreakpointMode = Array.isArray(this.breakpoints);
    const hasBreakpoints = isBreakpointMode && this.breakpoints!.length > 0;
    const isAtBreakpoint =
      hasBreakpoints && this.breakpoints!.includes(lineNum);
    const isAutoStep = isBreakpointMode && this.breakpoints!.length === 0;

    // Mode A: When breakpoints are specified, strictly only yield frames for lines matching active breakpoints (plus fatal errors)
    if (hasBreakpoints && !isAtBreakpoint && event !== "error") {
      return false;
    }

    // If a statement line frame was just emitted by line() at this line number, and this call is a variable
    // assignment/update or pointer/mutation on the same line, upgrade the line frame in place!
    const isVariableOrPointerUpdate =
      changedVarName !== undefined ||
      event === "pointer" ||
      event === "mutation";

    if (isVariableOrPointerUpdate && this.frames.length > 0) {
      const last = this.frames[this.frames.length - 1];
      if (
        last.line === lineNum &&
        (this.activeLineFrameIdx === this.frames.length - 1 ||
          last.message?.startsWith("Breakpoint hit at line") ||
          last.message?.startsWith("Step at line"))
      ) {
        last.variables = this.snapshotVariables();
        last.pointers = this.snapshotPointers();
        last.nodes = this.snapshotNodes();
        last.heapArrays = this.snapshotHeapArrays();
        last._maps = this.snapshotMaps();
        if (event === "pointer" || event === "mutation") {
          last.event = event;
        }
        if (message) last.message = message;
        try {
          const resolved = this.resolveInlineEvaluation(
            lineNum,
            isAtBreakpoint,
          );
          if (resolved) {
            if (
              last.inlineEvaluation &&
              last.inlineEvaluation.conditionResult === undefined &&
              resolved.conditionResult === undefined
            ) {
              const mergedVars: Record<
                string,
                string | number | boolean | null
              > = {
                ...resolved.variables,
              };
              for (const [k, v] of Object.entries(
                last.inlineEvaluation.variables || {},
              )) {
                if (!(k in mergedVars)) {
                  mergedVars[k] = v;
                }
              }
              const mergedEval: InlineEvaluation = {
                variables: mergedVars,
                formattedText: "",
              };
              mergedEval.formattedText =
                formatInlineEvaluationDisplay(mergedEval);
              last.inlineEvaluation = mergedEval;
            } else {
              last.inlineEvaluation = resolved;
            }
          }
        } catch {
          // Fail silently
        }
        return true;
      }
    }

    // Initial, return, error frames, user breakpoints, and auto-step statement line frames are ALWAYS preserved
    if (
      this.frames.length === 0 ||
      event === "init" ||
      event === "return" ||
      event === "error" ||
      isAtBreakpoint ||
      (isAutoStep && event === "line" && changedVarName === undefined)
    ) {
      this.stepCount++;
      let inlineEvaluation: InlineEvaluation | undefined = undefined;
      try {
        inlineEvaluation = this.resolveInlineEvaluation(
          lineNum,
          isAtBreakpoint,
        );
      } catch {
        // Fail silently
      }

      this.activeLineFrameIdx = -1;
      this.frames.push({
        step: this.stepCount,
        line: lineNum,
        event,
        nodes: this.snapshotNodes(),
        pointers: this.snapshotPointers(),
        variables: this.snapshotVariables(),
        _maps: this.snapshotMaps(),
        message,
        error,
        mutatedEdge: this.lastMutatedEdge
          ? { ...this.lastMutatedEdge }
          : undefined,
        heapArrays: this.snapshotHeapArrays(),
        callStack:
          event === "error" && this.lastErrorCallStack
            ? this.lastErrorCallStack
            : this.snapshotCallStack(),
        inlineEvaluation,
      });
      return true;
    }

    const lastFrame = this.frames[this.frames.length - 1];
    const currentNodesSnapshot = this.snapshotNodes();
    const graphEqual = this.isVisualGraphEqual(
      lastFrame.nodes,
      currentNodesSnapshot,
      lastFrame.pointers,
      this.currentPointers,
    );

    let shouldEmit = !graphEqual;

    if (!shouldEmit && changedVarName !== undefined) {
      shouldEmit = this.isSignificantVariableUpdate(
        changedVarName,
        changedVarValue,
        lastFrame.variables,
      );
    }

    if (!shouldEmit) {
      return false;
    }

    const stdoutSnapshot =
      this.pendingStdout.length > 0 ? [...this.pendingStdout] : undefined;
    this.pendingStdout = [];

    this.stepCount++;
    let inlineEvaluation: InlineEvaluation | undefined = undefined;
    try {
      inlineEvaluation = this.resolveInlineEvaluation(lineNum, isAtBreakpoint);
    } catch {
      // Fail silently
    }

    this.activeLineFrameIdx = -1;
    this.frames.push({
      step: this.stepCount,
      line: lineNum,
      event,
      nodes: currentNodesSnapshot,
      pointers: this.snapshotPointers(),
      variables: this.snapshotVariables(),
      _maps: this.snapshotMaps(),
      message,
      error,
      mutatedEdge: this.lastMutatedEdge
        ? { ...this.lastMutatedEdge }
        : undefined,
      heapArrays: this.snapshotHeapArrays(),
      stdout: stdoutSnapshot,
      callStack: this.snapshotCallStack(),
      inlineEvaluation,
    });
    return true;
  }

  /**
   * Performs an immutable snapshot of all active nodes for O(1) time-travel scrubber access.
   * Dynamically computes graph reachability from all active pointer variables across current scope,
   * enclosing scopes, and tracked variables:
   * Severed/disconnected nodes are NEVER dropped; they are flagged with `isOrphaned: true`.
   */
  public snapshotNodes(): Record<string, NodeData> {
    const reachable = new Set<string>();
    const queue: string[] = [];

    const addRoot = (id: string | null | undefined) => {
      if (id && this.currentNodes[id] && !reachable.has(id)) {
        reachable.add(id);
        queue.push(id);
      }
    };

    // 1. Initial problem roots (head, etc.)
    for (const [, targetId] of Object.entries(this.initialPointers)) {
      addRoot(targetId);
    }

    // 2. Active pointer variables in current frame (mid, cur, prev, next, A, B, etc.)
    for (const [, targetId] of Object.entries(this.currentPointers)) {
      addRoot(targetId);
    }

    // 3. Pointers in any active scope frame
    for (const scope of this.scopeStack) {
      for (const [, targetId] of Object.entries(scope.pointers)) {
        addRoot(targetId);
      }
    }

    // 4. Any node references inside currentVariables or scope variables
    for (const [, val] of Object.entries(this.currentVariables)) {
      this.extractNodeIdsFromValue(val, addRoot);
    }
    for (const scope of this.scopeStack) {
      for (const [, val] of Object.entries(scope.variables)) {
        this.extractNodeIdsFromValue(val, addRoot);
      }
    }

    // 5. All active pointer variables across scopes (mid, cur, prev, next, A, B, etc.)
    for (const [, targetId] of Object.entries(this.allActivePointers)) {
      addRoot(targetId);
    }

    // In implicit array mode, all array indices are reachable by default
    if (this.isImplicitArrayMode) {
      for (const id of Object.keys(this.currentNodes)) {
        reachable.add(id);
      }
    } else {
      // Traverse reachable graph outward from active pointers
      while (queue.length > 0) {
        const currId = queue.shift()!;
        const node = this.currentNodes[currId];
        if (!node) continue;

        const neighborIds = [
          node.nextId,
          node.leftId,
          node.rightId,
          node.randomId,
          node.prevId,
        ];

        for (const nId of neighborIds) {
          if (nId && this.currentNodes[nId] && !reachable.has(nId)) {
            reachable.add(nId);
            queue.push(nId);
          }
        }
      }
    }

    const copy: Record<string, NodeData> = {};
    for (const [id, data] of Object.entries(this.currentNodes)) {
      copy[id] = {
        ...data,
        isOrphaned: !reachable.has(id),
      };
    }
    return copy;
  }

  private snapshotPointers(): Record<string, string | null> {
    const merged: Record<string, string | null> = { ...this.currentPointers };
    for (const [k, v] of Object.entries(this.allActivePointers)) {
      if (!(k in merged)) {
        merged[k] = v;
      }
    }
    return merged;
  }

  private snapshotVariables(): Record<string, unknown> {
    const copy: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(this.currentVariables)) {
      if (
        typeof v === "function" ||
        typeof v === "symbol" ||
        k.startsWith("_")
      ) {
        continue;
      }
      if (isProxyNode(v) || isListNodeLike(v) || isTreeNodeLike(v)) {
        continue;
      }
      if (v instanceof Map || (v as any)?.__isMapProxy) {
        const raw = (v as any)?.__rawMap ?? v;
        copy[k] = `Map(${raw.size})`;
        continue;
      }
      try {
        copy[k] =
          typeof v === "object" && v !== null
            ? JSON.parse(JSON.stringify(v))
            : v;
      } catch {
        // Skip circular or non-serializable objects
      }
    }
    return copy;
  }

  /**
   * Checks whether the execution step limit has been exceeded.
   */
  public checkStepLimit(): void {
    if (this.isStopped) {
      throw new Error(
        `StepLimitExceeded: Step limit of ${MAX_FRAMES} exceeded`,
      );
    }

    if (
      this.totalExecutionSteps >= MAX_FRAMES - 1 ||
      this.frames.length >= MAX_FRAMES - 1
    ) {
      this.isStopped = true;
      this.recordError(
        new Error(
          `Step limit of ${MAX_FRAMES} exceeded (possible infinite loop)`,
        ),
        this.currentLine,
      );
      throw new Error(
        `StepLimitExceeded: Step limit of ${MAX_FRAMES} exceeded`,
      );
    }
  }

  /**
   * Initializes the tracker with the initial node graph and pointers.
   */
  public init(
    initialNodes: Record<string, NodeData> = {},
    initialPointers: Record<string, string | null> = {},
  ): void {
    this.isImplicitMode = false;
    this.isImplicitArrayMode = false;
    this.activeLineFrameIdx = -1;
    this.pendingInlineEvaluation = undefined;
    this.implicitGetNext = undefined;
    this.implicitValueToNodeId = new Map();
    this.implicitNodeOrder = [];
    this.trackedMaps = new Map();

    this.currentNodes = {};
    for (const [id, node] of Object.entries(initialNodes)) {
      this.currentNodes[id] = {
        ...node,
        isOrphaned: false,
        lastMutated: { step: 0, line: this.currentLine || 1 },
      };
    }

    this.initialPointers = { ...initialPointers };
    this.allActivePointers = { ...initialPointers };
    this.scopeStack = [
      {
        fnName: "global",
        pointers: { ...initialPointers },
        variables: {},
      },
    ];
    this.currentPointers = { ...initialPointers };

    this.currentVariables = {};
    this.heapArrays = {};
    this.readOnlyArrays.clear();
    this.lastMutatedEdge = undefined;
    this.callStack = [];
    this.lastErrorCallStack = null;
    this.totalOpWatchdog = 0;
    this.frames = [];
    this.stepCount = 0;
    this.totalExecutionSteps = 0;
    this.isStopped = false;
    this.newNodeIdCounter = 0;
    this.mainFunctionName = null;

    // Record initial frame
    this.maybePushFrame("init", this.currentLine, "Initialized problem input");
  }

  /**
   * Initializes tracker in implicit linked list mode (e.g. Happy Number).
   */
  public initImplicit(initialValue: number, getNext?: (val: any) => any): void {
    this.isImplicitMode = true;
    this.isImplicitArrayMode = false;
    this.activeLineFrameIdx = -1;
    this.pendingInlineEvaluation = undefined;
    this.implicitGetNext = getNext;
    this.implicitValueToNodeId = new Map();
    this.implicitNodeOrder = [];
    this.trackedMaps = new Map();

    this.currentNodes = {};
    this.currentPointers = {};
    this.currentVariables = {};
    this.heapArrays = {};
    this.readOnlyArrays.clear();
    this.lastMutatedEdge = undefined;
    this.callStack = [];
    this.lastErrorCallStack = null;
    this.totalOpWatchdog = 0;
    this.frames = [];
    this.stepCount = 0;
    this.totalExecutionSteps = 0;
    this.isStopped = false;
    this.newNodeIdCounter = 0;
    this.mainFunctionName = null;

    // Pure primitive state initialization without fake ListNode memory objects
    this.currentVariables = { n: initialValue, slow: initialValue };
    this.currentNodes = {};
    this.initialPointers = {};
    this.allActivePointers = {};
    this.scopeStack = [
      {
        fnName: "global",
        pointers: {},
        variables: { n: initialValue, slow: initialValue },
      },
    ];
    this.currentPointers = {};

    this.maybePushFrame(
      "init",
      this.currentLine,
      `Initialized implicit list with ${initialValue}`,
    );
  }

  /**
   * Initializes tracker in implicit array mode (Find the Duplicate Number #287).
   */
  public initImplicitArray(nums: number[], readOnly: boolean = true): void {
    this.isImplicitMode = true;
    this.isImplicitArrayMode = true;
    this.activeLineFrameIdx = -1;
    this.pendingInlineEvaluation = undefined;
    this.implicitGetNext = undefined;
    this.implicitValueToNodeId = new Map();
    this.implicitNodeOrder = [];
    this.trackedMaps = new Map();

    this.currentNodes = {};
    this.currentPointers = {};
    this.currentVariables = {};
    this.heapArrays = {};
    this.readOnlyArrays.clear();
    this.lastMutatedEdge = undefined;
    this.callStack = [];
    this.lastErrorCallStack = null;
    this.totalOpWatchdog = 0;
    this.frames = [];
    this.stepCount = 0;
    this.totalExecutionSteps = 0;
    this.isStopped = false;
    this.newNodeIdCounter = 0;
    this.hasIllegalMutation = false;
    this.mainFunctionName = null;

    for (let i = 0; i < nums.length; i++) {
      const nodeId = `node_${i}`;
      const targetIndex = nums[i];
      const nextId =
        targetIndex >= 0 && targetIndex < nums.length
          ? `node_${targetIndex}`
          : null;
      this.currentNodes[nodeId] = {
        id: nodeId,
        value: nums[i],
        nextId,
        isOrphaned: false,
        lastMutated: { step: 0, line: this.currentLine || 1 },
      };
      this.implicitValueToNodeId.set(i, nodeId);
      this.implicitNodeOrder.push(nodeId);
    }

    this.initialPointers = {
      head: "node_0",
    };
    this.allActivePointers = { ...this.initialPointers };
    this.scopeStack = [
      {
        fnName: "global",
        pointers: { ...this.initialPointers },
        variables: {},
      },
    ];
    this.currentPointers = { ...this.initialPointers };

    this.registerHeapArray("nums", nums, readOnly);

    this.maybePushFrame(
      "init",
      this.currentLine,
      `Initialized array graph with ${nums.length} index nodes`,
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

  public registerOrGetImplicitNode(value: number): string {
    if (this.implicitGetNext && this.implicitNodeOrder.length > 0) {
      let currentTailId =
        this.implicitNodeOrder[this.implicitNodeOrder.length - 1];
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
          const existingTargetId = this.implicitValueToNodeId.get(nextVal)!;
          if (
            this.currentNodes[currentTailId] &&
            !this.currentNodes[currentTailId].nextId
          ) {
            this.currentNodes[currentTailId] = {
              ...this.currentNodes[currentTailId],
              nextId: existingTargetId,
            };
          }
          currentTailId = existingTargetId;
          currentTailVal = nextVal;
          if (nextVal === value) break;
          break;
        }

        const newId = `node_${this.implicitNodeOrder.length}`;
        this.currentNodes[newId] = {
          id: newId,
          value: nextVal,
          nextId: null,
          isOrphaned: false,
        };
        if (
          this.currentNodes[currentTailId] &&
          !this.currentNodes[currentTailId].nextId
        ) {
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

    const newId = `node_${this.implicitNodeOrder.length}`;
    this.currentNodes[newId] = {
      id: newId,
      value,
      nextId: null,
      isOrphaned: false,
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
   * Registers a newly constructed node dynamically created in user code (e.g. `new ListNode()`).
   */
  public registerNewNode(
    value: number,
    nextId: string | null = null,
    leftId: string | null = null,
    rightId: string | null = null,
  ): string {
    const id = `runtime_node_${this.newNodeIdCounter++}`;
    this.currentNodes[id] = {
      id,
      value,
      nextId,
      leftId,
      rightId,
      isOrphaned: false,
      lastMutated: { step: this.stepCount + 1, line: this.currentLine },
    };
    return id;
  }

  /**
   * Sets the current line number for tracking.
   */
  public setLine(lineNum: number): boolean {
    this.currentLine = lineNum;
    return true;
  }

  /**
   * Evaluates condition expressions for inline debugging annotations,
   * triggering breakpoint frame emissions if lineNum matches a breakpoint.
   */
  public evalCond(
    testVal: any,
    lineNum: number,
    getters?: [string, () => any][],
  ): any {
    this.currentLine = lineNum;
    this.activeLineFrameIdx = -1;

    try {
      this.pendingInlineEvaluation = {
        isCondition: true,
        conditionResult: Boolean(testVal),
        line: lineNum,
        getters: getters || [],
      };

      // If line(lineNum) already emitted a frame for this breakpoint/step, upgrade it with condition eval:
      if (
        this.frames.length > 0 &&
        this.frames[this.frames.length - 1].line === lineNum
      ) {
        const lastFrame = this.frames[this.frames.length - 1];
        const resolved = this.resolveInlineEvaluation(
          lineNum,
          Boolean(this.breakpoints?.includes(lineNum)),
        );
        if (resolved) {
          lastFrame.inlineEvaluation = resolved;
        }
      } else if (
        Array.isArray(this.breakpoints) &&
        this.breakpoints.length > 0 &&
        this.breakpoints.includes(lineNum)
      ) {
        this.maybePushFrame(
          "line",
          lineNum,
          `Breakpoint hit at line ${lineNum}`,
        );
      }
    } catch {
      // Fail silently but preserve execution
    }

    return testVal;
  }

  /**
   * Records a line execution step.
   * If lineNum is an active user breakpoint, guarantees frame emission.
   * If zero breakpoints are active (Auto-Step mode), yields a frame for the statement.
   */
  public line(lineNum: number, getters?: [string, () => any][]): boolean {
    this.currentLine = lineNum;
    this.totalExecutionSteps++;
    this.checkStepLimit();

    if (getters && getters.length > 0) {
      this.pendingInlineEvaluation = {
        isCondition: false,
        line: lineNum,
        getters,
      };
    } else {
      this.pendingInlineEvaluation = undefined;
    }

    if (
      this.activeLineFrameIdx >= 0 &&
      this.activeLineFrameIdx === this.frames.length - 1 &&
      this.frames[this.activeLineFrameIdx]?.line === lineNum
    ) {
      const last = this.frames[this.activeLineFrameIdx];
      last.variables = this.snapshotVariables();
      last.pointers = this.snapshotPointers();
      last.nodes = this.snapshotNodes();
      last.heapArrays = this.snapshotHeapArrays();
      last._maps = this.snapshotMaps();
      try {
        const isAtBreakpoint =
          Array.isArray(this.breakpoints) &&
          this.breakpoints.length > 0 &&
          this.breakpoints.includes(lineNum);
        const resolved = this.resolveInlineEvaluation(lineNum, isAtBreakpoint);
        if (resolved) {
          last.inlineEvaluation = resolved;
        }
      } catch {
        // Fail silently
      }
      return true;
    }

    this.activeLineFrameIdx = -1;

    if (Array.isArray(this.breakpoints)) {
      if (this.breakpoints.length > 0) {
        // Mode A: Breakpoints Exist - ONLY yield frames for lines matching active breakpoints
        if (this.breakpoints.includes(lineNum)) {
          if (
            this.maybePushFrame(
              "line",
              lineNum,
              `Breakpoint hit at line ${lineNum}`,
            )
          ) {
            this.activeLineFrameIdx = this.frames.length - 1;
          }
        }
      } else {
        // Mode B: Zero Breakpoints - Auto-Step Mode
        // Automatically yield a frame for every significant statement!
        if (this.maybePushFrame("line", lineNum, `Step at line ${lineNum}`)) {
          this.activeLineFrameIdx = this.frames.length - 1;
        }
      }
    }
    // Normal mode (this.breakpoints === undefined): do not emit statement line frames.
    return true;
  }

  /**
   * Intercepts variable assignment or declaration.
   * Tracks pointer references, array index pointers, and local variables.
   */
  public setVar(
    name: string,
    value: unknown,
    lineNum: number,
    isDeclaration: boolean = false,
    getters?: [string, () => any][],
  ): unknown {
    // Never track functions or compiler-generated variables (starting with _) as algorithm variables
    if (
      typeof value === "function" ||
      (typeof name === "string" && name.startsWith("_"))
    ) {
      return value;
    }

    this.currentLine = lineNum;
    this.totalExecutionSteps++;
    this.checkStepLimit();

    this.pendingInlineEvaluation = {
      isCondition: false,
      line: lineNum,
      assignedVar: { name, value },
      getters: getters || [],
    };

    let isPointer = false;
    let targetNodeId: string | null = null;
    let isOOB = false;

    // 1. Check array index pointers
    if (
      this.ARRAY_INDEX_POINTER_REGEX.test(name) &&
      typeof value === "number"
    ) {
      const primaryArray = Object.values(this.heapArrays)[0];
      if (primaryArray) {
        const arrLen = primaryArray.values.length;
        if (value < 0 || value >= arrLen) {
          isOOB = true;
          primaryArray.isOutOfBounds = true;
        }
      }
    }

    // 2. Explicit or implicit pointer tracking
    if (this.isImplicitMode && typeof value === "number") {
      const isPointerVar = !this.INSIGNIFICANT_VAR_REGEX.test(name);
      if (isPointerVar) {
        if (this.isImplicitArrayMode) {
          targetNodeId = `node_${value}`;
          if (this.currentNodes[targetNodeId]) {
            isPointer = true;
          }
        } else {
          // Pure primitive mode: Do not convert into fake ListNode objects.
          // Keep as raw, untampered primitive variable in targetScope.variables
          isPointer = false;
        }
      }
    } else if (isProxyNode(value)) {
      isPointer = true;
      targetNodeId = (value as any)[NODE_ID_KEY] ?? (value as any).__id ?? null;
    } else if (isListNodeLike(value) || isTreeNodeLike(value)) {
      isPointer = true;
      let nodeId = (value as any).__id;
      if (!nodeId) {
        nodeId = this.registerNewNode((value as any).val ?? 0);
      }
      targetNodeId = nodeId;
      value = createNodeProxy(value as any, this, targetNodeId ?? undefined);
    } else if (typeof value === "string" && this.currentNodes[value]) {
      isPointer = true;
      targetNodeId = value;
    } else if (value === null) {
      isPointer = true;
      targetNodeId = null;
    }

    // Scope Isolation: strictly ignore local primitive variables mutating inside helper functions
    // in implicit-graph mode when no explicit breakpoints are set
    if (!isPointer) {
      const currentScope = this.scopeStack[this.scopeStack.length - 1];
      const isInsideHelper =
        Boolean(this.mainFunctionName) &&
        Boolean(currentScope) &&
        currentScope.fnName !== "global" &&
        currentScope.fnName !== this.mainFunctionName;

      const hasBreakpoints =
        Array.isArray(this.breakpoints) && this.breakpoints.length > 0;

      if (isInsideHelper && this.isImplicitMode && !hasBreakpoints) {
        return value;
      }
    }

    // Determine target scope frame
    if (this.scopeStack.length === 0) {
      this.scopeStack.push({ fnName: "global", pointers: {}, variables: {} });
    }

    let targetScope: ScopeFrame | undefined;
    if (isDeclaration) {
      targetScope = this.scopeStack[this.scopeStack.length - 1];
    } else {
      for (let i = this.scopeStack.length - 1; i >= 0; i--) {
        const s = this.scopeStack[i];
        if (name in s.pointers || name in s.variables) {
          targetScope = s;
          break;
        }
      }
      if (!targetScope) {
        targetScope = this.scopeStack[this.scopeStack.length - 1];
      }
    }

    if (isPointer) {
      targetScope.pointers[name] = targetNodeId;
      delete targetScope.variables[name];
      if (targetNodeId && this.currentNodes[targetNodeId]) {
        this.allActivePointers[name] = targetNodeId;
      } else if (targetNodeId === null) {
        delete this.allActivePointers[name];
      }
    } else {
      delete targetScope.pointers[name];
      delete this.allActivePointers[name];
      if (value instanceof Map || (value as any)?.__isMapProxy) {
        const rawMap = (value as any)?.__rawMap ?? value;
        value = this.createMapProxy(name, rawMap);
        this.trackedMaps.set(name, rawMap);
      }
      targetScope.variables[name] = value;
    }

    this.syncCurrentScope();

    const message = isPointer
      ? `Pointer ${name} points to ${targetNodeId ?? "null"}`
      : isOOB
        ? `Index pointer ${name} went Out of Bounds (${value})`
        : `Variable ${name} set to ${this.formatValueForMessage(value)}`;

    this.maybePushFrame(
      isPointer ? "pointer" : "line",
      lineNum,
      message,
      undefined,
      isPointer ? undefined : name,
      isPointer ? undefined : value,
    );

    return value;
  }

  /**
   * Formats a variable or return value safely for step narrative messages,
   * avoiding huge strings or dumped function bodies.
   */
  private formatValueForMessage(value: unknown): string {
    if (value === null) return "null";
    if (value === undefined) return "undefined";
    if (typeof value === "function") {
      return value.name ? `[Function: ${value.name}]` : "[Function]";
    }
    if (typeof value === "string") {
      const truncated = value.length > 50 ? value.slice(0, 50) + "..." : value;
      return JSON.stringify(truncated);
    }
    if (typeof value === "number" || typeof value === "boolean") {
      return String(value);
    }
    if (value instanceof Map || (value as any)?.__isMapProxy) {
      const raw = (value as any)?.__rawMap ?? value;
      return `Map(${raw.size})`;
    }
    if (
      isListNodeLike(value) ||
      (typeof value === "object" && value !== null && "val" in value)
    ) {
      return `ListNode(val=${(value as any).val})`;
    }
    if (Array.isArray(value)) {
      try {
        const str = JSON.stringify(value);
        return str.length > 60 ? str.slice(0, 60) + "...]" : str;
      } catch {
        return "[Array]";
      }
    }
    if (typeof value === "object") {
      try {
        const str = JSON.stringify(value);
        return str.length > 60 ? str.slice(0, 60) + "...}" : str;
      } catch {
        return "[Object]";
      }
    }
    return String(value).slice(0, 60);
  }

  /**
   * Records a node pointer mutation intercepted by the Proxy setter.
   */
  public recordMutation(
    targetId: string,
    newTargetId: string | null,
    lineNum?: number,
    prop: string = "next",
    oldTargetId: string | null = null,
    invalidValueMessage?: string | null,
  ): void {
    if (lineNum !== undefined) {
      this.currentLine = lineNum;
    }

    this.totalExecutionSteps++;
    this.checkStepLimit();

    if (!this.currentNodes[targetId]) {
      this.currentNodes[targetId] = {
        id: targetId,
        value: 0,
        nextId: null,
        isOrphaned: false,
      };
    }

    const node = this.currentNodes[targetId];
    if (prop === "next") {
      node.nextId = newTargetId;
    } else if (prop === "prev") {
      node.prevId = newTargetId;
    } else if (prop === "random") {
      node.randomId = newTargetId;
    } else if (prop === "left") {
      node.leftId = newTargetId;
    } else if (prop === "right") {
      node.rightId = newTargetId;
    } else {
      (node as any)[prop + "Id"] = newTargetId;
    }

    node.lastMutated = { step: this.stepCount + 1, line: this.currentLine };

    if (invalidValueMessage) {
      node.invalidValueMessage = invalidValueMessage;
    } else {
      delete node.invalidValueMessage;
    }

    this.lastMutatedEdge = {
      sourceId: targetId,
      property: prop,
      oldTargetId,
      newTargetId,
      timestamp: Date.now(),
    };

    this.maybePushFrame(
      "mutation",
      this.currentLine,
      `Node ${targetId}.${prop} changed to ${newTargetId ?? (invalidValueMessage ? "invalid value" : "null")}`,
    );
  }

  /**
   * Records a node value mutation intercepted by the Proxy setter.
   */
  public recordValueMutation(
    targetId: string,
    newValue: number,
    lineNum?: number,
  ): void {
    if (lineNum !== undefined) {
      this.currentLine = lineNum;
    }

    this.totalExecutionSteps++;
    this.checkStepLimit();

    if (!this.currentNodes[targetId]) {
      this.currentNodes[targetId] = {
        id: targetId,
        value: newValue,
        nextId: null,
        isOrphaned: false,
      };
    }

    const node = this.currentNodes[targetId];
    node.value = newValue;
    node.lastMutated = { step: this.stepCount + 1, line: this.currentLine };

    this.maybePushFrame(
      "mutation",
      this.currentLine,
      `Node ${targetId}.val changed to ${newValue}`,
    );
  }

  /**
   * Records a return value step.
   */
  public returnVal(
    value: unknown,
    lineNum: number,
    getters?: [string, () => any][],
  ): unknown {
    this.currentLine = lineNum;
    this.activeLineFrameIdx = -1;
    this.totalExecutionSteps++;
    this.checkStepLimit();

    if (getters && getters.length > 0) {
      this.pendingInlineEvaluation = {
        isCondition: false,
        line: lineNum,
        getters,
      };
    }

    const valStr = this.formatValueForMessage(value);

    this.maybePushFrame("return", lineNum, `Returned ${valStr}`);

    return value;
  }

  /**
   * Records an error event frame.
   */
  public recordError(error: Error | string, lineNum?: number): void {
    this.activeLineFrameIdx = -1;
    const message = typeof error === "string" ? error : error.message;
    const stack = typeof error === "string" ? undefined : error.stack;
    const line = lineNum ?? this.currentLine;

    this.totalExecutionSteps++;

    this.maybePushFrame("error", line, `Error: ${message}`, {
      message,
      line,
      stack,
    });
  }
}

/**
 * Truncates inline evaluation variable display for UI rendering.
 * If variables object contains > 3 variables, displays the first 3 and appends ", ...]".
 */
export function formatInlineEvaluationDisplay(
  inlineEval?: InlineEvaluation | null,
): string {
  if (!inlineEval) return "";
  const vars = inlineEval.variables;
  if (!vars) return inlineEval.formattedText || "";

  const entries = Object.entries(vars);
  if (entries.length === 0) return inlineEval.formattedText || "";

  const isCondition = inlineEval.conditionResult !== undefined;
  const prefix = isCondition
    ? `[${inlineEval.conditionResult ? "True" : "False"} : `
    : "[";

  const pairs = entries.map(([k, v]) => `${k} = ${v}`);
  if (pairs.length > 3) {
    return `${prefix}${pairs.slice(0, 3).join(", ")}, ...]`;
  }
  return `${prefix}${pairs.join(", ")}]`;
}
