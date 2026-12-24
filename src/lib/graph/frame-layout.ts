import { MarkerType } from "@xyflow/react";
import { Frame, ProblemDef, NodeData } from "@/types";
import {
  CustomFlowNode,
  FlowEdge,
  GraphLayoutResult,
  LayoutAlgorithm,
} from "./layout";

const POINTER_PALETTE = [
  "#22c55e", // emerald green
  "#FFA116", // amber
  "#3b82f6", // leetcode blue
  "#a855f7", // purple
  "#06b6d4", // cyan
  "#f43f5e", // rose
  "#ec4899", // pink
  "#eab308", // yellow
  "#14b8a6", // teal
  "#8b5cf6", // violet
];

export function getPointerThemeColor(name: string, isDark = true): string {
  const normalized = name.toLowerCase();
  if (
    normalized === "head" ||
    normalized === "curr" ||
    normalized === "slow" ||
    normalized === "tortoise"
  ) {
    return isDark ? "#00b8a3" : "#007a6c"; // easy teal
  }
  if (normalized === "fast" || normalized === "hare") {
    return isDark ? "#FFA116" : "#9a5200"; // amber
  }
  if (normalized === "prev") {
    return isDark ? "#0a84ff" : "#0066cc"; // lc-blue
  }
  if (normalized === "dummy") {
    return "#a855f7"; // purple
  }

  // Deterministic color hash for any dynamic user variable name
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash << 5) - hash + normalized.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % POINTER_PALETTE.length;
  return POINTER_PALETTE[index];
}

/**
 * Identifies the active node for the current frame to support
 * glowing highlights and smart viewport camera tracking.
 */
export function getActiveNodeId(frame: Frame | undefined): string | null {
  if (!frame) return null;

  // 1. Inspect message for direct node id or pointer references
  if (frame.message) {
    const nodeMatch = frame.message.match(/\b(node[_-][a-zA-Z0-9_-]+)\b/);
    if (nodeMatch && frame.nodes && frame.nodes[nodeMatch[1]]) {
      return nodeMatch[1];
    }

    const pointerMatch = frame.message.match(/Pointer\s+([a-zA-Z0-9_]+)/i);
    if (pointerMatch && frame.pointers) {
      const ptr = pointerMatch[1];
      const targetId = frame.pointers[ptr];
      if (targetId && frame.nodes && frame.nodes[targetId]) {
        return targetId;
      }
    }
  }

  // 2. Check active pointers in priority order: fast, curr, slow, head
  if (frame.pointers) {
    const priority = ["fast", "curr", "slow", "head"];
    for (const p of priority) {
      const targetId = frame.pointers[p];
      if (targetId && frame.nodes && frame.nodes[targetId]) {
        return targetId;
      }
    }

    for (const [, targetId] of Object.entries(frame.pointers)) {
      if (targetId && frame.nodes && frame.nodes[targetId]) {
        return targetId;
      }
    }
  }

  return null;
}

/**
 * Legacy contiguous-tape linear ordering.
 * Pins nodes to their creation index order (`node_0`, `node_1`, etc.).
 */
