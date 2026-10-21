'use client';

import { useEffect, useRef } from 'react';
import { useSettingsStore, DEFAULT_CLICK_EFFECT_COLOR, DEFAULT_CLICK_EFFECT_SIZE } from '@/lib/store/settings-store';
import { useExecutionStore } from '@/lib/store/execution-store';

function hexToRgba(hex: string, alpha: number): string {
  let c = hex.replace('#', '').trim();
  if (c.length === 3) {
    c = c.split('').map((char) => char + char).join('');
  }
  if (c.length !== 6) {
    return `rgba(0, 184, 163, ${alpha})`;
  }
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Global lightweight click burst ripple effect.
 * Dynamically styled with user visual preferences (color, size, enabled)
 * from `useSettingsStore` with instantaneous performance.
 */
export function ClickEffect() {
  const clickEffectEnabled = useSettingsStore((state) => state.clickEffectEnabled);
  const clickEffectColor = useSettingsStore((state) => state.clickEffectColor);
  const clickEffectSize = useSettingsStore((state) => state.clickEffectSize);

  // Keep latest values in ref to avoid re-binding window listeners on setting changes
  const settingsRef = useRef({
    enabled: clickEffectEnabled ?? true,
    color: clickEffectColor || DEFAULT_CLICK_EFFECT_COLOR,
    size: clickEffectSize || DEFAULT_CLICK_EFFECT_SIZE,
  });

  useEffect(() => {
    settingsRef.current = {
      enabled: clickEffectEnabled ?? true,
      color: clickEffectColor || DEFAULT_CLICK_EFFECT_COLOR,
      size: clickEffectSize || DEFAULT_CLICK_EFFECT_SIZE,
    };
  }, [clickEffectEnabled, clickEffectColor, clickEffectSize]);

  useEffect(() => {
    // 1. Enable :active CSS pseudo-class state on iOS Safari, Edge, and touch browsers
    const enableTouchActive = () => {};
    window.addEventListener('touchstart', enableTouchActive, { passive: true });

    let lastClickTime = 0;

    const spawnRipple = (clientX: number, clientY: number) => {
      if (typeof document === 'undefined') return;
      const { enabled, color, size } = settingsRef.current;
      if (!enabled) return;

      const ripple = document.createElement('span');
      ripple.className = 'click-ripple';
      ripple.style.left = `${clientX}px`;
      ripple.style.top = `${clientY}px`;

      // Apply dynamic visual customization
      ripple.style.setProperty('width', `${size}px`, 'important');
      ripple.style.setProperty('height', `${size}px`, 'important');
      ripple.style.setProperty('border', `2px solid ${color}`, 'important');
      ripple.style.setProperty(
        'background',
        `radial-gradient(circle, ${hexToRgba(color, 0.45)} 0%, ${hexToRgba(color, 0)} 70%)`,
        'important'
      );
      ripple.style.setProperty(
        'box-shadow',
        `0 0 14px ${hexToRgba(color, 0.6)}, inset 0 0 6px ${hexToRgba(color, 0.4)}`,
        'important'
      );

      document.body.appendChild(ripple);

      const cleanup = () => {
        if (ripple.parentNode) {
          ripple.parentNode.removeChild(ripple);
        }
      };

      ripple.addEventListener('animationend', cleanup);
      setTimeout(cleanup, 450);
    };

    const handlePointerDown = (e: MouseEvent | PointerEvent | TouchEvent) => {
      // Only suppress ripple on small screens (< 768px) when actively inside Fullscreen visualizer debugger mode or touching the graph canvas to prevent scrubbing lag
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        const isFullscreen = useExecutionStore.getState().visualizerFullscreen;
        const target = (e.target as HTMLElement | null);
        if (isFullscreen || target?.closest?.('.react-flow')) {
          return;
        }
      }

      let clientX = 0;
      let clientY = 0;

      if ('clientX' in e && typeof e.clientX === 'number') {
        clientX = e.clientX;
        clientY = e.clientY;
      } else if ('touches' in e && e.touches && e.touches.length > 0) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      }

      if (clientX === 0 && clientY === 0) return;

      // Throttle dual pointerdown/mousedown in Edge
      const now = Date.now();
      if (now - lastClickTime < 35) return;
      lastClickTime = now;

      spawnRipple(clientX, clientY);
    };

    // Use CAPTURE phase so Edge / Monaco / canvas never suppress the event
    window.addEventListener('pointerdown', handlePointerDown, { capture: true, passive: true });
    window.addEventListener('mousedown', handlePointerDown, { capture: true, passive: true });

    return () => {
      window.removeEventListener('touchstart', enableTouchActive);
      window.removeEventListener('pointerdown', handlePointerDown, { capture: true });
      window.removeEventListener('mousedown', handlePointerDown, { capture: true });
    };
  }, []);

  return null;
}
