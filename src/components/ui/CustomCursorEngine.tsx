'use client';

import { useEffect } from 'react';
import {
  useSettingsStore,
  getCursorCssValue,
} from '@/lib/store/settings-store';

/**
 * Global dynamic cursor engine.
 * Consumes user cursor preferences from `useSettingsStore` and dynamically updates
 * the CSS variables `--cursor-default` and `--cursor-pointer` across the entire document.
 */
export function CustomCursorEngine() {
  const cursorStyle = useSettingsStore((state) => state.cursorStyle);
  const cursorColor = useSettingsStore((state) => state.cursorColor);
  const customCursorImage = useSettingsStore((state) => state.customCursorImage);

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    const cursorValue = getCursorCssValue(cursorStyle, cursorColor, customCursorImage);

    // Apply dynamically to document root CSS variables consumed by body, buttons, cards, Monaco
    root.style.setProperty('--cursor-default', cursorValue);
    root.style.setProperty('--cursor-pointer', cursorValue);
  }, [cursorStyle, cursorColor, customCursorImage]);

  return null;
}
