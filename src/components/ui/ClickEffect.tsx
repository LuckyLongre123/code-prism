'use client';

import { useEffect } from 'react';

/**
 * Global lightweight click burst ripple effect.
 * Creates an instantaneous visual micro-animation at pointerdown coordinates
 * without triggering React re-renders or layout recalculations.
 */
export function ClickEffect() {
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      // Don't trigger if user dragged or scrolled, or prefers reduced motion
      if (e.clientX === 0 && e.clientY === 0) return;
      if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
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
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  return null;
}
