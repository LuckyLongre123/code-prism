'use client';

import { useEffect } from 'react';
import { useExecutionStore } from '@/lib/store/execution-store';

/**
 * Checks if a keyboard event originated from an input, textarea,
 * contenteditable area, or inside the Monaco editor.
 * Guarantees zero focus hijacking while typing (T-04-03, D-15).
 */
export function isEditableElement(target: any): boolean {
  if (!target) return false;

  const tagName = String(target.tagName || '').toUpperCase();
  if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') {
    return true;
  }

  if (target.isContentEditable) {
    return true;
  }

  if (typeof target.closest === 'function') {
    if (
      target.closest('.monaco-editor') ||
      target.closest('.monaco-mouse-cursor-text') ||
      target.closest('[role="textbox"]')
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Context-aware global keyboard shortcuts hook.
 *
 * Binds:
 * - Space: Toggle Play / Pause (EDIT-06)
 * - ArrowLeft: Step Backward (EDIT-06)
 * - ArrowRight: Step Forward (EDIT-06)
 * - Home: Jump to Start
 * - End: Jump to End
 * - Ctrl+Shift+Enter / Cmd+Shift+Enter: Trigger Debug (EDIT-03)
 * - Ctrl+Enter / Cmd+Enter: Trigger Run
 */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Check if user is typing inside code editor or an input element
      if (isEditableElement(e.target)) {
        return;
      }

      const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform);
      const isCtrlOrCmd = isMac ? e.metaKey : e.ctrlKey;

      // Debug: Ctrl+Shift+Enter / Cmd+Shift+Enter
      if (isCtrlOrCmd && e.shiftKey && e.key === 'Enter') {
        e.preventDefault();
        try {
          useExecutionStore.getState().triggerDebug();
        } catch {
          // ignore rate limit error
        }
        return;
      }

      // Run: Ctrl+Enter / Cmd+Enter
      if (isCtrlOrCmd && !e.shiftKey && e.key === 'Enter') {
        e.preventDefault();
        try {
          useExecutionStore.getState().triggerRun();
        } catch {
          // ignore rate limit error
        }
        return;
      }

      const state = useExecutionStore.getState();
      if (!state.isPlayerOpen || state.frames.length === 0) {
        return;
      }

      // Space: Play / Pause
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        state.togglePlay();
        return;
      }

      // ArrowLeft: Step Backward
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        state.stepBackward();
        return;
      }

      // ArrowRight: Step Forward
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        state.stepForward();
        return;
      }

      // Home: Jump to Start
      if (e.key === 'Home') {
        e.preventDefault();
        state.jumpToStart();
        return;
      }

      // End: Jump to End
      if (e.key === 'End') {
        e.preventDefault();
        state.jumpToEnd();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
