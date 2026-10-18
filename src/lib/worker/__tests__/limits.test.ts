import { describe, it, expect } from 'bun:test';
import { translateRuntimeError } from '../error-translator';
import { executeSandbox } from '../executor.worker';
import { MAX_EXECUTION_TIME } from '../executor-client';
import { linkedListCycle } from '@/problems/linked-list-cycle';

describe('Error Translator & Execution Limits', () => {
  it('translates null pointer dereference errors correctly', () => {
    const error = new TypeError("Cannot read properties of null (reading 'next')");
    const translated = translateRuntimeError(error, 5);

    expect(translated.type).toBe('NullPointerError');
    expect(translated.line).toBe(5);
    expect(translated.message).toContain('NullPointerError');
    expect(translated.message).toContain('.next');
    expect(translated.hint).toBeDefined();
  });

  it('translates StepLimitExceeded into infinite loop diagnostics', () => {
    const error = new Error('StepLimitExceeded: Step limit of 1000 exceeded');
    const translated = translateRuntimeError(error, 12);

    expect(translated.type).toBe('StepLimitExceeded');
    expect(translated.line).toBe(12);
    expect(translated.message).toContain('1000 steps');
    expect(translated.hint).toContain('pointers are advancing');
  });

  it('translates TimeLimitExceeded into watchdog diagnostics', () => {
    const error = new Error('TimeLimitExceeded: Execution timed out (2000ms).');
    const translated = translateRuntimeError(error);

    expect(translated.type).toBe('TimeLimitExceeded');
    expect(translated.message).toContain('2000ms');
    expect(translated.hint).toContain('reachable exit condition');
  });

  it('enforces in-worker step limit of 1000 frames on infinite loops', async () => {
    const infiniteCode = `
      function hasCycle(head) {
        let curr = head;
        while (true) {
          curr = curr.next || head;
        }
      }
    `;

    const cycleCase = linkedListCycle.testCases[0];
    const response = await executeSandbox({
      type: 'EXECUTE',
      code: infiniteCode,
      problemDef: linkedListCycle,
      activeTestCase: cycleCase,
    });

    expect(response.error).not.toBeNull();
    expect(response.error?.type).toBe('StepLimitExceeded');
    expect(response.frames.length).toBeLessThanOrEqual(1000);

    const lastFrame = response.frames[response.frames.length - 1];
    expect(lastFrame.event).toBe('error');
  });

  it('declares authoritative watchdog timeout at 2000ms', () => {
    expect(MAX_EXECUTION_TIME).toBe(2000);
  });
});
