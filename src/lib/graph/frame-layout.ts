import { Edge, MarkerType } from '@xyflow/react';
import { Frame, ProblemDef, NodeData } from '@/types';
import {
  CustomFlowNode,
  GraphLayoutResult,
  detectCycleInOrderedList,
  computeNodePositions,
} from './layout';

export function getPointerThemeColor(name: string): string {
  const normalized = name.toLowerCase();
  if (normalized === 'head' || normalized === 'curr' || normalized === 'slow') {
    return '#22c55e'; // easy green
  }
  if (normalized === 'fast') {
    return '#FFA116'; // amber
  }
  if (normalized === 'prev') {
    return '#3b82f6'; // lc-blue
  }
  return '#22c55e';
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

  // 1. Order nodes starting from head traversal if possible
  const orderedNodes: NodeData[] = [];
  const visitedSet = new Set<string>();

  const headId = frame.pointers?.head;
  const startId = headId && nodeMap[headId] ? headId : nodeKeys[0];

  let currId: string | null = startId;
  while (currId && nodeMap[currId] && !visitedSet.has(currId)) {
    visitedSet.add(currId);
    orderedNodes.push(nodeMap[currId]);
    currId = nodeMap[currId].nextId;
  }

  // Append remaining disconnected or auxiliary nodes
  for (const key of nodeKeys) {
    if (!visitedSet.has(key)) {
      visitedSet.add(key);
      orderedNodes.push(nodeMap[key]);
    }
  }

  const reachableNodes: NodeData[] = [];
  const orphanedNodes: NodeData[] = [];

  orderedNodes.forEach((node) => {
    if (node.isOrphaned) {
      orphanedNodes.push(node);
    } else {
      reachableNodes.push(node);
    }
  });

  const nodeIndexMap = new Map<string, number>();
  orderedNodes.forEach((node, idx) => {
    nodeIndexMap.set(node.id, idx);
  });

  const reachableIndexMap = new Map<string, number>();
  reachableNodes.forEach((node, idx) => {
    reachableIndexMap.set(node.id, idx);
  });

  const cycleInfo = detectCycleInOrderedList(reachableNodes, reachableIndexMap);
  const reachablePositions = computeNodePositions(reachableNodes.length, cycleInfo, 150);

  const activeNodeId = getActiveNodeId(frame);
  const nodes: CustomFlowNode[] = [];
  const edges: Edge[] = [];
  let hasNullTerminal = false;

  // 2. Build custom React Flow nodes for reachable nodes (y = 80 or cycle ring)
  reachableNodes.forEach((node, idx) => {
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

    const pos = reachablePositions[idx] ?? { x: idx * 150 + 40, y: 80 };

    nodes.push({
      id: node.id,
      type: 'linkedListNode',
      position: pos,
      data: {
        val: node.value,
        nextId: node.nextId,
        nextVal: node.nextId && nodeMap[node.nextId] ? nodeMap[node.nextId].value : null,
        pointers: matchingPointers,
        isActive,
        activePointerColor,
        isOrphaned: false,
        invalidValueMessage: node.invalidValueMessage,
      },
    });

    if (node.nextId === null) {
      hasNullTerminal = true;
    }
  });

  // 3. Build custom React Flow nodes for orphaned nodes in dedicated swimlane (y = 260)
  orphanedNodes.forEach((node, idx) => {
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

    const pos = { x: idx * 150 + 40, y: 260 };

    nodes.push({
      id: node.id,
      type: 'linkedListNode',
      position: pos,
      data: {
        val: node.value,
        nextId: node.nextId,
        nextVal: node.nextId && nodeMap[node.nextId] ? nodeMap[node.nextId].value : null,
        pointers: matchingPointers,
        isActive,
        activePointerColor,
        isOrphaned: true,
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

  // 4. Build edges & handle cycle detection + mutatedEdge flash + traversed dash animation
  orderedNodes.forEach((node) => {
    const isMutatedEdge = Boolean(
      frame.mutatedEdge &&
        frame.mutatedEdge.sourceId === node.id &&
        (frame.mutatedEdge.property === 'next' ||
          frame.mutatedEdge.newTargetId === node.nextId)
    );

    if (!node.nextId) {
      if (!isImplicit && !node.isOrphaned) {
        // Connects to null node for standard explicit linked lists
        edges.push({
          id: `e-${node.id}-null`,
          source: node.id,
          target: 'node-null',
          sourceHandle: 'source-right',
          targetHandle: 'target-left',
          type: 'smoothstep',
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
      return;
    }

    const targetIndex = nodeIndexMap.get(node.nextId);
    const sourceIndex = nodeIndexMap.get(node.id)!;

    const edgeKey = `${node.id}->${node.nextId}`;
    const traversedInfo = traversedMap.get(edgeKey);

    let edgeClass = '';
    if (isMutatedEdge) {
      edgeClass = 'edge-mutated-flash';
    } else if (traversedInfo) {
      edgeClass = 'edge-traversed-dash';
    }

    if (targetIndex !== undefined && targetIndex <= sourceIndex) {
      // Cycle back-edge
      const isSelfLoop = targetIndex === sourceIndex;
      const isTwoNodeCycle = sourceIndex - targetIndex + 1 === 2;
      edges.push({
        id: `e-cycle-${node.id}-${node.nextId}`,
        source: node.id,
        target: node.nextId,
        className: edgeClass || undefined,
        sourceHandle: isSelfLoop
          ? 'source-top'
          : isTwoNodeCycle
          ? 'source-left'
          : 'source-top',
        targetHandle: isSelfLoop
          ? 'target-top'
          : isTwoNodeCycle
          ? 'target-left'
          : 'target-left',
        type: 'cycleEdge',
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
    } else if (targetIndex !== undefined) {
      // Linear forward edge
      edges.push({
        id: `e-${node.id}-${node.nextId}`,
        source: node.id,
        target: node.nextId,
        className: edgeClass || undefined,
        sourceHandle: 'source-right',
        targetHandle: 'target-left',
        type: 'smoothstep',
        animated: isMutatedEdge || Boolean(traversedInfo),
        style: isMutatedEdge
          ? { stroke: '#10B981', strokeWidth: 3.5 }
          : traversedInfo
          ? { stroke: traversedInfo.color, strokeWidth: 2.5, strokeDasharray: '6 4' }
          : isImplicit
          ? { stroke: '#38bdf8', strokeWidth: 2, strokeDasharray: '5 4' }
          : node.isOrphaned
          ? { stroke: '#f59e0b', strokeWidth: 2, strokeDasharray: '4 4' }
          : { stroke: '#8A8A8A', strokeWidth: 2 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isMutatedEdge
            ? '#10B981'
            : traversedInfo
            ? traversedInfo.color
            : isImplicit
            ? '#38bdf8'
            : node.isOrphaned
            ? '#f59e0b'
            : '#8A8A8A',
          width: 14,
          height: 14,
        },
      });
    }
  });

  // 4. If list has a null terminal (and is not an implicit sequence), add explicit null node
  if (hasNullTerminal && !isImplicit) {
    const nullPointers = frame.pointers
      ? Object.entries(frame.pointers)
          .filter(([, id]) => id === null)
          .map(([p]) => p)
      : [];

    nodes.push({
      id: 'node-null',
      type: 'linkedListNode',
      position: { x: orderedNodes.length * 150 + 40, y: 80 },
      data: {
        val: 'null',
        pointers: nullPointers,
        isNull: true,
      },
    });
  }

  return { nodes, edges };
}
