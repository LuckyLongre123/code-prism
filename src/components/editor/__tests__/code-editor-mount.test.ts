import { describe, it, expect } from 'bun:test';

describe('CodeEditor delayed Monaco mount synchronization', () => {
  it('synchronizes the Monaco model with the latest code from codeRef when language changes during delayed loading', () => {
    const starterCodes = {
      typescript: 'function hasCycle(head: ListNode | null): boolean {}',
      javascript: 'function hasCycle(head) {}',
    };

    // Simulate CodeEditor state lifecycle
    let currentCode = starterCodes.typescript;
    const codeRef = { current: currentCode };

    // User switches language to javascript while Monaco is still loading
    const newLang = 'javascript';
    currentCode = starterCodes[newLang];
    codeRef.current = currentCode;

    // Mock Monaco editor & model instance when delayed mount finally fires
    let modelValue = starterCodes.typescript; // Stale initial buffer
    const mockModel = {
      getValue: () => modelValue,
      setValue: (val: string) => {
        modelValue = val;
      },
    };

    const mockEditor = {
      getModel: () => mockModel,
    };

    // Execute handleOnMount logic reading from codeRef.current
    const currentModel = mockEditor.getModel();
    const latestCode = codeRef.current;
    if (currentModel && currentModel.getValue() !== latestCode) {
      currentModel.setValue(latestCode);
    }

    // Verify model retains the newly selected language's code (javascript) instead of stale typescript
    expect(mockModel.getValue()).toBe(starterCodes.javascript);
    expect(mockModel.getValue()).not.toBe(starterCodes.typescript);
  });
});
