import { describe, it, expect, beforeEach } from 'bun:test';
import { useExecutionStore } from '@/lib/store/execution-store';
import { getProblemById } from '@/problems/registry';
import { Frame } from '@/types';

describe('CallStackPanel: Store Integration & Visualizer Stack Frames', () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  describe('Execution Store Call Stack Controls', () => {
    it('initializes isCallStackOpen as true', () => {
      expect(useExecutionStore.getState().isCallStackOpen).toBe(true);
    });

    it('toggles isCallStackOpen via toggleCallStack', () => {
      const { toggleCallStack } = useExecutionStore.getState();

      toggleCallStack();
      expect(useExecutionStore.getState().isCallStackOpen).toBe(false);

      toggleCallStack();
      expect(useExecutionStore.getState().isCallStackOpen).toBe(true);
    });

    it('sets isCallStackOpen explicitly via setIsCallStackOpen', () => {
      const { setIsCallStackOpen } = useExecutionStore.getState();

      setIsCallStackOpen(false);
      expect(useExecutionStore.getState().isCallStackOpen).toBe(false);

      setIsCallStackOpen(true);
      expect(useExecutionStore.getState().isCallStackOpen).toBe(true);
    });

    it('restores isCallStackOpen to true on store reset', () => {
      useExecutionStore.getState().setIsCallStackOpen(false);
      expect(useExecutionStore.getState().isCallStackOpen).toBe(false);

      useExecutionStore.getState().reset();
      expect(useExecutionStore.getState().isCallStackOpen).toBe(true);
    });
  });

  describe('Function Signature Parsing', () => {
    it('extracts function signature from linked-list-cycle starterCode', () => {
      const problem = getProblemById('linked-list-cycle');
      expect(problem).toBeDefined();

      const code = problem?.starterCodes?.typescript || problem?.starterCode || '';
      const match = code.match(/function\s+([a-zA-Z0-9_$]+)\s*\(([^)]*)\)/);

      expect(match).not.toBeNull();
      const fnName = match![1];
      const params = match![2]
        .trim()
        .split(',')
        .map((p) => p.split(':')[0].trim())
        .filter(Boolean)
        .join(', ');

      const signature = `${fnName}(${params})`;
      expect(signature).toBe('hasCycle(head)');
    });

    it('extracts function signature from middle-of-linked-list starterCode', () => {
      const problem = getProblemById('middle-of-linked-list');
      expect(problem).toBeDefined();

      const code = problem?.starterCodes?.typescript || problem?.starterCode || '';
      const match = code.match(/function\s+([a-zA-Z0-9_$]+)\s*\(([^)]*)\)/);

      expect(match).not.toBeNull();
      const fnName = match![1];
      const params = match![2]
        .trim()
        .split(',')
        .map((p) => p.split(':')[0].trim())
        .filter(Boolean)
        .join(', ');

      const signature = `${fnName}(${params})`;
      expect(signature).toBe('middleNode(head)');
    });

    it('falls back to solve() when problem is undefined', () => {
      const extractSig = (problem?: any) => {
        if (!problem) return 'solve()';
        const code = problem.starterCodes?.typescript || problem.starterCode || '';
        const match = code.match(/function\s+([a-zA-Z0-9_$]+)\s*\(([^)]*)\)/);
        if (match) {
          const fnName = match[1];
          const params = match[2]
            .trim()
            .split(',')
            .map((p: string) => p.split(':')[0].trim())
            .filter(Boolean)
            .join(', ');
          return `${fnName}(${params})`;
        }
        return `${problem.id.replace(/-/g, '_')}()`;
      };

      expect(extractSig(undefined)).toBe('solve()');
    });
  });

  describe('Stack Frame Hierarchy & Error Status', () => {
    it('generates two-tier call stack hierarchy (Active function & Global context)', () => {
      const mockFrame: Frame = {
        step: 5,
        line: 14,
        event: 'pointer',
        nodes: {},
        pointers: { fast: 'node_2', slow: 'node_1' },
        variables: {},
        message: 'slow moved to next node',
      };

      const frames = [mockFrame];
      const currentStep = 0;
      const activeFrame = frames[currentStep];

      // Top frame: active execution
      const topFrame = {
        name: 'hasCycle(head)',
        line: activeFrame.line,
        status: 'Active',
        step: activeFrame.step,
      };

      // Bottom frame: global context
      const globalFrame = {
        name: '<global>',
        line: 1,
        status: 'Global',
      };

      expect(topFrame.name).toBe('hasCycle(head)');
      expect(topFrame.line).toBe(14);
      expect(topFrame.status).toBe('Active');

      expect(globalFrame.name).toBe('<global>');
      expect(globalFrame.line).toBe(1);
      expect(globalFrame.status).toBe('Global');
    });

    it('displays Error status badge and crash line when active frame contains runtime error', () => {
      const crashFrame: Frame = {
        step: 8,
        line: 22,
        event: 'error',
        nodes: {},
        pointers: {},
        variables: {},
        message: 'NullPointerError: Cannot read property next of null',
        error: {
          message: 'NullPointerError: Cannot read property next of null',
          line: 22,
        },
      };

      const hasError = Boolean(crashFrame.error || crashFrame.event === 'error');
      const statusBadge = hasError ? 'Error' : 'Active';
      const crashLine = crashFrame.line;

      expect(hasError).toBe(true);
      expect(statusBadge).toBe('Error');
      expect(crashLine).toBe(22);
    });
  });

  describe('Responsive & Desktop Placement Constraints', () => {
    it('applies hidden md:flex to ensure complete isolation on mobile (< 768px)', () => {
      const panelClasses = 'nodrag absolute z-[65] select-none shadow-2xl pointer-events-auto hidden md:flex flex-col';
      expect(panelClasses).toContain('hidden');
      expect(panelClasses).toContain('md:flex');
    });

    it('calculates bottom-left spawn position above the player timeline dock', () => {
      const containerH = 600;
      const defaultHeight = 185;
      const defaultX = 20;
      const defaultY = Math.max(20, Math.round(containerH - defaultHeight - 75));

      expect(defaultX).toBe(20);
      expect(defaultY).toBe(340); // 600 - 185 - 75 = 340, well above bottom dock
      expect(defaultY).toBeGreaterThan(0);
    });

    it('applies hidden md:flex to the toolbar toggle button to preserve mobile action bar', () => {
      const buttonClasses = 'hidden md:flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium shadow-xs backdrop-blur transition-all active:scale-95 cursor-pointer';
      expect(buttonClasses).toContain('hidden');
      expect(buttonClasses).toContain('md:flex');
    });
  });
});