export function getCanonicalNodeOrder(
  nodeMap: Record<string, NodeData>,
  headId?: string | null,
): NodeData[] {
  const allNodes = Object.values(nodeMap);
  if (allNodes.length <= 1) return allNodes;

  const scoreMap = new Map<string, number>();
  let hasNumericIds = false;

  for (const node of allNodes) {
    const numMatch = node.id.match(/(?:node[_-]|^)(\d+)$/i);
    if (numMatch) {
      scoreMap.set(node.id, parseInt(numMatch[1], 10));
      hasNumericIds = true;
    }
  }

  // Accommodate dummy or runtime prepended nodes
  for (const node of allNodes) {
    if (!scoreMap.has(node.id)) {
      if (node.nextId && scoreMap.has(node.nextId)) {
        scoreMap.set(node.id, scoreMap.get(node.nextId)! - 0.5);
      } else {
        scoreMap.set(node.id, 10000);
      }
    }
  }

  if (hasNumericIds) {
    return [...allNodes].sort((a, b) => {
      const scoreA = scoreMap.get(a.id) ?? 0;
      const scoreB = scoreMap.get(b.id) ?? 0;
      if (scoreA !== scoreB) return scoreA - scoreB;
      return a.id.localeCompare(b.id);
    });
  }

  // Fallback for non-numeric node maps: follow nextId chain starting from head
  const visited = new Set<string>();
  const order: NodeData[] = [];
  let currId: string | null | undefined =
    headId && nodeMap[headId] ? headId : allNodes[0]?.id;

  while (currId && nodeMap[currId] && !visited.has(currId)) {
    visited.add(currId);
    order.push(nodeMap[currId]);
    currId = nodeMap[currId].nextId;
  }

  for (const node of allNodes) {
    if (!visited.has(node.id)) {
      visited.add(node.id);
      order.push(node);
    }
  }

  return order;
}

export interface DynamicChain {
  headId: string;
  nodes: NodeData[];
  isCycle: boolean;
  cycleEntryId?: string;
}

export interface NodePosInfo {
  x: number;
  y: number;
  rank: number;
  col: number;
}

/**
 * Extracts topological chains based on CURRENT connections (nextId).
 * Traverses from in-degree 0 nodes (heads), prioritizing key algorithmic pointers (head, prev, curr, etc.).
 * Handles reversed sublists, disjoint lists, and cyclic graphs dynamically.
 */
export function extractTopologicalChains(
  nodeMap: Record<string, NodeData>,
  pointers?: Record<string, string | null>,
): DynamicChain[] {
  const allNodes = Object.values(nodeMap);
  if (allNodes.length === 0) return [];

  // Compute in-degree within the node map
  const inDegree = new Map<string, number>();
  for (const node of allNodes) {
    inDegree.set(node.id, 0);
  }
  for (const node of allNodes) {
    if (node.nextId && inDegree.has(node.nextId)) {
      inDegree.set(node.nextId, inDegree.get(node.nextId)! + 1);
    }
  }

  // Helper to determine root prioritization
  function getRootPriority(id: string): number {
    if (pointers?.head === id || pointers?.root === id) return 1000;
    if (pointers?.dummy === id) return 900;
    if (
      pointers?.prev === id ||
      pointers?.first === id ||
      pointers?.l1 === id ||
      pointers?.slow === id
    ) {
      return 800;
    }
    if (
      pointers?.curr === id ||
      pointers?.second === id ||
      pointers?.l2 === id ||
      pointers?.fast === id
    ) {
      return 700;
    }
    if (pointers && Object.values(pointers).includes(id)) return 500;

    // Check if traversing from this root reaches `head`
    let curr: string | null = id;
    const seen = new Set<string>();
    while (curr && nodeMap[curr] && !seen.has(curr)) {
      seen.add(curr);
      if (pointers?.head === curr) return 950;
      curr = nodeMap[curr].nextId;
    }

    // Default priority based on numeric ID order
    const match = id.match(/(?:node[_-]|^)(\d+)$/i);
    const num = match ? parseInt(match[1], 10) : 999;
    return 100 - Math.min(num, 99);
  }

  // Filter candidates with in-degree 0
  const candidateRoots = allNodes
    .filter((n) => inDegree.get(n.id) === 0)
    .map((n) => n.id);

  // Sort candidate roots by algorithmic priority
  candidateRoots.sort((a, b) => {
    const prioDiff = getRootPriority(b) - getRootPriority(a);
    if (prioDiff !== 0) return prioDiff;
    return a.localeCompare(b);
  });

  const visited = new Set<string>();
  const chains: DynamicChain[] = [];

  // 1. Traverse all chains from in-degree 0 roots
  for (const rootId of candidateRoots) {
    if (visited.has(rootId)) continue;

    const chainNodes: NodeData[] = [];
    let currId: string | null | undefined = rootId;
    let isCycle = false;
    let cycleEntryId: string | undefined;

    while (currId && nodeMap[currId] && !visited.has(currId)) {
      visited.add(currId);
      chainNodes.push(nodeMap[currId]);
      const nextNodeId: string | null = nodeMap[currId].nextId;

      if (
        nextNodeId &&
        (visited.has(nextNodeId) || chainNodes.some((n) => n.id === nextNodeId))
      ) {
        isCycle = true;
        cycleEntryId = nextNodeId;
        break;
      }
      currId = nextNodeId;
    }

    if (chainNodes.length > 0) {
      chains.push({
        headId: rootId,
        nodes: chainNodes,
        isCycle,
        cycleEntryId,
      });
    }
  }

  // 2. Traverse any remaining unvisited nodes (nodes in pure cycles with in-degree > 0)
  while (visited.size < allNodes.length) {
    const unvisited = allNodes.filter((n) => !visited.has(n.id));
    unvisited.sort((a, b) => getRootPriority(b.id) - getRootPriority(a.id));
    const cycleRoot = unvisited[0];

    const chainNodes: NodeData[] = [];
    let currId: string | null | undefined = cycleRoot.id;
    let cycleEntryId: string | undefined;

    while (currId && nodeMap[currId] && !visited.has(currId)) {
      visited.add(currId);
      chainNodes.push(nodeMap[currId]);
      const nextNodeId: string | null = nodeMap[currId].nextId;

      if (
        nextNodeId &&
        (visited.has(nextNodeId) || nextNodeId === cycleRoot.id)
      ) {
        cycleEntryId = nextNodeId;
        break;
      }
      currId = nextNodeId;
    }

    if (chainNodes.length > 0) {
      chains.push({
        headId: cycleRoot.id,
        nodes: chainNodes,
        isCycle: true,
        cycleEntryId,
      });
    }
  }

  return chains;
}

