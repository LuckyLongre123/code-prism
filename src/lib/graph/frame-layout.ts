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

  // 1. Separate reachable nodes from truly orphaned nodes
  const reachableNodes: NodeData[] = [];
  const orphanedNodes: NodeData[] = [];

  for (const id of nodeKeys) {
    const node = nodeMap[id];
    if (node.isOrphaned) {
      orphanedNodes.push(node);
    } else {
      reachableNodes.push(node);
    }
  }

  const reachableMap = new Map<string, NodeData>();
  for (const n of reachableNodes) {
    reachableMap.set(n.id, n);
  }

  // Calculate in-degree of every reachable node from within reachableNodes
  const inDegreeMap = new Map<string, number>();
  for (const n of reachableNodes) {
    inDegreeMap.set(n.id, 0);
  }
  for (const n of reachableNodes) {
    if (n.nextId && reachableMap.has(n.nextId)) {
      inDegreeMap.set(n.nextId, (inDegreeMap.get(n.nextId) || 0) + 1);
    }
  }

  // 2. Discover chain roots in priority order:
  // - Problem head
  // - In-degree 0 nodes pointed to by active pointers
  // - Other active pointer targets
  // - Any in-degree 0 nodes
  // - Remaining reachable nodes
  const candidateRoots: string[] = [];
  const addedRoots = new Set<string>();

  const maybeAddRoot = (id: string | null | undefined) => {
    if (id && reachableMap.has(id) && !addedRoots.has(id)) {
      addedRoots.add(id);
      candidateRoots.push(id);
    }
  };

  if (frame.pointers?.head) {
    maybeAddRoot(frame.pointers.head);
  }

  if (frame.pointers) {
    const sortedPtrs = Object.entries(frame.pointers).sort(([a], [b]) => a.localeCompare(b));
    for (const [, targetId] of sortedPtrs) {
      if (targetId && inDegreeMap.get(targetId) === 0) {
        maybeAddRoot(targetId);
      }
    }
    for (const [, targetId] of sortedPtrs) {
      maybeAddRoot(targetId);
    }
  }

  for (const n of reachableNodes) {
    if (inDegreeMap.get(n.id) === 0) {
      maybeAddRoot(n.id);
    }
  }

  for (const n of reachableNodes) {
    maybeAddRoot(n.id);
  }

  // 3. Decompose reachable nodes into parallel horizontal chains
  const chains: NodeData[][] = [];
  const visitedInChains = new Set<string>();

  for (const rootId of candidateRoots) {
    if (visitedInChains.has(rootId)) continue;

    const chain: NodeData[] = [];
    let curr: NodeData | null = reachableMap.get(rootId) || null;

    while (curr && !visitedInChains.has(curr.id)) {
      visitedInChains.add(curr.id);
      chain.push(curr);

      const nextId: string | null = curr.nextId;
      if (nextId && reachableMap.has(nextId)) {
        if (visitedInChains.has(nextId)) {
          // Connected to an already placed node or loop closure
          break;
        }
        curr = reachableMap.get(nextId)!;
      } else {
        break;
      }
    }

    if (chain.length > 0) {
      chains.push(chain);
    }
  }

  for (const n of reachableNodes) {
    if (!visitedInChains.has(n.id)) {
      visitedInChains.add(n.id);
      chains.push([n]);
    }
  }

  // Assign 2D grid coordinates (rank = row, col = column)
  interface NodePosInfo {
    x: number;
    y: number;
    rank: number;
    col: number;
  }
  const nodePosMap = new Map<string, NodePosInfo>();

  chains.forEach((chain, rankIdx) => {
    const rankY = 80 + rankIdx * 210;
    chain.forEach((node, colIdx) => {
      nodePosMap.set(node.id, {
        x: colIdx * 220 + 40,
        y: rankY,
        rank: rankIdx,
        col: colIdx,
      });
    });
  });

  const maxRankY = chains.length > 0 ? 80 + (chains.length - 1) * 210 : 80;
  const orphanY = Math.max(300, maxRankY + 210);

  orphanedNodes.forEach((node, idx) => {
    nodePosMap.set(node.id, {
      x: idx * 220 + 40,
      y: orphanY,
      rank: -1,
      col: idx,
    });
  });

  const activeNodeId = getActiveNodeId(frame);
  const nodes: CustomFlowNode[] = [];
  const edges: FlowEdge[] = [];

  const orderedNodes: NodeData[] = [];
  chains.forEach((c) => orderedNodes.push(...c));
  orderedNodes.push(...orphanedNodes);

  // 4. Build custom React Flow nodes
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

  // 5. Connect explicit null nodes for each chain ending in nextId === null
  if (!isImplicit) {
    const nullPointers = frame.pointers
      ? Object.entries(frame.pointers)
          .filter(([, id]) => id === null)
          .map(([p]) => p)
      : [];

    let nullPointersAssigned = false;

    chains.forEach((chain, rankIdx) => {
      const tail = chain[chain.length - 1];
      if (tail && tail.nextId === null) {
        const nullNodeId = rankIdx === 0 ? 'node-null' : `node-null-${rankIdx}`;
        const nullX = chain.length * 220 + 40;
        const nullY = 80 + rankIdx * 210;

        const ptrsForThisNull = !nullPointersAssigned ? nullPointers : [];
        nullPointersAssigned = true;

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
          sourceHandle: 'source-right',
          targetHandle: 'target-left',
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
      }
    });

    if (!nullPointersAssigned && nullPointers.length > 0) {
      const maxCol = chains.reduce((acc, c) => Math.max(acc, c.length), 1);
      nodes.push({
        id: 'node-null',
        type: 'linkedListNode',
        position: { x: maxCol * 220 + 40, y: 80 },
        zIndex: 10,
        data: {
          val: 'null',
          pointers: nullPointers,
          isNull: true,
        },
      });
    }
  }

  // 6. Build intra-chain, cross-chain, and cycle edges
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

    const isIntraChain = sourcePos.rank >= 0 && targetPos.rank === sourcePos.rank;
    const isOrphanedEdge = node.isOrphaned || Boolean(nodeMap[node.nextId]?.isOrphaned);

    if (isIntraChain && !isOrphanedEdge) {
      if (targetPos.col <= sourcePos.col) {
        // Cycle back-edge within the same chain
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
          animated: true,
          style: isMutatedEdge
            ? { stroke: '#10B981', strokeWidth: 3.5 }
            : traversedInfo
            ? { stroke: traversedInfo.color, strokeWidth: 2.5, strokeDasharray: '6 4' }
            : isImplicit
            ? { stroke: '#FFA116', strokeWidth: 2.5, strokeDasharray: '5 4' }
            : { stroke: '#FFA116', strokeWidth: 2.5 },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: isMutatedEdge
              ? '#10B981'
              : traversedInfo
              ? traversedInfo.color
              : '#FFA116',
            width: 16,
            height: 16,
          },
        });
      } else {
        // Linear forward edge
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
            : isImplicit
            ? { stroke: '#38bdf8', strokeWidth: 2, strokeDasharray: '5 4' }
            : { stroke: '#8A8A8A', strokeWidth: 2 },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: isMutatedEdge
              ? '#10B981'
              : traversedInfo
              ? traversedInfo.color
              : isImplicit
              ? '#38bdf8'
              : '#8A8A8A',
            width: 14,
            height: 14,
          },
        });
      }
    } else if (!isOrphanedEdge) {
      // Cross-chain edge connecting parallel ranks
      let sourceHandle = 'source-right';
      let targetHandle = 'target-left';

      if (sourcePos.rank > targetPos.rank) {
        // Source in lower rank (e.g. Rank 1), target in upper rank (e.g. Rank 0)
        sourceHandle = targetPos.col >= sourcePos.col ? 'source-right' : 'source-top';
        targetHandle = 'target-bottom';
      } else {
        // Source in upper rank, target in lower rank
        sourceHandle = targetPos.col >= sourcePos.col ? 'source-right' : 'source-bottom';
        targetHandle = 'target-top';
      }

      edges.push({
        id: `e-cross-${node.id}-${node.nextId}`,
        source: node.id,
        target: node.nextId,
        className: edgeClass || undefined,
        sourceHandle,
        targetHandle,
        type: 'smoothstep',
        pathOptions: { borderRadius: 12, offset: 24 },
        zIndex: 1,
        animated: isMutatedEdge || Boolean(traversedInfo),
        style: isMutatedEdge
          ? { stroke: '#10B981', strokeWidth: 3.5 }
          : traversedInfo
          ? { stroke: traversedInfo.color, strokeWidth: 2.5, strokeDasharray: '6 4' }
          : isImplicit
          ? { stroke: '#38bdf8', strokeWidth: 2, strokeDasharray: '5 4' }
          : { stroke: '#8A8A8A', strokeWidth: 2 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isMutatedEdge
            ? '#10B981'
            : traversedInfo
            ? traversedInfo.color
            : isImplicit
            ? '#38bdf8'
            : '#8A8A8A',
          width: 14,
          height: 14,
        },
      });
    } else {
      // Orphaned edge
      edges.push({
        id: `e-orphan-${node.id}-${node.nextId}`,
        source: node.id,
        target: node.nextId,
        className: edgeClass || undefined,
        sourceHandle: 'source-right',
        targetHandle: 'target-left',
        type: 'smoothstep',
        pathOptions: { borderRadius: 12, offset: 24 },
        zIndex: 1,
        animated: isMutatedEdge || Boolean(traversedInfo),
        style: { stroke: '#f59e0b', strokeWidth: 2, strokeDasharray: '4 4' },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#f59e0b',
          width: 14,
          height: 14,
        },
      });
    }
  });

  return { nodes, edges };
}

