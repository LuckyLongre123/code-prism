"use client";

import { useEffect } from "react";
import { RateLimitError, useExecutionStore } from "@/lib/store/execution-store";

/**
 * Checks if a keyboard event originated from an input, textarea,
 * contenteditable area, or inside the Monaco editor DOM.
 * Guarantees zero focus hijacking while typing (T-04-03, D-15).
 */
export function isEditableElement(target: any): boolean {
  if (!target) return false;

  const tagName = String(target.tagName || "").toUpperCase();
  if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") {
    return true;
  }

  if (target.isContentEditable) {
    return true;
  }

  // Check role='textbox' directly on element
  const role =
    typeof target.getAttribute === "function"
      ? target.getAttribute("role")
      : target.role;
  if (role === "textbox") {
    return true;
  }

  // Check class name on target directly (e.g. Monaco's textarea has class 'inputarea')
  const className =
    typeof target.className === "string"
      ? target.className
      : typeof target.getAttribute === "function"
        ? target.getAttribute("class") || ""
        : "";
  if (
    className.includes("monaco-editor") ||
    className.includes("inputarea") ||
    className.includes("monaco-mouse-cursor-text") ||
    className.includes("view-lines") ||
    className.includes("view-line") ||
    className.includes("lines-content") ||
    className.includes("editor-container")
  ) {
    return true;
  }

  // Check closest ancestor matching Monaco containers or textbox roles
  if (typeof target.closest === "function") {
    if (
      target.closest(".monaco-editor") ||
      target.closest(".inputarea") ||
      target.closest(".monaco-mouse-cursor-text") ||
      target.closest('[role="textbox"]') ||
      target.closest('[id*="editor"]')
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
      // 1. Bulletproof check: Never intercept keystrokes if focused inside Monaco Editor or any input
      const store = useExecutionStore.getState();
      if (
        store.activeEditor &&
        typeof store.activeEditor.hasTextFocus === "function" &&
        store.activeEditor.hasTextFocus()
      ) {
        return;
      }

      if (typeof document !== "undefined") {
        const activeTag = document.activeElement?.tagName;
        if (
          activeTag === "TEXTAREA" ||
          activeTag === "INPUT" ||
          activeTag === "SELECT"
        ) {
          return;
        }
        if (
          document.activeElement?.closest(".monaco-editor") ||
          document.querySelector(".monaco-editor.focused")
        ) {
          return;
        }
      }

      const activeEl =
        typeof document !== "undefined" ? document.activeElement : null;
      if (isEditableElement(e.target) || isEditableElement(activeEl)) {
        return;
      }

      const isMac =
        typeof navigator !== "undefined" &&
        /Mac|iPod|iPhone|iPad/.test(navigator.platform);
      const isCtrlOrCmd = isMac ? e.metaKey : e.ctrlKey;

      // Debug: Ctrl+Shift+Enter / Cmd+Shift+Enter
      if (isCtrlOrCmd && e.shiftKey && e.key === "Enter") {
        e.preventDefault();
        try {
          useExecutionStore.getState().triggerDebug();
        } catch (err: any) {
          if (err instanceof RateLimitError || err?.name === "RateLimitError") {
            const remaining = err.secondsRemaining ?? 3;
            if (typeof window !== "undefined") {
              window.dispatchEvent(
                new CustomEvent("codeprism:rate-limit", {
                  detail: { secondsRemaining: remaining },
                }),
              );
            }
          }
        }
        return;
      }

      // Run: Ctrl+Enter / Cmd+Enter
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === "Enter") {
        e.preventDefault();
        try {
          useExecutionStore.getState().requestRun();
        } catch {
          // ignore rate limit error
        }
        return;
      }

      const state = useExecutionStore.getState();
      if (!state.isPlayerOpen || state.frames.length === 0) {
        return;
      }

      // Space: Play / Pause (Guaranteed to never fire if typing in Monaco or any input)
      if (e.code === "Space" || e.key === " ") {
        if (
          typeof document !== "undefined" &&
          (document.activeElement?.tagName === "TEXTAREA" ||
            document.activeElement?.tagName === "INPUT" ||
            (document.activeElement as HTMLElement)?.isContentEditable ||
            document.activeElement?.closest(".monaco-editor") ||
            isEditableElement(e.target) ||
            isEditableElement(document.activeElement))
        ) {
          return;
        }
        e.preventDefault();
        state.togglePlay();
        return;
      }

      // ArrowLeft: Step Backward
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        state.stepBackward();
        return;
      }

      // ArrowRight: Step Forward
      if (e.key === "ArrowRight") {
        e.preventDefault();
        state.stepForward();
        return;
      }

      // Home: Jump to Start
      if (e.key === "Home") {
        e.preventDefault();
        state.jumpToStart();
        return;
      }

      // End: Jump to End
      if (e.key === "End") {
        e.preventDefault();
        state.jumpToEnd();
        return;
      }

      // 'c' or 'C': Toggle Floating Code Panel when in Debug Mode or Fullscreen
      if (
        (e.key === "c" || e.key === "C") &&
        (state.visualizerFullscreen || state.isDebugMode)
      ) {
        e.preventDefault();
        state.toggleFloatingCode();
        return;
      }

      // 's' or 'S': Toggle Call Stack Panel when in Debug Mode or Fullscreen
      if (
        (e.key === "s" || e.key === "S") &&
        (state.visualizerFullscreen || state.isDebugMode)
      ) {
        e.preventDefault();
        state.toggleCallStack();
        return;
      }

      // 'v' or 'V': Toggle Floating Variables Panel when in Debug Mode or Fullscreen
      if (
        (e.key === "v" || e.key === "V") &&
        (state.visualizerFullscreen || state.isDebugMode)
      ) {
        e.preventDefault();
        state.toggleFloatingVariables();
        return;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
}
