'use client';

import { useEffect } from 'react';

/**
 * Global lightweight click burst ripple effect.
 * Creates an instantaneous visual micro-animation at pointerdown coordinates
 * without triggering React re-renders or layout recalculations.
 */
export function ClickEffect() {
  useEffect(() => {
    // 1. Enable :active CSS pseudo-class state on iOS Safari, Edge, and touch browsers
    const enableTouchActive = () => {};
    window.addEventListener('touchstart', enableTouchActive, { passive: true });

    let lastClickTime = 0;

    const spawnRipple = (clientX: number, clientY: number) => {
      if (typeof document === 'undefined') return;

      const ripple = document.createElement('span');
      ripple.className = 'click-ripple';
      ripple.style.left = `${clientX}px`;
      ripple.style.top = `${clientY}px`;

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
