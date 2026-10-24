import { Node, Edge, MarkerType } from '@xyflow/react';
import { ProblemDef, TestCase, ListNode } from '@/types';

export const MAX_VISUALIZED_NODES = 20;

export interface LinkedListNodeData extends Record<string, unknown> {
  val: number | string;
  pointers: string[];
  isNull?: boolean;
  isActive?: boolean;
  activePointerColor?: string;
  isOrphaned?: boolean;
  invalidValueMessage?: string;
}

export type CustomFlowNode = Node<LinkedListNodeData, 'linkedListNode'>;

export interface GraphLayoutResult {
  nodes: CustomFlowNode[];
  edges: Edge[];
  truncated?: boolean;
}

export interface CycleGeometry {
  hasCycle: boolean;
  leadInCount: number;
  cycleCount: number;
  cycleStartIndex: number;
  cycleEndIndex: number;
}

export function detectCycleInOrderedList(
  orderedNodes: { id: string; nextId: string | null }[],
  nodeIndexMap: Map<string, number>
): CycleGeometry {
  for (let sourceIndex = 0; sourceIndex < orderedNodes.length; sourceIndex++) {
    const nextId = orderedNodes[sourceIndex].nextId;
    if (!nextId) continue;
    const targetIndex = nodeIndexMap.get(nextId);
    if (targetIndex !== undefined && targetIndex <= sourceIndex) {
      return {
        hasCycle: true,
        leadInCount: targetIndex,
        cycleCount: sourceIndex - targetIndex + 1,
        cycleStartIndex: targetIndex,
        cycleEndIndex: sourceIndex,
      };
    }
  }
  return {
    hasCycle: false,
    leadInCount: orderedNodes.length,
    cycleCount: 0,
    cycleStartIndex: -1,
    cycleEndIndex: -1,
  };
}

export function computeNodePositions(
  nodeCount: number,
  cycleInfo: CycleGeometry,
  horizontalSpacing = 180
): { x: number; y: number }[] {
  const positions: { x: number; y: number }[] = [];

  if (!cycleInfo.hasCycle || cycleInfo.cycleCount <= 1) {
    for (let i = 0; i < nodeCount; i++) {
      positions.push({ x: i * horizontalSpacing + 40, y: 80 });
    }
    return positions;
  }

  const { leadInCount, cycleCount } = cycleInfo;

  // 1. Linear lead-in nodes
  for (let i = 0; i < leadInCount; i++) {
    positions.push({ x: i * horizontalSpacing + 40, y: 80 });
  }

  const xLastLead = leadInCount > 0 ? (leadInCount - 1) * horizontalSpacing + 40 : 40;

  if (cycleCount === 2) {
    // 2-node cycle: vertical stack (D-11)
    const entryX = leadInCount > 0 ? xLastLead + horizontalSpacing : 40;
    positions.push({ x: entryX, y: 80 });
    positions.push({ x: entryX, y: 200 });
  } else {
    // K >= 3: 2D circular arrangement (VIZ-03, D-09, D-12) with spacious radius and clearance
    const R = Math.max(120, Math.round((cycleCount * 130) / (2 * Math.PI)));
    const cx = leadInCount > 0 ? Math.max(xLastLead + horizontalSpacing, xLastLead + R + 90) : 40 + R;
    const cy = 80 + R;

    for (let j = 0; j < cycleCount; j++) {
      const theta = -Math.PI / 2 + j * ((2 * Math.PI) / cycleCount);
      const x = Math.round(cx + R * Math.cos(theta));
      const y = Math.round(cy + R * Math.sin(theta));
      positions.push({ x, y });
    }
  }

  // Any remaining disconnected nodes after cycle
  const remainingStartIndex = leadInCount + cycleCount;
  const lastX = positions.length > 0 ? Math.max(...positions.map((p) => p.x)) : 40;
  for (let i = remainingStartIndex; i < nodeCount; i++) {
    positions.push({ x: lastX + (i - remainingStartIndex + 1) * horizontalSpacing, y: 80 });
  }

  return positions;
}

