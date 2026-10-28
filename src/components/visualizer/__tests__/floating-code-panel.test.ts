import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { useExecutionStore } from '@/lib/store/execution-store';
import { palindromeLinkedList } from '@/problems/palindrome-linked-list';

describe('Floating Code Panel & Top-Right Toggles UX (Desktop)', () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
    useExecutionStore.getState().setIsFloatingCodeOpen(true);
  });

  afterEach(() => {
    useExecutionStore.getState().reset();
    useExecutionStore.getState().setIsFloatingCodeOpen(true);
  });

  it('toggles isFloatingCodeOpen via single toggleFloatingCode action', () => {
    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(true);

    useExecutionStore.getState().toggleFloatingCode();
    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(false);

    useExecutionStore.getState().toggleFloatingCode();
    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(true);
  });

  it('derives correct function signature from problem starterCode', () => {
    const fnMatch = palindromeLinkedList.starterCode?.match(/function\s+([a-zA-Z0-9_$]+)/);
    const functionName = fnMatch ? fnMatch[1] : palindromeLinkedList.id.replace(/-/g, '_');
    const functionSignature = `</> ${functionName}()`;

    expect(functionSignature).toBe('</> isPalindrome()');
  });

  it('calculates active line accurately across step changes for auto-scroll', () => {
    const mockFrames: any[] = [
      { step: 0, line: 40, message: 'Step 1' },
      { step: 1, line: 44, message: 'Step 2' },
      { step: 2, line: 51, message: 'Step 3' },
    ];

    useExecutionStore.setState({
      frames: mockFrames,
      currentStep: 0,
    });

    let currentFrame = useExecutionStore.getState().frames[useExecutionStore.getState().currentStep];
    expect(currentFrame.line).toBe(40);

    useExecutionStore.setState({ currentStep: 1 });
    currentFrame = useExecutionStore.getState().frames[useExecutionStore.getState().currentStep];
    expect(currentFrame.line).toBe(44);

    useExecutionStore.setState({ currentStep: 2 });
    currentFrame = useExecutionStore.getState().frames[useExecutionStore.getState().currentStep];
    expect(currentFrame.line).toBe(51);
  });
});

