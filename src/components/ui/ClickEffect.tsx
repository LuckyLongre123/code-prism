'use client';

import { useEffect } from 'react';

/**
 * Global lightweight click burst ripple effect.
 * Creates an instantaneous visual micro-animation at pointerdown coordinates
 * without triggering React re-renders or layout recalculations.
 */
export function ClickEffect() {
  useEffect(() => {
    // Enable :active CSS pseudo-class state on iOS Safari and mobile WebKit browsers
    const enableTouchActive = () => {};
    window.addEventListener('touchstart', enableTouchActive, { passive: true });

    const handlePointerDown = (e: PointerEvent) => {
      // Don't trigger if outside window
      if (typeof window === 'undefined') return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }

      const ripple = document.createElement('span');
      ripple.className = 'click-ripple';
      ripple.style.left = `${e.clientX}px`;
      ripple.style.top = `${e.clientY}px`;

      document.body.appendChild(ripple);

      const cleanup = () => {
        if (ripple.parentNode) {
          ripple.parentNode.removeChild(ripple);
        }
      };

      ripple.addEventListener('animationend', cleanup);
      setTimeout(cleanup, 400);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener('touchstart', enableTouchActive);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  return null;
}
