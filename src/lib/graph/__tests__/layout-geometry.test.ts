import { describe, it, expect } from 'bun:test';
import { computeInitialGraph } from '../layout';
import { computeFrameGraph } from '../frame-layout';
import { linkedListCycle } from '@/problems/linked-list-cycle';
import { Frame } from '@/types';

describe('2D Circular Cycle Layout Geometry (VIZ-03, VIZ-04)', () => {
  it('renders K = 1 self-loop on horizontal axis with upward handles and cycleEdge', () => {
    const testCase = {
      id: 'tc-self-loop',
      name: 'Self Loop',
      input: { list: [1], pos: 0 },
      expected: true,
    };

    const graph = computeInitialGraph(linkedListCycle, testCase);
    expect(graph.nodes.length).toBe(1);
    expect(graph.nodes[0].position.y).toBe(80);

    expect(graph.edges.length).toBe(1);
    const edge = graph.edges[0];
    expect(edge.type).toBe('cycleEdge');
    expect(edge.sourceHandle).toBe('source-top');
    expect(edge.targetHandle).toBe('target-top');
  });

  it('renders K = 2 cycle as a vertical 2-node stack (D-11)', () => {
    const testCase = {
      id: 'tc-2-cycle',
      name: '2-Node Cycle',
      input: { list: [1, 2], pos: 0 },
      expected: true,
    };

    const graph = computeInitialGraph(linkedListCycle, testCase);
    expect(graph.nodes.length).toBe(2);

    const node0 = graph.nodes[0];
    const node1 = graph.nodes[1];

    // Node 0 at entry level y = 80
    expect(node0.position.y).toBe(80);
    // Node 1 directly below at y = 200
    expect(node1.position.y).toBe(200);
    expect(node1.position.x).toBe(node0.position.x);

    // Two edges: 0 -> 1 and 1 -> 0
    expect(graph.edges.length).toBe(2);
    const backEdge = graph.edges.find((e) => e.type === 'cycleEdge');
    expect(backEdge).toBeDefined();
    expect(backEdge?.source).toBe(node1.id);
    expect(backEdge?.target).toBe(node0.id);
  });

  it('renders K = 3 cycle in a 2D circular ring with dynamic radius and collision clearance', () => {
    // Lead-in: 1 node (index 0). Cycle: 3 nodes (indices 1, 2, 3 connecting back to 1)
    const testCase = {
      id: 'tc-3-cycle',
      name: '3-Node Cycle with Lead-in',
      input: { list: [3, 2, 0, -4], pos: 1 },
      expected: true,
    };

    const graph = computeInitialGraph(linkedListCycle, testCase);
    expect(graph.nodes.length).toBe(4);

    const leadNode = graph.nodes[0];
    const cycleEntry = graph.nodes[1];
    const cycleNode2 = graph.nodes[2];
    const cycleNode3 = graph.nodes[3];

    // Linear lead-in node remains at y = 80
    expect(leadNode.position.y).toBe(80);

    // Entry node is at top of circle (y = 80)
    expect(cycleEntry.position.y).toBe(80);

    // Subsequent cycle nodes are placed below in the circle (y > 80)
    expect(cycleNode2.position.y).toBeGreaterThan(80);
    expect(cycleNode3.position.y).toBeGreaterThan(80);

    // Collision check: all cycle nodes must be strictly to the right of leadNode with clearance
    expect(cycleEntry.position.x).toBeGreaterThan(leadNode.position.x + 60);
    expect(cycleNode2.position.x).toBeGreaterThan(leadNode.position.x + 60);
    expect(cycleNode3.position.x).toBeGreaterThan(leadNode.position.x + 60);

    // Return edge from node-3 to node-1 is a cycleEdge
    const returnEdge = graph.edges.find((e) => e.id.includes('cycle'));
    expect(returnEdge).toBeDefined();
    expect(returnEdge?.source).toBe('node-3');
    expect(returnEdge?.target).toBe('node-1');
  });

  it('computeFrameGraph positions cyclic nodes circularly during time-travel scrubbing', () => {
    const frame: Frame = {
      step: 3,
      line: 5,
      event: 'pointer',
      nodes: {
        node_0: { id: 'node_0', value: 3, nextId: 'node_1' },
        node_1: { id: 'node_1', value: 2, nextId: 'node_2' },
        node_2: { id: 'node_2', value: 0, nextId: 'node_3' },
        node_3: { id: 'node_3', value: -4, nextId: 'node_1' },
      },
      pointers: {
        head: 'node_0',
        slow: 'node_1',
        fast: 'node_3',
      },
      variables: {},
    };

    const graph = computeFrameGraph(frame, linkedListCycle);
    expect(graph.nodes.length).toBe(4);

    const leadNode = graph.nodes.find((n) => n.id === 'node_0')!;
    const entryNode = graph.nodes.find((n) => n.id === 'node_1')!;
    const c2 = graph.nodes.find((n) => n.id === 'node_2')!;
    const c3 = graph.nodes.find((n) => n.id === 'node_3')!;

    expect(leadNode.position.y).toBe(80);
    expect(entryNode.position.y).toBe(80);
    expect(c2.position.y).toBeGreaterThan(80);
    expect(c3.position.y).toBeGreaterThan(80);

    // Pointers mapped correctly
    expect(entryNode.data.pointers).toContain('slow');
    expect(c3.data.pointers).toContain('fast');
  });
});
