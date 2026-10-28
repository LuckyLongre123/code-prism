import { describe, it, expect } from 'bun:test';
import { executeSandbox } from '../executor.worker';
import { happyNumber } from '@/problems/happy-number';
import { computeFrameGraph } from '@/lib/graph/frame-layout';

describe('Happy Number Execution Trace & Visualizer Dynamic Node Simulation', () => {
  it('traces execution of happy number and dynamically updates visualizer graph', async () => {
    const code = `
      function isHappy(n) {
        function getNext(num) {
          let totalSum = 0;
          while (num > 0) {
            let d = num % 10;
            num = Math.floor(num / 10);
            totalSum += d * d;
          }
          return totalSum;
        }

        let slow = n;
        let fast = getNext(n);
        while (fast !== 1 && slow !== fast) {
          slow = getNext(slow);
          fast = getNext(getNext(fast));
        }
        return fast === 1;
      }
    `;

    const activeCase = happyNumber.testCases[0]; // n = 19
    const response = await executeSandbox({
      type: 'EXECUTE',
      code,
      problemDef: happyNumber,
      activeTestCase: activeCase,
      allTestCases: happyNumber.testCases,
    });

    expect(response.output).toBe(true);
    expect(response.validation?.passed).toBe(true);
    expect(response.frames.length).toBeGreaterThan(0);

    // Frame 0 (initialization): Only 1 node (19) exists
    const firstFrame = response.frames[0];
    expect(Object.keys(firstFrame.nodes).length).toBe(1);
    expect(firstFrame.nodes['node_0'].value).toBe(19);

    const firstGraph = computeFrameGraph(firstFrame, happyNumber);
    expect(firstGraph.nodes.length).toBe(1);
    expect(firstGraph.nodes[0].id).toBe('node_0');
    expect(firstGraph.nodes[0].position.x).toBe(40);
    expect(firstGraph.nodes[0].position.y).toBe(80);
    expect(firstGraph.nodes[0].data.val).toBe(19);
    // Implicit list must NOT have a null node
    expect(firstGraph.nodes.some((n) => n.id === 'node-null')).toBe(false);

    // Final Frame: 5 nodes dynamically rendered
    const lastFrame = response.frames[response.frames.length - 1];
    expect(Object.keys(lastFrame.nodes).length).toBe(5);
    expect(lastFrame.nodes['node_0'].value).toBe(19);
    expect(lastFrame.nodes['node_4'].value).toBe(1);
    expect(lastFrame.pointers['fast']).toBe('node_4');

    const lastGraph = computeFrameGraph(lastFrame, happyNumber);
    expect(lastGraph.nodes.length).toBe(5);
    // Verify all nodes are positioned with proper layout coordinates, never at (0, 0)
    lastGraph.nodes.forEach((node, idx) => {
      expect(node.position.x).toBe(idx * 220 + 40);
      expect(node.position.y).toBe(80);
      expect(node.position.x).toBeGreaterThan(0);
    });

    // Verify forward edges connect each discovered node in sequence plus self-loop on 1
    expect(lastGraph.edges.length).toBe(5);
    expect(lastGraph.edges[0].source).toBe('node_0');
    expect(lastGraph.edges[0].target).toBe('node_1');
    expect(lastGraph.edges[3].source).toBe('node_3');
    expect(lastGraph.edges[3].target).toBe('node_4');
    expect(lastGraph.edges[4].id).toBe('e-cycle-node_4-node_4');

    // Fast pointer badge must be on node_4
    const node4 = lastGraph.nodes.find((n) => n.id === 'node_4');
    expect(node4?.data.pointers).toContain('fast');
  });

  it('traces execution of unhappy number with cycle (n = 2) and renders cycle edge', async () => {
    const code = `
      function isHappy(n) {
        function getNext(num) {
          let totalSum = 0;
          while (num > 0) {
            let d = num % 10;
            num = Math.floor(num / 10);
            totalSum += d * d;
          }
          return totalSum;
        }

        let slow = n;
        let fast = getNext(n);
        while (fast !== 1 && slow !== fast) {
          slow = getNext(slow);
          fast = getNext(getNext(fast));
        }
        return fast === 1;
      }
    `;

    const activeCase = happyNumber.testCases[1]; // n = 2
    const response = await executeSandbox({
      type: 'EXECUTE',
      code,
      problemDef: happyNumber,
      activeTestCase: activeCase,
      allTestCases: happyNumber.testCases,
    });

    expect(response.output).toBe(false);
    expect(response.validation?.passed).toBe(true);
    expect(response.frames.length).toBeGreaterThan(0);

    const lastFrame = response.frames[response.frames.length - 1];
    // In cycle for n = 2: 2 -> 4 -> 16 -> 37 -> 58 -> 89 -> 145 -> 42 -> 20 -> 4
    // 9 nodes total
    expect(Object.keys(lastFrame.nodes).length).toBe(9);
    expect(lastFrame.nodes['node_0'].value).toBe(2);
    expect(lastFrame.nodes['node_1'].value).toBe(4);
    // Tail node (20) must link back to node_1 (4) forming a cycle
    const node20 = Object.values(lastFrame.nodes).find((n) => n.value === 20);
    expect(node20).toBeDefined();
    expect(node20?.nextId).toBe('node_1');

    const graph = computeFrameGraph(lastFrame, happyNumber);
    expect(graph.nodes.length).toBe(9);

    // Verify cycle back-edge exists connecting node with value 20 to node with value 4
    const cycleEdge = graph.edges.find((e) => e.type === 'cycleEdge');
    expect(cycleEdge).toBeDefined();
    expect(cycleEdge?.source).toBe(node20?.id);
    expect(cycleEdge?.target).toBe('node_1');
  });
});