/**
 * Computes React Flow nodes and edges using Dynamic-Hierarchical Layout.
 * Recalculates positions dynamically on every step based on CURRENT topological connections.
 * Reversed sublists flow naturally from left to right; multi-chain splits arrange on parallel horizontal rows.
 */
export function computeDynamicHierarchicalGraph(
  frame: Frame | undefined,
  problem?: ProblemDef,
  prevFrame?: Frame,
  isDark = true,
): GraphLayoutResult {
  const defaultEdgeColor = isDark ? "#8A8A8A" : "#6e7681";
  const cycleEdgeColor = isDark ? "#FFA116" : "#d97706";
  if (!frame) {
    return { nodes: [], edges: [] };
  }

  const isImplicit =
    problem?.category === "Implicit Linked Lists" ||
    problem?.visualizerType === "implicit-array";

  const nodeMap = frame.nodes || {};
  const allNodes = Object.values(nodeMap);

  // Fallback for empty list (head is null)
  if (allNodes.length === 0) {
    if (!isImplicit && frame.pointers && "head" in frame.pointers) {
      const nullPointers = Object.entries(frame.pointers)
        .filter(([, id]) => id === null)
        .map(([p]) => p);

      return {
        nodes: [
          {
            id: "node-null",
            type: "linkedListNode",
            position: { x: 40, y: 80 },
            data: {
              val: "null",
              pointers: nullPointers.length > 0 ? nullPointers : ["head"],
              isNull: true,
            },
          },
        ],
        edges: [],
      };
    }
    return { nodes: [], edges: [] };
  }

  const chains = extractTopologicalChains(nodeMap, frame.pointers);
  const nodePosMap = new Map<string, NodePosInfo>();
  const nodes: CustomFlowNode[] = [];
  const edges: FlowEdge[] = [];
  const activeNodeId = getActiveNodeId(frame);

  const ROW_SPACING = 180;
  const COL_SPACING = 220;

  // 1. Assign dynamic coordinates per chain
  chains.forEach((chain, rowIdx) => {
    const y = 80 + rowIdx * ROW_SPACING;
    chain.nodes.forEach((node, colIdx) => {
      const x = 40 + colIdx * COL_SPACING;
      nodePosMap.set(node.id, { x, y, rank: rowIdx, col: colIdx });

      const matchingPointers: string[] = [];
      if (frame.pointers) {
        for (const [pName, targetId] of Object.entries(frame.pointers)) {
          if (targetId === node.id) {
            matchingPointers.push(pName);
          }
        }
      }

      const isActive = node.id === activeNodeId;
      const activePointerColor = isActive
        ? getPointerThemeColor(matchingPointers[0] || "curr", isDark)
        : undefined;

      nodes.push({
        id: node.id,
        type: "linkedListNode",
        position: { x, y },
        zIndex: 10,
        data: {
          val: node.value,
          nextId: node.nextId,
          nextVal:
            node.nextId && nodeMap[node.nextId]
              ? nodeMap[node.nextId].value
              : null,
          pointers: matchingPointers,
          isActive,
          activePointerColor,
          isOrphaned: node.isOrphaned,
          invalidValueMessage: node.invalidValueMessage,
        },
      });
    });
  });

  // 2. Traversed edge detection: check pointer motion
  const traversedMap = new Map<string, { pointer: string; color: string }>();
  if (prevFrame?.pointers && frame.pointers) {
    for (const [ptrName, currTarget] of Object.entries(frame.pointers)) {
      const prevTarget = prevFrame.pointers[ptrName];
      if (prevTarget && currTarget && prevTarget !== currTarget) {
        const edgeKey = `${prevTarget}->${currTarget}`;
        traversedMap.set(edgeKey, {
          pointer: ptrName,
          color: getPointerThemeColor(ptrName, isDark),
        });
      }
    }
  }

  // 3. Connect terminal null nodes for chains ending in nextId === null
  if (!isImplicit) {
    const nullPointers = frame.pointers
      ? Object.entries(frame.pointers)
          .filter(([, id]) => id === null)
          .map(([p]) => p)
      : [];

    let nullPointersAssigned = false;

    chains.forEach((chain) => {
      const tail = chain.nodes[chain.nodes.length - 1];
      if (!tail || tail.nextId !== null) return;

      const tailPos = nodePosMap.get(tail.id);
      if (!tailPos) return;

      const nullX = tailPos.x + COL_SPACING;
      const nullY = tailPos.y;
      const nullNodeId =
        chains.length === 1 && !nodes.some((n) => n.id === "node-null")
          ? "node-null"
          : `node-null-${tail.id}`;

      const ptrsForThisNull = !nullPointersAssigned ? nullPointers : [];
      if (ptrsForThisNull.length > 0) {
        nullPointersAssigned = true;
      }

      nodes.push({
        id: nullNodeId,
        type: "linkedListNode",
        position: { x: nullX, y: nullY },
        zIndex: 10,
        data: {
          val: "null",
          pointers: ptrsForThisNull,
          isNull: true,
        },
      });

      edges.push({
        id: `e-${tail.id}-${nullNodeId}`,
        source: tail.id,
        target: nullNodeId,
        sourceHandle: "source-right",
        targetHandle: "target-left",
        type: "smoothstep",
        pathOptions: { borderRadius: 12, offset: 24 },
        zIndex: 1,
        animated: false,
        style: { stroke: defaultEdgeColor, strokeWidth: 2 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: defaultEdgeColor,
          width: 14,
          height: 14,
        },
      });
    });

    if (!nullPointersAssigned && nullPointers.length > 0) {
      const maxX = Array.from(nodePosMap.values()).reduce(
        (max, pos) => Math.max(max, pos.x),
        40,
      );
      nodes.push({
        id: "node-null",
        type: "linkedListNode",
        position: { x: maxX + COL_SPACING, y: 80 },
        zIndex: 10,
        data: {
          val: "null",
          pointers: nullPointers,
          isNull: true,
        },
      });
    }
  }

  // 4. Build intra-chain and cross-chain edges
  allNodes.forEach((node) => {
    if (!node.nextId) return;

    const sourcePos = nodePosMap.get(node.id);
    const targetPos = nodePosMap.get(node.nextId);
    if (!sourcePos || !targetPos) return;

    const isMutatedEdge = Boolean(
      frame.mutatedEdge &&
      frame.mutatedEdge.sourceId === node.id &&
      (frame.mutatedEdge.property === "next" ||
        frame.mutatedEdge.newTargetId === node.nextId),
    );

    const edgeKey = `${node.id}->${node.nextId}`;
    const traversedInfo = traversedMap.get(edgeKey);

    let edgeClass = "";
    if (isMutatedEdge) {
      edgeClass = "edge-mutated-flash";
    } else if (traversedInfo) {
      edgeClass = "edge-traversed-dash";
    }

    const isOrphanedEdge =
      node.isOrphaned || Boolean(nodeMap[node.nextId]?.isOrphaned);

    // Same row edge
    if (sourcePos.rank === targetPos.rank) {
      if (targetPos.col <= sourcePos.col) {
        // Cycle back-edge or reversed pointer edge (pointing leftward or self-loop)
        const isSelfLoop = targetPos.col === sourcePos.col;
        edges.push({
          id: `e-cycle-${node.id}-${node.nextId}`,
          source: node.id,
          target: node.nextId,
          className: edgeClass || undefined,
          sourceHandle: isSelfLoop ? "source-top" : "source-bottom",
          targetHandle: isSelfLoop ? "target-top" : "target-bottom",
          type: "cycleEdge",
          zIndex: 1,
          animated: isMutatedEdge || Boolean(traversedInfo) || isImplicit,
          style: isMutatedEdge
            ? { stroke: "#10B981", strokeWidth: 3.5 }
            : traversedInfo
              ? {
                  stroke: traversedInfo.color,
                  strokeWidth: 2.5,
                  strokeDasharray: "6 4",
                }
              : isOrphanedEdge
                ? { stroke: "#f59e0b", strokeWidth: 2, strokeDasharray: "4 4" }
                : isImplicit
                  ? {
                      stroke: cycleEdgeColor,
                      strokeWidth: 2.5,
                      strokeDasharray: "5 4",
                    }
                  : { stroke: cycleEdgeColor, strokeWidth: 2.5 },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: isMutatedEdge
              ? "#10B981"
              : traversedInfo
                ? traversedInfo.color
                : isOrphanedEdge
                  ? "#f59e0b"
                  : cycleEdgeColor,
            width: 16,
            height: 16,
          },
        });
      } else {
        // Linear forward edge (pointing rightward)
        edges.push({
          id: `e-${node.id}-${node.nextId}`,
          source: node.id,
          target: node.nextId,
          className: edgeClass || undefined,
          sourceHandle: "source-right",
          targetHandle: "target-left",
          type: "smoothstep",
          pathOptions: { borderRadius: 12, offset: 24 },
          zIndex: 1,
          animated: isMutatedEdge || Boolean(traversedInfo),
          style: isMutatedEdge
            ? { stroke: "#10B981", strokeWidth: 3.5 }
            : traversedInfo
              ? {
                  stroke: traversedInfo.color,
                  strokeWidth: 2.5,
                  strokeDasharray: "6 4",
                }
              : isOrphanedEdge
                ? { stroke: "#f59e0b", strokeWidth: 2, strokeDasharray: "4 4" }
                : isImplicit
                  ? {
                      stroke: "#38bdf8",
                      strokeWidth: 2,
                      strokeDasharray: "5 4",
                    }
                  : { stroke: defaultEdgeColor, strokeWidth: 2 },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: isMutatedEdge
              ? "#10B981"
              : traversedInfo
                ? traversedInfo.color
                : isOrphanedEdge
                  ? "#f59e0b"
                  : isImplicit
                    ? "#38bdf8"
                    : defaultEdgeColor,
            width: 14,
            height: 14,
          },
        });
      }
    } else {
      // Cross-row edge between different chains
      const isPointingDown = sourcePos.rank < targetPos.rank;
      const sourceHandle = isPointingDown ? "source-bottom" : "source-top";
      const targetHandle =
        targetPos.col >= sourcePos.col
          ? "target-left"
          : isPointingDown
            ? "target-top"
            : "target-bottom";

      edges.push({
        id: `e-cross-${node.id}-${node.nextId}`,
        source: node.id,
        target: node.nextId,
        className: edgeClass || undefined,
        sourceHandle,
        targetHandle,
        type: "smoothstep",
        pathOptions: { borderRadius: 16, offset: 28 },
        zIndex: 1,
        animated: isMutatedEdge || Boolean(traversedInfo),
        style: isMutatedEdge
          ? { stroke: "#10B981", strokeWidth: 3.5 }
          : traversedInfo
            ? {
                stroke: traversedInfo.color,
                strokeWidth: 2.5,
                strokeDasharray: "6 4",
              }
            : { stroke: "#0a84ff", strokeWidth: 2.5 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isMutatedEdge
            ? "#10B981"
            : traversedInfo
              ? traversedInfo.color
              : "#0a84ff",
          width: 14,
          height: 14,
        },
      });
    }
  });

  return { nodes, edges };
}

