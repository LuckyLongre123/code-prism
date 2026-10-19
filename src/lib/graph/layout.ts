import { Node, Edge, MarkerType } from '@xyflow/react';
import { ProblemDef, TestCase, ListNode } from '@/types';

export const MAX_VISUALIZED_NODES = 20;

export interface LinkedListNodeData extends Record<string, unknown> {
  val: number | string;
  pointers: string[];
  isNull?: boolean;
  isActive?: boolean;
  activePointerColor?: string;
}

export type CustomFlowNode = Node<LinkedListNodeData, 'linkedListNode'>;

export interface GraphLayoutResult {
  nodes: CustomFlowNode[];
  edges: Edge[];
  truncated?: boolean;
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

    while (curr) {
      if (idx >= MAX_VISUALIZED_NODES) {
        isTruncated = true;
        break;
      }

      // Check if we've encountered a cycle link
      if (visited.has(curr)) {
        hasCycle = true;
        const targetIdx = visited.get(curr)!;
        const sourceIdx = idx - 1;

        // Add cycle back-edge with distinct curve and color
        const isSelfLoop = targetIdx === sourceIdx;
        edges.push({
          id: `e-cycle-${sourceIdx}-${targetIdx}`,
          source: `node-${sourceIdx}`,
          target: `node-${targetIdx}`,
          sourceHandle: isSelfLoop ? 'source-top' : 'source-bottom',
          targetHandle: isSelfLoop ? 'target-top' : 'target-bottom',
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
        break;
      }

      visited.set(curr, idx);

      const nodeId = `node-${idx}`;
      nodes.push({
        id: nodeId,
        type: 'linkedListNode',
        position: { x: idx * 120 + 40, y: 80 },
        data: {
          val: curr.val,
          pointers: idx === 0 ? ['head'] : [],
        },
      });

      if (idx > 0) {
        // Standard directed edge between predecessor and current
        edges.push({
          id: `e-${idx - 1}-${idx}`,
          source: `node-${idx - 1}`,
          target: nodeId,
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

      curr = curr.next;
      idx++;
    }

    // If list does not cycle and wasn't truncated prematurely, connect tail to explicit 'null' node
    if (!hasCycle && !isTruncated && nodes.length > 0) {
      const nullNodeId = 'node-null';
      nodes.push({
        id: nullNodeId,
        type: 'linkedListNode',
        position: { x: idx * 120 + 40, y: 80 },
        data: {
          val: 'null',
          pointers: [],
          isNull: true,
        },
      });

      edges.push({
        id: `e-${idx - 1}-null`,
        source: `node-${idx - 1}`,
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

  // 2. Implicit Linked List handling (e.g. Happy Number sequence)
  if (problemInput.type === 'implicit') {
    const nodes: CustomFlowNode[] = [];
    const edges: Edge[] = [];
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
          style: { stroke: '#FFA116', strokeWidth: 2.5 },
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
        position: { x: i * 120 + 40, y: 80 },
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
          style: { stroke: '#8A8A8A', strokeWidth: 2 },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: '#8A8A8A',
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
        position: { x: i * 120 + 40, y: 80 },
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