/**
 * Computes React Flow nodes and edges for the initial state of a problem's test case.
 * - Spacing: 120px horizontal offset per node
 * - Pointers: In the initial state, 'head' points to the first node
 * - Cycles: Detects back-edges to cycle entry node and colors them distinctly (#FFA116)
 * - Tail: Connects tail node to an explicit 'null' node if there is no cycle
 * - Node Limit: Enforces a hard limit of 20 nodes. If a valid testcase exceeds 20 nodes,
 *   only the first 20 nodes are rendered and truncated is set to true.
 */
export function computeInitialGraph(
  problem: ProblemDef,
  testCase?: TestCase
): GraphLayoutResult {
  const activeTestCase = testCase ?? problem.testCases[0];
  if (!activeTestCase) {
    return { nodes: [], edges: [], truncated: false };
  }

  let problemInput;
  try {
    problemInput = problem.buildInput(activeTestCase.input);
  } catch (err) {
    console.error('Failed to build graph input from testcase:', err);
    return { nodes: [], edges: [], truncated: false };
  }

  if (!problemInput) {
    return { nodes: [], edges: [], truncated: false };
  }

  // 1. Explicit Linked List handling
  if (problemInput.type === 'explicit') {
    const head = problemInput.head;
    if (!head) {
      return {
        nodes: [
          {
            id: 'node-null',
            type: 'linkedListNode',
            position: { x: 40, y: 80 },
            data: {
              val: 'null',
              pointers: ['head'],
              isNull: true,
            },
          },
        ],
        edges: [],
        truncated: false,
      };
    }

    const nodes: CustomFlowNode[] = [];
    const edges: Edge[] = [];
    const visited = new Map<ListNode, number>();

    let curr: ListNode | null = head;
    let idx = 0;
    let hasCycle = false;
    let isTruncated = false;
    let cycleSourceIdx = -1;
    let cycleTargetIdx = -1;

    while (curr) {
      if (idx >= MAX_VISUALIZED_NODES) {
        isTruncated = true;
        break;
      }

      // Check if we've encountered a cycle link
      if (visited.has(curr)) {
        hasCycle = true;
        cycleTargetIdx = visited.get(curr)!;
        cycleSourceIdx = idx - 1;
        break;
      }

      visited.set(curr, idx);

      const nodeId = `node-${idx}`;
      nodes.push({
        id: nodeId,
        type: 'linkedListNode',
        position: { x: idx * 180 + 40, y: 80 },
        data: {
          val: curr.val,
          pointers: idx === 0 ? ['head'] : [],
        },
      });

      curr = curr.next;
      idx++;
    }

    // Apply circular cycle layout positions if a cycle was detected
    if (hasCycle) {
      const cycleInfo: CycleGeometry = {
        hasCycle: true,
        leadInCount: cycleTargetIdx,
        cycleCount: cycleSourceIdx - cycleTargetIdx + 1,
        cycleStartIndex: cycleTargetIdx,
        cycleEndIndex: cycleSourceIdx,
      };
      const positions = computeNodePositions(nodes.length, cycleInfo, 180);
      nodes.forEach((node, i) => {
        if (positions[i]) {
          node.position = positions[i];
        }
      });
    }

    // Build forward sequential edges
    for (let i = 1; i < nodes.length; i++) {
      edges.push({
        id: `e-${i - 1}-${i}`,
        source: `node-${i - 1}`,
        target: `node-${i}`,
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

    // Build cycle back-edge if cycle exists
    if (hasCycle) {
      const isSelfLoop = cycleTargetIdx === cycleSourceIdx;
      const isTwoNodeCycle = cycleSourceIdx - cycleTargetIdx + 1 === 2;

      edges.push({
        id: `e-cycle-${cycleSourceIdx}-${cycleTargetIdx}`,
        source: `node-${cycleSourceIdx}`,
        target: `node-${cycleTargetIdx}`,
        sourceHandle: isSelfLoop ? 'source-top' : isTwoNodeCycle ? 'source-left' : 'source-top',
        targetHandle: isSelfLoop ? 'target-top' : isTwoNodeCycle ? 'target-left' : 'target-top',
        type: 'cycleEdge',
        animated: true,
        style: { stroke: '#FFA116', strokeWidth: 2.5 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#FFA116',
          width: 16,
          height: 16,
        },
      });
    }

    // If list does not cycle and wasn't truncated prematurely, connect tail to explicit 'null' node
    if (!hasCycle && !isTruncated && nodes.length > 0) {
      const nullNodeId = 'node-null';
      nodes.push({
        id: nullNodeId,
        type: 'linkedListNode',
        position: { x: nodes.length * 180 + 40, y: 80 },
        data: {
          val: 'null',
          pointers: [],
          isNull: true,
        },
      });

      edges.push({
        id: `e-${nodes.length - 2}-null`,
        source: `node-${nodes.length - 2}`,
        target: nullNodeId,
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

    return { nodes, edges, truncated: isTruncated };
  }

  // 2. Implicit Linked List handling (Happy Number sequence or Find Duplicate array)
  if (problemInput.type === 'implicit') {
    const nodes: CustomFlowNode[] = [];
    const edges: Edge[] = [];

    // Branch A: Array-backed implicit graph (Find the Duplicate Number, D-02, D-03)
    if (Array.isArray(problemInput.initialValue)) {
      const nums = problemInput.initialValue as number[];
      const isTruncated = nums.length > MAX_VISUALIZED_NODES;
      const count = Math.min(nums.length, MAX_VISUALIZED_NODES);

      // Follow cycle path starting from index 0
      const orderedIndices: number[] = [];
      const visitedIndices = new Map<number, number>();
      let curr = 0;
      let cycleStartIndex = -1;
      let cycleEndIndex = -1;

      while (curr < count && !visitedIndices.has(curr) && orderedIndices.length < count) {
        visitedIndices.set(curr, orderedIndices.length);
        orderedIndices.push(curr);
        const nextIdx = nums[curr];
        if (typeof nextIdx === 'number' && nextIdx >= 0 && nextIdx < count) {
          if (visitedIndices.has(nextIdx)) {
            cycleStartIndex = visitedIndices.get(nextIdx)!;
            cycleEndIndex = orderedIndices.length - 1;
            break;
          }
          curr = nextIdx;
        } else {
          break;
        }
      }

      // Append any unvisited indices
      for (let i = 0; i < count; i++) {
        if (!visitedIndices.has(i)) {
          orderedIndices.push(i);
        }
      }

      const cycleInfo: CycleGeometry = cycleStartIndex >= 0 ? {
        hasCycle: true,
        leadInCount: cycleStartIndex,
        cycleCount: cycleEndIndex - cycleStartIndex + 1,
        cycleStartIndex,
        cycleEndIndex,
      } : {
        hasCycle: false,
        leadInCount: orderedIndices.length,
        cycleCount: 0,
        cycleStartIndex: -1,
        cycleEndIndex: -1,
      };

      const positions = computeNodePositions(orderedIndices.length, cycleInfo, 180);

      orderedIndices.forEach((idx, i) => {
        nodes.push({
          id: `node-${idx}`,
          type: 'linkedListNode',
          position: positions[i] ?? { x: i * 180 + 40, y: 80 },
          data: {
            val: nums[idx],
            pointers: idx === 0 ? ['head'] : [],
          },
        });
      });

      // Construct edges: each node idx points to nums[idx]
      orderedIndices.forEach((idx) => {
        const targetIdx = nums[idx];
        if (typeof targetIdx === 'number' && targetIdx >= 0 && targetIdx < count) {
          const isCycleEdge = cycleStartIndex >= 0 && idx === orderedIndices[cycleEndIndex] && targetIdx === orderedIndices[cycleStartIndex];
          if (isCycleEdge) {
            const isSelfLoop = cycleStartIndex === cycleEndIndex;
            const isTwoNode = cycleEndIndex - cycleStartIndex + 1 === 2;
            edges.push({
              id: `e-cycle-${idx}-${targetIdx}`,
              source: `node-${idx}`,
              target: `node-${targetIdx}`,
              sourceHandle: isSelfLoop ? 'source-top' : isTwoNode ? 'source-left' : 'source-top',
              targetHandle: isSelfLoop ? 'target-top' : isTwoNode ? 'target-left' : 'target-left',
              type: 'cycleEdge',
              animated: true,
              style: { stroke: '#FFA116', strokeWidth: 2.5, strokeDasharray: '5 4' },
              markerEnd: {
                type: MarkerType.ArrowClosed,
                color: '#FFA116',
                width: 16,
                height: 16,
              },
            });
          } else {
            edges.push({
              id: `e-${idx}-${targetIdx}`,
              source: `node-${idx}`,
              target: `node-${targetIdx}`,
              sourceHandle: 'source-right',
              targetHandle: 'target-left',
              type: 'smoothstep',
              style: { stroke: '#38bdf8', strokeWidth: 2, strokeDasharray: '5 4' },
              markerEnd: {
                type: MarkerType.ArrowClosed,
                color: '#38bdf8',
                width: 14,
                height: 14,
              },
            });
          }
        }
      });

      return { nodes, edges, truncated: isTruncated };
    }

    // Branch B: Scalar sequence implicit graph (Happy Number, D-01)
    let currentVal = problemInput.initialValue;
    const visitedVals = new Map<number, number>();

    let i = 0;
    let hitCutoff = false;

    while (i < MAX_VISUALIZED_NODES) {
      if (visitedVals.has(currentVal)) {
        const targetIdx = visitedVals.get(currentVal)!;
        const sourceIdx = i - 1;
        const isSelfLoop = targetIdx === sourceIdx;
        edges.push({
          id: `e-cycle-${sourceIdx}-${targetIdx}`,
          source: `node-${sourceIdx}`,
          target: `node-${targetIdx}`,
          sourceHandle: isSelfLoop ? 'source-top' : 'source-bottom',
          targetHandle: isSelfLoop ? 'target-top' : 'target-bottom',
          type: 'cycleEdge',
          animated: true,
          style: { stroke: '#FFA116', strokeWidth: 2.5, strokeDasharray: '5 4' },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: '#FFA116',
            width: 16,
            height: 16,
          },
        });
        break;
      }

      visitedVals.set(currentVal, i);
      const nodeId = `node-${i}`;

      nodes.push({
        id: nodeId,
        type: 'linkedListNode',
        position: { x: i * 180 + 40, y: 80 },
        data: {
          val: currentVal,
          pointers: i === 0 ? ['head', 'n'] : [],
        },
      });

      if (i > 0) {
        edges.push({
          id: `e-${i - 1}-${i}`,
          source: `node-${i - 1}`,
          target: nodeId,
          sourceHandle: 'source-right',
          targetHandle: 'target-left',
          type: 'smoothstep',
          style: { stroke: '#38bdf8', strokeWidth: 2, strokeDasharray: '5 4' },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: '#38bdf8',
            width: 14,
            height: 14,
          },
        });
      }

      // Reached natural terminal value (e.g., Happy Number reaches 1)
      if (currentVal === 1) {
        break;
      }

      const nextVal = problemInput.getNext(currentVal);
      if (nextVal === null || nextVal === undefined) {
        break;
      }

      currentVal = nextVal;
      i++;

      if (i >= MAX_VISUALIZED_NODES) {
        hitCutoff = true;
      }
    }

    // Visually indicate truncation on the canvas if safety cutoff was reached
    if (hitCutoff && nodes.length > 0) {
      const truncNodeId = 'node-truncated';
      nodes.push({
        id: truncNodeId,
        type: 'linkedListNode',
        position: { x: i * 180 + 40, y: 80 },
        data: {
          val: '…',
          pointers: ['truncated'],
        },
      });

      edges.push({
        id: `e-${i - 1}-truncated`,
        source: `node-${i - 1}`,
        target: truncNodeId,
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#FFA116', strokeDasharray: '4 4' },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#FFA116',
        },
      });
    }

    return { nodes, edges, truncated: hitCutoff };
  }

  return { nodes: [], edges: [], truncated: false };
}
