"use client";

import { useEffect } from "react";
import {
  useSettingsStore,
  getCursorCssValue,
} from "@/lib/store/settings-store";

/**
 * Global dynamic cursor engine.
 * Consumes user cursor preferences from `useSettingsStore` and dynamically updates
 * the CSS variables `--cursor-default` and `--cursor-pointer` across the entire document.
 */
export function CustomCursorEngine() {
  const cursorStyle = useSettingsStore((state) => state.cursorStyle);
  const cursorColor = useSettingsStore((state) => state.cursorColor);
  const customCursorImage = useSettingsStore(
    (state) => state.customCursorImage,
  );

  useEffect(() => {
    if (typeof document === "undefined") return;

    const root = document.documentElement;
    const cursorValue = getCursorCssValue(
      cursorStyle,
      cursorColor,
      customCursorImage,
    );

    // Apply dynamically to document root CSS variables consumed by body, buttons, cards, Monaco
    root.style.setProperty("--cursor-default", cursorValue);
    root.style.setProperty("--cursor-pointer", cursorValue);

    // Direct cursor application for guaranteed native browser pickup
    root.style.cursor = cursorValue;
    document.body.style.cursor = cursorValue;

    // Dynamic style element to strictly force custom cursor across all Monaco editor elements
    let styleEl = document.getElementById(
      "algotrace-monaco-cursor",
    ) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "algotrace-monaco-cursor";
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `
      .monaco-editor,
      .monaco-editor .monaco-mouse-cursor-text,
      .monaco-editor .margin,
      .monaco-editor .lines-content,
      .monaco-editor .view-line,
      .monaco-editor .view-lines,
      .monaco-editor .overflow-guard,
      .monaco-editor .inputarea,
      .monaco-editor .view-overlays,
      .monaco-editor .cursors-layer,
      .monaco-editor .cursor,
      .monaco-editor-hover {
        cursor: ${cursorValue} !important;
      }
    `;

    return () => {
      root.style.cursor = "";
      document.body.style.cursor = "";
      if (styleEl && styleEl.parentNode) {
        styleEl.parentNode.removeChild(styleEl);
      }
    };
  }, [cursorStyle, cursorColor, customCursorImage]);

  return null;
}
