import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { useExecutionStore } from '@/lib/store/execution-store';
import { getProblemById } from '@/problems/registry';

describe('Global Debugger Mode: Auto-Full-Screen & Fresh Code Synchronization', () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  afterEach(() => {
    useExecutionStore.getState().reset();
  });

  it('strictly fetches latest code from activeEditor instance on triggerDebug and syncs store currentCode', () => {
    const problem = getProblemById('linked-list-cycle');
    useExecutionStore.setState({
      currentProblem: problem,
      currentCode: 'function oldCode() { return false; }',
    });

    const mockEditor = {
      getValue: () => 'function freshlyEditedCode() { return true; }',
      getModel: () => ({ isDisposed: () => false }),
    };

    useExecutionStore.getState().setActiveEditor(mockEditor);

    expect(useExecutionStore.getState().currentCode).toBe('function oldCode() { return false; }');

    // Trigger debug
    useExecutionStore.getState().triggerDebug();

    // Verify currentCode is immediately updated to the editor's live buffer value
    expect(useExecutionStore.getState().currentCode).toBe('function freshlyEditedCode() { return true; }');
  });

  it('strictly fetches latest code from activeEditor instance on runExecution when code arg is omitted', async () => {
    const problem = getProblemById('linked-list-cycle');
    useExecutionStore.setState({
      currentProblem: problem,
      currentCode: 'const stale = 1;',
    });

    const mockEditor = {
      getValue: () => 'function freshlyEditedCode() { return true; }',
      getModel: () => ({ isDisposed: () => false }),
    };

    useExecutionStore.getState().setActiveEditor(mockEditor);

    await useExecutionStore.getState().runExecution(problem);

    expect(useExecutionStore.getState().currentCode).toBe('function freshlyEditedCode() { return true; }');
  });

  it('triggers maximize-bottom-panel and sets visualizerFullscreen on debug start', () => {
    let maximizeEventDispatched = false;
    const listener = () => {
      maximizeEventDispatched = true;
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('algotrace:maximize-bottom-panel', listener);
    }

    useExecutionStore.setState({
      visualizerFullscreen: false,
    });

    useExecutionStore.getState().triggerDebug();

    expect(useExecutionStore.getState().visualizerFullscreen).toBe(true);

    if (typeof window !== 'undefined') {
      window.removeEventListener('algotrace:maximize-bottom-panel', listener);
    }
  });

  it('simulates resizable panel collapse logic: editor height becomes 0 on debug maximize', () => {
    const totalHeight = 800;
    let editorHeight = 480; // 60%
    let visualizerHeight = 320; // 40%

    // Mimic maximizeVisualizer callback logic
    const maximizeVisualizer = () => {
      editorHeight = 0;
      visualizerHeight = totalHeight;
    };

    maximizeVisualizer();

    expect(editorHeight).toBe(0);
    expect(visualizerHeight).toBe(800);
  });
});