/**
 * Computes React Flow nodes and edges using legacy Contiguous-Tape Layout.
 * Fixes nodes in a rigid single horizontal line based on node creation ID order.
 */
export function computeContiguousTapeGraph(
  frame: Frame | undefined,
  problem?: ProblemDef,
  prevFrame?: Frame,
  isDark = true,
): GraphLayoutResult {
  const defaultEdgeColor = isDark ? "#8A8A8A" : "#6e7681";
  const cycleEdgeColor = isDark ? "#FFA116" : "#d97706";
  if (!frame) {
    return { nodes: [], edges: [] };
  }

  const isImplicit =
    problem?.category === "Implicit Linked Lists" ||
    problem?.visualizerType === "implicit-array";

  const nodeMap = frame.nodes || {};
  const nodeKeys = Object.keys(nodeMap);

  if (nodeKeys.length === 0) {
    if (!isImplicit && frame.pointers && "head" in frame.pointers) {
      const nullPointers = Object.entries(frame.pointers)
        .filter(([, id]) => id === null)
        .map(([p]) => p);

      return {
        nodes: [
          {
            id: "node-null",
            type: "linkedListNode",
            position: { x: 40, y: 80 },
            data: {
              val: "null",
              pointers: nullPointers.length > 0 ? nullPointers : ["head"],
              isNull: true,
            },
          },
        ],
        edges: [],
      };
    }
    return { nodes: [], edges: [] };
  }

  const orderedNodes = getCanonicalNodeOrder(nodeMap, frame.pointers?.head);

  interface NodePosInfo {
    x: number;
    y: number;
    rank: number;
    col: number;
  }
  const nodePosMap = new Map<string, NodePosInfo>();
  const occupiedX = new Set<number>();

  orderedNodes.forEach((node, colIdx) => {
    const x = colIdx * 220 + 40;
    const y = 80;
    nodePosMap.set(node.id, { x, y, rank: 0, col: colIdx });
    occupiedX.add(x);
  });

  const activeNodeId = getActiveNodeId(frame);
  const nodes: CustomFlowNode[] = [];
  const edges: FlowEdge[] = [];

  orderedNodes.forEach((node) => {
    const matchingPointers: string[] = [];
    if (frame.pointers) {
      for (const [pName, targetId] of Object.entries(frame.pointers)) {
        if (targetId === node.id) {
          matchingPointers.push(pName);
        }
      }
    }

    const isActive = node.id === activeNodeId;
    const activePointerColor = isActive
      ? getPointerThemeColor(matchingPointers[0] || "curr", isDark)
      : undefined;

    const posInfo = nodePosMap.get(node.id) ?? {
      x: 40,
      y: 80,
      rank: 0,
      col: 0,
    };

    nodes.push({
      id: node.id,
      type: "linkedListNode",
      position: { x: posInfo.x, y: posInfo.y },
      zIndex: 10,
      data: {
        val: node.value,
        nextId: node.nextId,
        nextVal:
          node.nextId && nodeMap[node.nextId]
            ? nodeMap[node.nextId].value
            : null,
        pointers: matchingPointers,
        isActive,
        activePointerColor,
        isOrphaned: node.isOrphaned,
        invalidValueMessage: node.invalidValueMessage,
      },
    });
  });

  const traversedMap = new Map<string, { pointer: string; color: string }>();
  if (prevFrame?.pointers && frame.pointers) {
    for (const [ptrName, currTarget] of Object.entries(frame.pointers)) {
      const prevTarget = prevFrame.pointers[ptrName];
      if (prevTarget && currTarget && prevTarget !== currTarget) {
        const edgeKey = `${prevTarget}->${currTarget}`;
        traversedMap.set(edgeKey, {
          pointer: ptrName,
          color: getPointerThemeColor(ptrName, isDark),
        });
      }
    }
  }

  if (!isImplicit) {
    const nullPointers = frame.pointers
      ? Object.entries(frame.pointers)
          .filter(([, id]) => id === null)
          .map(([p]) => p)
      : [];

    let nullPointersAssigned = false;
    const terminalNodes = orderedNodes.filter((n) => n.nextId === null);

    terminalNodes.forEach((tail) => {
      const tailPos = nodePosMap.get(tail.id);
      if (!tailPos) return;

      const rightSlotX = tailPos.x + 220;
      const isRightSlotFree = !occupiedX.has(rightSlotX);

      const nullX = isRightSlotFree ? rightSlotX : tailPos.x;
      const nullY = isRightSlotFree ? 80 : 190;
      const isRightmost = isRightSlotFree && !occupiedX.has(rightSlotX + 220);
      const nullNodeId =
        isRightmost && !nodes.some((n) => n.id === "node-null")
          ? "node-null"
          : `node-null-${tail.id}`;

      occupiedX.add(nullX);

      const ptrsForThisNull = !nullPointersAssigned ? nullPointers : [];
      if (ptrsForThisNull.length > 0) {
        nullPointersAssigned = true;
      }

      nodes.push({
        id: nullNodeId,
        type: "linkedListNode",
        position: { x: nullX, y: nullY },
        zIndex: 10,
        data: {
          val: "null",
          pointers: ptrsForThisNull,
          isNull: true,
        },
      });

      edges.push({
        id: `e-${tail.id}-${nullNodeId}`,
        source: tail.id,
        target: nullNodeId,
        sourceHandle: isRightSlotFree ? "source-right" : "source-bottom",
        targetHandle: isRightSlotFree ? "target-left" : "target-top",
        type: "smoothstep",
        pathOptions: { borderRadius: 12, offset: 24 },
        zIndex: 1,
        animated: false,
        style: { stroke: defaultEdgeColor, strokeWidth: 2 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: defaultEdgeColor,
          width: 14,
          height: 14,
        },
      });
    });

    if (!nullPointersAssigned && nullPointers.length > 0) {
      const maxX = orderedNodes.reduce(
        (max, _, idx) => Math.max(max, idx * 220 + 40),
        40,
      );
      const fallbackNullX = maxX + 220;
      nodes.push({
        id: "node-null",
        type: "linkedListNode",
        position: { x: fallbackNullX, y: 80 },
        zIndex: 10,
        data: {
          val: "null",
          pointers: nullPointers,
          isNull: true,
        },
      });
    }
  }

  orderedNodes.forEach((node) => {
    if (!node.nextId) return;

    const sourcePos = nodePosMap.get(node.id);
    const targetPos = nodePosMap.get(node.nextId);
    if (!sourcePos || !targetPos) return;

    const isMutatedEdge = Boolean(
      frame.mutatedEdge &&
      frame.mutatedEdge.sourceId === node.id &&
      (frame.mutatedEdge.property === "next" ||
        frame.mutatedEdge.newTargetId === node.nextId),
    );

    const edgeKey = `${node.id}->${node.nextId}`;
    const traversedInfo = traversedMap.get(edgeKey);

    let edgeClass = "";
    if (isMutatedEdge) {
      edgeClass = "edge-mutated-flash";
    } else if (traversedInfo) {
      edgeClass = "edge-traversed-dash";
    }

    const isOrphanedEdge =
      node.isOrphaned || Boolean(nodeMap[node.nextId]?.isOrphaned);

    if (targetPos.col <= sourcePos.col) {
      const isSelfLoop = targetPos.col === sourcePos.col;
      edges.push({
        id: `e-cycle-${node.id}-${node.nextId}`,
        source: node.id,
        target: node.nextId,
        className: edgeClass || undefined,
        sourceHandle: isSelfLoop ? "source-top" : "source-bottom",
        targetHandle: isSelfLoop ? "target-top" : "target-bottom",
        type: "cycleEdge",
        zIndex: 1,
        animated: isMutatedEdge || Boolean(traversedInfo) || isImplicit,
        style: isMutatedEdge
          ? { stroke: "#10B981", strokeWidth: 3.5 }
          : traversedInfo
            ? {
                stroke: traversedInfo.color,
                strokeWidth: 2.5,
                strokeDasharray: "6 4",
              }
            : isOrphanedEdge
              ? { stroke: "#f59e0b", strokeWidth: 2, strokeDasharray: "4 4" }
              : isImplicit
                ? {
                    stroke: cycleEdgeColor,
                    strokeWidth: 2.5,
                    strokeDasharray: "5 4",
                  }
                : { stroke: cycleEdgeColor, strokeWidth: 2.5 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isMutatedEdge
            ? "#10B981"
            : traversedInfo
              ? traversedInfo.color
              : isOrphanedEdge
                ? "#f59e0b"
                : cycleEdgeColor,
          width: 16,
          height: 16,
        },
      });
    } else {
      edges.push({
        id: `e-${node.id}-${node.nextId}`,
        source: node.id,
        target: node.nextId,
        className: edgeClass || undefined,
        sourceHandle: "source-right",
        targetHandle: "target-left",
        type: "smoothstep",
        pathOptions: { borderRadius: 12, offset: 24 },
        zIndex: 1,
        animated: isMutatedEdge || Boolean(traversedInfo),
        style: isMutatedEdge
          ? { stroke: "#10B981", strokeWidth: 3.5 }
          : traversedInfo
            ? {
                stroke: traversedInfo.color,
                strokeWidth: 2.5,
                strokeDasharray: "6 4",
              }
            : isOrphanedEdge
              ? { stroke: "#f59e0b", strokeWidth: 2, strokeDasharray: "4 4" }
              : isImplicit
                ? { stroke: "#38bdf8", strokeWidth: 2, strokeDasharray: "5 4" }
                : { stroke: defaultEdgeColor, strokeWidth: 2 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isMutatedEdge
            ? "#10B981"
            : traversedInfo
              ? traversedInfo.color
              : isOrphanedEdge
                ? "#f59e0b"
                : isImplicit
                  ? "#38bdf8"
                  : defaultEdgeColor,
          width: 14,
          height: 14,
        },
      });
    }
  });

  return { nodes, edges };
}

/**
 * Primary visualizer entry point.
 * Selects Dynamic-Hierarchical (default) or legacy Contiguous-Tape based on problem config or override.
 */
export function computeFrameGraph(
  frame: Frame | undefined,
  problem?: ProblemDef,
  prevFrame?: Frame,
  layoutModeOverride?: LayoutAlgorithm,
  isDark = true,
): GraphLayoutResult {
  const algorithm =
    layoutModeOverride ??
    problem?.visualizerConfig?.layoutInstruction?.algorithm ??
    "dynamic-hierarchical";

  if (algorithm === "contiguous-tape") {
    return computeContiguousTapeGraph(frame, problem, prevFrame, isDark);
  }

  return computeDynamicHierarchicalGraph(frame, problem, prevFrame, isDark);
}
