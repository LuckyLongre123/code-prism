'use client';

import { create } from 'zustand';

interface ExecutionStore {
  runTrigger: number;
  triggerRun: () => void;
  runMessage: string | null;
  setRunMessage: (msg: string | null) => void;
  editorFullscreen: boolean;
  setEditorFullscreen: (fullscreen: boolean) => void;
  toggleEditorFullscreen: () => void;
}

export const useExecutionStore = create<ExecutionStore>((set) => ({
  runTrigger: 0,
  triggerRun: () => set((state) => ({ runTrigger: state.runTrigger + 1 })),
  runMessage: null,
  setRunMessage: (msg) => set({ runMessage: msg }),
  editorFullscreen: false,
  setEditorFullscreen: (fullscreen) => set({ editorFullscreen: fullscreen }),
  toggleEditorFullscreen: () =>
    set((state) => ({ editorFullscreen: !state.editorFullscreen })),
}));
