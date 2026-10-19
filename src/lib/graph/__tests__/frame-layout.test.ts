import { describe, it, expect } from 'bun:test';
import { computeFrameGraph, getActiveNodeId } from '../frame-layout';
import { Frame } from '@/types';

describe('Frame Graph Derivation Engine (computeFrameGraph)', () => {
  it('returns empty graph or fallback for empty/undefined frame', () => {
    const result = computeFrameGraph(undefined);
    expect(result.nodes).toEqual([]);
    expect(result.edges).toEqual([]);
  });

  it('computes linear linked list nodes and edges from Frame snapshot', () => {
    const frame: Frame = {
      step: 0,
      line: 1,
      event: 'init',
      nodes: {
        node_0: { id: 'node_0', value: 10, nextId: 'node_1' },
        node_1: { id: 'node_1', value: 20, nextId: 'node_2' },
        node_2: { id: 'node_2', value: 30, nextId: null },
      },
      pointers: {
        head: 'node_0',
        curr: 'node_1',
      },
      variables: {},
      message: 'Initialized list',
    };

    const graph = computeFrameGraph(frame);

    // 3 list nodes + 1 null node
    expect(graph.nodes).toHaveLength(4);

    // Node 0 checks
    const node0 = graph.nodes.find((n) => n.id === 'node_0');
    expect(node0).toBeDefined();
    expect(node0?.data.val).toBe(10);
    expect(node0?.data.pointers).toContain('head');

    // Node 1 checks
    const node1 = graph.nodes.find((n) => n.id === 'node_1');
    expect(node1).toBeDefined();
    expect(node1?.data.val).toBe(20);
    expect(node1?.data.pointers).toContain('curr');

    // Node 2 checks
    const node2 = graph.nodes.find((n) => n.id === 'node_2');
    expect(node2).toBeDefined();
    expect(node2?.data.val).toBe(30);

    // Null node check
    const nullNode = graph.nodes.find((n) => n.id === 'node-null');
    expect(nullNode).toBeDefined();
    expect(nullNode?.data.isNull).toBe(true);

    // Edge checks: e-node_0-node_1, e-node_1-node_2, e-node_2-node-null
    expect(graph.edges).toHaveLength(3);
    const edgeToNull = graph.edges.find((e) => e.target === 'node-null');
    expect(edgeToNull?.source).toBe('node_2');
  });

  it('detects cyclic edges and routes them with cycleEdge type', () => {
    const frame: Frame = {
      step: 3,
      line: 5,
      event: 'line',
      nodes: {
        node_0: { id: 'node_0', value: 1, nextId: 'node_1' },
        node_1: { id: 'node_1', value: 2, nextId: 'node_2' },
        node_2: { id: 'node_2', value: 3, nextId: 'node_0' }, // cycle back to node_0
      },
      pointers: {
        head: 'node_0',
        fast: 'node_2',
        slow: 'node_1',
      },
      variables: {},
    };

    const graph = computeFrameGraph(frame);

    // In a cycle, there is no terminal null node
    expect(graph.nodes.some((n) => n.id === 'node-null')).toBe(false);

    // Find cycle edge
    const cycleEdge = graph.edges.find((e) => e.type === 'cycleEdge');
    expect(cycleEdge).toBeDefined();
    expect(cycleEdge?.source).toBe('node_2');
    expect(cycleEdge?.target).toBe('node_0');
  });

  it('identifies and tags the active node with glow styles', () => {
    const frame: Frame = {
      step: 2,
      line: 4,
      event: 'pointer',
      nodes: {
        node_0: { id: 'node_0', value: 1, nextId: 'node_1' },
        node_1: { id: 'node_1', value: 2, nextId: null },
      },
      pointers: {
        head: 'node_0',
        fast: 'node_1',
      },
      variables: {},
      message: 'Pointer fast moved to node_1',
    };

    const activeNodeId = getActiveNodeId(frame);
    expect(activeNodeId).toBe('node_1');

    const graph = computeFrameGraph(frame);
    const activeNode = graph.nodes.find((n) => n.id === activeNodeId);
    expect(activeNode?.data.isActive).toBe(true);
    expect(activeNode?.data.activePointerColor).toBeDefined();
  });

  it('handles empty linked list (head is null)', () => {
    const frame: Frame = {
      step: 0,
      line: 1,
      event: 'init',
      nodes: {},
      pointers: { head: null },
      variables: {},
    };

    const graph = computeFrameGraph(frame);
    expect(graph.nodes).toHaveLength(1);
    expect(graph.nodes[0].id).toBe('node-null');
    expect(graph.nodes[0].data.pointers).toContain('head');
    expect(graph.edges).toHaveLength(0);
  });
});
