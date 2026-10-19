import { describe, it, expect } from 'bun:test';
import { executeSandbox } from '../executor.worker';
import { linkedListCycle } from '@/problems/linked-list-cycle';

describe('Web Worker Sandbox Executor', () => {
  it('executes a correct LinkedList Cycle algorithm and produces trace frames', async () => {
    const code = `
      function hasCycle(head) {
        let slow = head;
        let fast = head;
        while (fast !== null && fast.next !== null) {
          slow = slow.next;
          fast = fast.next.next;
          if (slow === fast) return true;
        }
        return false;
      }
    `;

    const activeCase = linkedListCycle.testCases[0]; // has cycle
    const response = await executeSandbox({
      type: 'EXECUTE',
      code,
      problemDef: linkedListCycle,
      activeTestCase: activeCase,
      allTestCases: linkedListCycle.testCases,
    });

    expect(response.type).toBe('EXECUTION_RESULT');
    expect(response.error).toBeNull();
    expect(response.output).toBe(true);
    expect(response.validation?.passed).toBe(true);
    expect(response.frames.length).toBeGreaterThan(0);

    // Verify frames contain node snapshots and pointer badges
    const initialFrame = response.frames[0];
    expect(initialFrame.event).toBe('init');
    expect(initialFrame.pointers['head']).toBe('node_0');
    expect(Object.keys(initialFrame.nodes).length).toBe(4); // [3, 2, 0, -4]

    // Verify batch validation passed all cycle testcases
    expect(response.batchValidation?.passedCount).toBe(linkedListCycle.testCases.length);
    expect(response.batchValidation?.totalCount).toBe(linkedListCycle.testCases.length);
  });

  it('translates null pointer dereference into friendly NullPointerError with line number', async () => {
    const brokenCode = `
      function hasCycle(head) {
        let slow = head;
        // Deliberately access deep next without null check
        return slow.next.next.next.next.next.next.val;
      }
    `;

    const singleNodeCase = linkedListCycle.testCases[2]; // Single node pointing to null
    const response = await executeSandbox({
      type: 'EXECUTE',
      code: brokenCode,
      problemDef: linkedListCycle,
      activeTestCase: singleNodeCase,
    });

    expect(response.type).toBe('EXECUTION_RESULT');
    expect(response.error).not.toBeNull();
    expect(response.error?.type).toBe('NullPointerError');
    expect(response.error?.message).toContain('NullPointerError');
    expect(response.error?.hint).toContain('pointer !== null');
  });

  it('handles empty input linked list gracefully', async () => {
    const code = `
      function hasCycle(head) {
        if (!head) return false;
        return true;
      }
    `;

    const emptyCase = linkedListCycle.testCases[3]; // Empty list
    const response = await executeSandbox({
      type: 'EXECUTE',
      code,
      problemDef: linkedListCycle,
      activeTestCase: emptyCase,
    });

    expect(response.output).toBe(false);
    expect(response.validation?.passed).toBe(true);
    expect(response.error).toBeNull();
  });

  it('sanitizes function and symbol references from execution payloads to avoid DataCloneError', async () => {
    const codeWithFunctions = `
      function hasCycle(head) {
        let helper = function myHelper(x) { return x; };
        let arrow = (v) => v * 2;
        let sym = Symbol('trace');
        return false;
      }
    `;

    const activeCase = linkedListCycle.testCases[0];
    const response = await executeSandbox({
      type: 'EXECUTE',
      code: codeWithFunctions,
      problemDef: linkedListCycle,
      activeTestCase: activeCase,
    });

    expect(response.type).toBe('EXECUTION_RESULT');
    expect(response.error).toBeNull();

    // Check that frames have function variables sanitized to serializable strings
    const frameWithVars = response.frames.find(
      (f) => f.variables && Object.keys(f.variables).length > 0
    );
    if (frameWithVars) {
      for (const [varName, val] of Object.entries(frameWithVars.variables)) {
        expect(typeof val).not.toBe('function');
        expect(typeof val).not.toBe('symbol');
      }
    }

    // Verify structuredClone passes without throwing DataCloneError
    expect(() => structuredClone(response)).not.toThrow();
  });
});
