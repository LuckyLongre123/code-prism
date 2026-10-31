import { Edge, MarkerType } from '@xyflow/react';
import { Frame, ProblemDef, NodeData } from '@/types';
import {
  CustomFlowNode,
  FlowEdge,
  GraphLayoutResult,
  detectCycleInOrderedList,
  computeNodePositions,
} from './layout';

const POINTER_PALETTE = [
  '#22c55e', // emerald green
  '#FFA116', // amber
  '#3b82f6', // leetcode blue
  '#a855f7', // purple
  '#06b6d4', // cyan
  '#f43f5e', // rose
  '#ec4899', // pink
  '#eab308', // yellow
  '#14b8a6', // teal
  '#8b5cf6', // violet
];

export function getPointerThemeColor(name: string): string {
  const normalized = name.toLowerCase();
  if (normalized === 'head' || normalized === 'curr' || normalized === 'slow' || normalized === 'tortoise') {
    return '#22c55e'; // easy green
  }
  if (normalized === 'fast' || normalized === 'hare') {
    return '#FFA116'; // amber
  }
  if (normalized === 'prev') {
    return '#3b82f6'; // lc-blue
  }
  if (normalized === 'dummy') {
    return '#a855f7'; // purple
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
    const priority = ['fast', 'curr', 'slow', 'head'];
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
 * Determines the canonical linear ordering of linked list nodes.
 * Pins nodes to their stable horizontal positions even when pointers
 * are temporarily severed or reversed during recursive/iterative execution.
 */
export function getCanonicalNodeOrder(
  nodeMap: Record<string, NodeData>,
  headId?: string | null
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
        // Prepended before a known node (e.g. dummy -> node_0)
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
  let currId: string | null | undefined = headId && nodeMap[headId] ? headId : allNodes[0]?.id;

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

/**
 * Computes React Flow nodes and edges in O(1) from an immutable Frame snapshot.
 * Preserves horizontal linked-list arrangement, maps pointers to node badges,
 * highlights active nodes, and routes cyclic back-edges.
 */
export function computeFrameGraph(
  frame: Frame | undefined,
  problem?: ProblemDef,
  prevFrame?: Frame
): GraphLayoutResult {
  if (!frame) {
    return { nodes: [], edges: [] };
  }

  const isImplicit =
    problem?.category === 'Implicit Linked Lists' ||
    problem?.visualizerType === 'implicit-array';

  const nodeMap = frame.nodes || {};
  const nodeKeys = Object.keys(nodeMap);

  // Fallback for empty list (head is null)
  if (nodeKeys.length === 0) {
    if (!isImplicit && frame.pointers && 'head' in frame.pointers) {
      const nullPointers = Object.entries(frame.pointers)
        .filter(([, id]) => id === null)
        .map(([p]) => p);

      return {
        nodes: [
          {
            id: 'node-null',
            type: 'linkedListNode',
            position: { x: 40, y: 80 },
            data: {
              val: 'null',
              pointers: nullPointers.length > 0 ? nullPointers : ['head'],
              isNull: true,
            },
          },
        ],
        edges: [],
      };
    }
    return { nodes: [], edges: [] };
  }

  // 1. Order all nodes in a strictly linear horizontal sequence (rankdir: 'LR')
  const orderedNodes = getCanonicalNodeOrder(nodeMap, frame.pointers?.head);

  // 2. Assign horizontal coordinates pinned strictly to y = 80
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
    nodePosMap.set(node.id, {
      x,
      y,
      rank: 0,
      col: colIdx,
    });
    occupiedX.add(x);
  });

  const activeNodeId = getActiveNodeId(frame);
  const nodes: CustomFlowNode[] = [];
  const edges: FlowEdge[] = [];

  // 3. Build custom React Flow nodes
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
      ? getPointerThemeColor(matchingPointers[0] || 'curr')
      : undefined;

    const posInfo = nodePosMap.get(node.id) ?? { x: 40, y: 80, rank: 0, col: 0 };

    nodes.push({
      id: node.id,
      type: 'linkedListNode',
      position: { x: posInfo.x, y: posInfo.y },
      zIndex: 10,
      data: {
        val: node.value,
        nextId: node.nextId,
        nextVal: node.nextId && nodeMap[node.nextId] ? nodeMap[node.nextId].value : null,
        pointers: matchingPointers,
        isActive,
        activePointerColor,
        isOrphaned: node.isOrphaned,
        invalidValueMessage: node.invalidValueMessage,
      },
    });
  });

  // Traversed edge detection: check if any pointer moved from node A to node B between prevFrame and frame
  const traversedMap = new Map<string, { pointer: string; color: string }>();
  if (prevFrame?.pointers && frame.pointers) {
    for (const [ptrName, currTarget] of Object.entries(frame.pointers)) {
      const prevTarget = prevFrame.pointers[ptrName];
      if (prevTarget && currTarget && prevTarget !== currTarget) {
        const edgeKey = `${prevTarget}->${currTarget}`;
        traversedMap.set(edgeKey, {
          pointer: ptrName,
          color: getPointerThemeColor(ptrName),
        });
      }
    }
  }

  // 4. Connect explicit null nodes for terminal nodes with nextId === null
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

      // If the right slot is free, place null node horizontally to the right at (tail.x + 220, 80)
      // If the right slot is occupied (e.g. intermediate node whose next was set to null during reversal),
      // place null node directly below at (tail.x, 190) with downward edge to prevent overlap
      const nullX = isRightSlotFree ? rightSlotX : tailPos.x;
      const nullY = isRightSlotFree ? 80 : 190;
      const isRightmost = isRightSlotFree && !occupiedX.has(rightSlotX + 220);
      const nullNodeId =
        isRightmost && !nodes.some((n) => n.id === 'node-null')
          ? 'node-null'
          : `node-null-${tail.id}`;

      occupiedX.add(nullX);

      const ptrsForThisNull = !nullPointersAssigned ? nullPointers : [];
      if (ptrsForThisNull.length > 0) {
        nullPointersAssigned = true;
      }

      nodes.push({
        id: nullNodeId,
        type: 'linkedListNode',
        position: { x: nullX, y: nullY },
        zIndex: 10,
        data: {
          val: 'null',
          pointers: ptrsForThisNull,
          isNull: true,
        },
      });

      edges.push({
        id: `e-${tail.id}-${nullNodeId}`,
        source: tail.id,
        target: nullNodeId,
        sourceHandle: isRightSlotFree ? 'source-right' : 'source-bottom',
        targetHandle: isRightSlotFree ? 'target-left' : 'target-top',
        type: 'smoothstep',
        pathOptions: { borderRadius: 12, offset: 24 },
        zIndex: 1,
        animated: false,
        style: { stroke: '#8A8A8A', strokeWidth: 2 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#8A8A8A',
          width: 14,
          height: 14,
        },
      });
    });

    if (!nullPointersAssigned && nullPointers.length > 0) {
      const maxX = orderedNodes.reduce((max, _, idx) => Math.max(max, idx * 220 + 40), 40);
      const fallbackNullX = maxX + 220;
      nodes.push({
        id: 'node-null',
        type: 'linkedListNode',
        position: { x: fallbackNullX, y: 80 },
        zIndex: 10,
        data: {
          val: 'null',
          pointers: nullPointers,
          isNull: true,
        },
      });
    }
  }

  // 5. Build intra-chain forward edges and cycle/reversed back-edges
  orderedNodes.forEach((node) => {
    if (!node.nextId) return;

    const sourcePos = nodePosMap.get(node.id);
    const targetPos = nodePosMap.get(node.nextId);
    if (!sourcePos || !targetPos) return;

    const isMutatedEdge = Boolean(
      frame.mutatedEdge &&
        frame.mutatedEdge.sourceId === node.id &&
        (frame.mutatedEdge.property === 'next' ||
          frame.mutatedEdge.newTargetId === node.nextId)
    );

    const edgeKey = `${node.id}->${node.nextId}`;
    const traversedInfo = traversedMap.get(edgeKey);

    let edgeClass = '';
    if (isMutatedEdge) {
      edgeClass = 'edge-mutated-flash';
    } else if (traversedInfo) {
      edgeClass = 'edge-traversed-dash';
    }

    const isOrphanedEdge = node.isOrphaned || Boolean(nodeMap[node.nextId]?.isOrphaned);

    if (targetPos.col <= sourcePos.col) {
      // Cycle back-edge or reversed pointer edge (pointing leftward or self-loop)
      const isSelfLoop = targetPos.col === sourcePos.col;
      edges.push({
        id: `e-cycle-${node.id}-${node.nextId}`,
        source: node.id,
        target: node.nextId,
        className: edgeClass || undefined,
        sourceHandle: isSelfLoop ? 'source-top' : 'source-bottom',
        targetHandle: isSelfLoop ? 'target-top' : 'target-bottom',
        type: 'cycleEdge',
        zIndex: 1,
        animated: isMutatedEdge || Boolean(traversedInfo) || isImplicit,
        style: isMutatedEdge
          ? { stroke: '#10B981', strokeWidth: 3.5 }
          : traversedInfo
          ? { stroke: traversedInfo.color, strokeWidth: 2.5, strokeDasharray: '6 4' }
          : isOrphanedEdge
          ? { stroke: '#f59e0b', strokeWidth: 2, strokeDasharray: '4 4' }
          : isImplicit
          ? { stroke: '#FFA116', strokeWidth: 2.5, strokeDasharray: '5 4' }
          : { stroke: '#FFA116', strokeWidth: 2.5 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isMutatedEdge
            ? '#10B981'
            : traversedInfo
            ? traversedInfo.color
            : isOrphanedEdge
            ? '#f59e0b'
            : '#FFA116',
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
        sourceHandle: 'source-right',
        targetHandle: 'target-left',
        type: 'smoothstep',
        pathOptions: { borderRadius: 12, offset: 24 },
        zIndex: 1,
        animated: isMutatedEdge || Boolean(traversedInfo),
        style: isMutatedEdge
          ? { stroke: '#10B981', strokeWidth: 3.5 }
          : traversedInfo
          ? { stroke: traversedInfo.color, strokeWidth: 2.5, strokeDasharray: '6 4' }
          : isOrphanedEdge
          ? { stroke: '#f59e0b', strokeWidth: 2, strokeDasharray: '4 4' }
          : isImplicit
          ? { stroke: '#38bdf8', strokeWidth: 2, strokeDasharray: '5 4' }
          : { stroke: '#8A8A8A', strokeWidth: 2 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isMutatedEdge
            ? '#10B981'
            : traversedInfo
            ? traversedInfo.color
            : isOrphanedEdge
            ? '#f59e0b'
            : isImplicit
            ? '#38bdf8'
            : '#8A8A8A',
          width: 14,
          height: 14,
        },
      });
    }
  });

  return { nodes, edges };
}

