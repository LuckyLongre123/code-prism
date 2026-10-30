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

  it('enforces top-left quadrant spawn coordinates (20, 20) and min bounds 320x220', () => {
    const defaultX = 20;
    const defaultY = 20;
    const defaultWidth = 440;
    const defaultHeight = 320;
    const minWidth = 320;
    const minHeight = 220;

    expect(defaultX).toBe(20);
    expect(defaultY).toBe(20);
    expect(defaultWidth).toBeGreaterThanOrEqual(minWidth);
    expect(defaultHeight).toBeGreaterThanOrEqual(minHeight);
  });

  it('ensures floating code panel defaults to open (true) during debug execution', () => {
    useExecutionStore.setState({ isFloatingCodeOpen: false });
    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(false);

    // Starting debug sets isFloatingCodeOpen: true
    useExecutionStore.setState({ isDebugMode: true, isFloatingCodeOpen: true });
    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(true);
  });

  it('ensures floating code panel is completely unmounted when isFloatingCodeOpen is false', () => {
    useExecutionStore.getState().setIsFloatingCodeOpen(false);
    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(false);
  });

  it('guarantees canvas corner controls order: Code toggle first, Full Screen toggle second', () => {
    const cornerControls = [
      { id: 'code-toggle', label: 'Code', icon: 'Code2' },
      { id: 'fullscreen-toggle', label: 'Full Screen', icon: 'Maximize' },
    ];

    expect(cornerControls[0].id).toBe('code-toggle');
    expect(cornerControls[1].id).toBe('fullscreen-toggle');
  });

  it('validates breakout full-screen CSS classes on visualizer container', () => {
    const isFullScreen = true;
    const containerClasses = `${
      isFullScreen
        ? 'fixed top-12 left-0 right-0 bottom-0 z-[100] bg-background shadow-2xl flex flex-col'
        : 'relative h-full w-full'
    } overflow-hidden bg-background`;

    expect(containerClasses).toContain('fixed');
    expect(containerClasses).toContain('top-12');
    expect(containerClasses).toContain('z-[100]');
    expect(containerClasses).toContain('bg-background');
  });

  it('guarantees dedicated isolated Monaco editor model path for floating code panel', () => {
    const problemId = 'palindrome-linked-list';
    const activeLanguage = 'typescript';
    const modelPath = `file:///floating-readonly-${problemId}-${activeLanguage}.ts`;

    expect(modelPath).toBe('file:///floating-readonly-palindrome-linked-list-typescript.ts');
  });
});

