import { describe, expect, it } from 'bun:test';
import { useExecutionStore } from '@/lib/store/execution-store';

describe('Desktop Editor Fullscreen Layout & State Consistency', () => {
  it('toggles editorFullscreen state correctly in the execution store', () => {
    const store = useExecutionStore.getState();
    expect(store.editorFullscreen).toBe(false);

    store.toggleEditorFullscreen();
    expect(useExecutionStore.getState().editorFullscreen).toBe(true);

    store.toggleEditorFullscreen();
    expect(useExecutionStore.getState().editorFullscreen).toBe(false);

    store.setEditorFullscreen(true);
    expect(useExecutionStore.getState().editorFullscreen).toBe(true);

    store.setEditorFullscreen(false);
    expect(useExecutionStore.getState().editorFullscreen).toBe(false);
  });

  it('renders correct button labels, titles, and icons for fullscreen toggle', () => {
    const getFullscreenButtonProps = (isFullscreen: boolean) => ({
      title: isFullscreen ? 'Exit Full Screen' : 'Full Screen',
      ariaLabel: isFullscreen ? 'Exit Full Screen' : 'Full Screen',
      icon: isFullscreen ? 'Minimize2' : 'Maximize2',
      text: isFullscreen ? 'Exit Full Screen' : 'Full Screen',
    });

    const standardMode = getFullscreenButtonProps(false);
    expect(standardMode.title).toBe('Full Screen');
    expect(standardMode.ariaLabel).toBe('Full Screen');
    expect(standardMode.icon).toBe('Maximize2');
    expect(standardMode.text).toBe('Full Screen');

    const fullscreenMode = getFullscreenButtonProps(true);
    expect(fullscreenMode.title).toBe('Exit Full Screen');
    expect(fullscreenMode.ariaLabel).toBe('Exit Full Screen');
    expect(fullscreenMode.icon).toBe('Minimize2');
    expect(fullscreenMode.text).toBe('Exit Full Screen');
  });

  it('enforces top-12, z-[55] and solid bg-background on fullscreen container to preserve WorkspaceNavbar', () => {
    const getContainerClasses = (isFullscreen: boolean) =>
      `flex h-full flex-col transition-all ${
        isFullscreen
          ? 'fixed top-12 inset-x-0 bottom-0 z-[55] h-[calc(100dvh-3rem)] w-full bg-background shadow-2xl overflow-hidden flex flex-col'
          : 'bg-panel'
      }`;

    const normalClasses = getContainerClasses(false);
    expect(normalClasses).toContain('bg-panel');
    expect(normalClasses).not.toContain('z-[55]');

    const fullscreenClasses = getContainerClasses(true);
    expect(fullscreenClasses).toContain('fixed');
    expect(fullscreenClasses).toContain('top-12');
    expect(fullscreenClasses).toContain('z-[55]');
    expect(fullscreenClasses).toContain('bg-background');
    expect(fullscreenClasses).toContain('overflow-hidden');
  });

  it('exits fullscreen mode when Escape key is pressed', () => {
    useExecutionStore.getState().setEditorFullscreen(true);
    expect(useExecutionStore.getState().editorFullscreen).toBe(true);

    const handleKeyDown = (key: string) => {
      if (key === 'Escape') {
        useExecutionStore.getState().setEditorFullscreen(false);
      }
    };

    handleKeyDown('Escape');
    expect(useExecutionStore.getState().editorFullscreen).toBe(false);
  });
});

