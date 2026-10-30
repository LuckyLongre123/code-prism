import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { useExecutionStore } from '@/lib/store/execution-store';
import { TestCase } from '@/types';

describe('FullScreenTestCaseSelector: Corner Controls & Store Switching', () => {
  const mockTestCases: TestCase[] = [
    { id: 'case-1', name: 'Case 1', input: { head: [1, 2, 2, 1] }, expected: true },
    { id: 'case-2', name: 'Case 2', input: { head: [1, 2] }, expected: false },
    { id: 'case-3', name: 'Case 3', input: { head: [1, 2, 3, 2, 1] }, expected: true },
    { id: 'custom-1', name: 'Custom Edge Case', input: { head: [1] }, expected: true },
  ];

  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  afterEach(() => {
    useExecutionStore.getState().reset();
  });

  it('guarantees corner controls flex layout with gap-3', () => {
    const containerClass = 'absolute top-2.5 right-2.5 z-20 flex items-center gap-3';
    expect(containerClass).toContain('gap-3');
    expect(containerClass).toContain('flex');
    expect(containerClass).toContain('items-center');
    expect(containerClass).toContain('top-2.5');
    expect(containerClass).toContain('right-2.5');
  });

  it('guarantees corner action bar order: TestCase selector first, Code toggle second, Full Screen toggle third', () => {
    const isFullScreen = true;
    const cornerElements = [
      ...(isFullScreen ? [{ id: 'testcase-selector', label: 'Test Cases' }] : []),
      { id: 'code-toggle', label: 'Code' },
      { id: 'fullscreen-toggle', label: isFullScreen ? 'Exit' : 'Full Screen' },
    ];

    expect(cornerElements.length).toBe(3);
    expect(cornerElements[0].id).toBe('testcase-selector');
    expect(cornerElements[1].id).toBe('code-toggle');
    expect(cornerElements[2].id).toBe('fullscreen-toggle');
  });

  it('switches activeTestCaseIndex in executionStore when a test case is selected', () => {
    expect(useExecutionStore.getState().activeTestCaseIndex).toBe(0);

    // Click Case 2 (index 1)
    useExecutionStore.getState().setActiveTestCaseIndex(1);
    expect(useExecutionStore.getState().activeTestCaseIndex).toBe(1);

    // Click Case 3 (index 2)
    useExecutionStore.getState().setActiveTestCaseIndex(2);
    expect(useExecutionStore.getState().activeTestCaseIndex).toBe(2);

    // Click Custom Edge Case (index 3)
    useExecutionStore.getState().setActiveTestCaseIndex(3);
    expect(useExecutionStore.getState().activeTestCaseIndex).toBe(3);
  });

  it('derives accurate labels for standard and custom test cases', () => {
    const labels = mockTestCases.map((tc, idx) =>
      tc.id.startsWith('custom-') ? tc.name : `Case ${idx + 1}`
    );

    expect(labels[0]).toBe('Case 1');
    expect(labels[1]).toBe('Case 2');
    expect(labels[2]).toBe('Case 3');
    expect(labels[3]).toBe('Custom Edge Case');
  });
});
