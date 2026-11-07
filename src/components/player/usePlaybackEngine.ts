"use client";

import { useEffect, useRef } from "react";
import { useExecutionStore } from "@/lib/store/execution-store";

export const BASE_STEP_INTERVAL_MS = 500;

export function calculateStepInterval(speed: number): number {
  return BASE_STEP_INTERVAL_MS / (speed || 1);
}

/**
 * High-performance 60fps requestAnimationFrame playback engine hook.
 *
 * Implements:
 * - Frame delta-time accumulation (D-07)
 * - Variable playback speed scaling (0.5x, 1x, 2x, 4x) (D-09)
 * - Automatic pause on final frame (D-08)
 * - Tab backgrounding sleep/pause protection (T-04-02)
 */
export function usePlaybackEngine() {
  const isPlaying = useExecutionStore((state) => state.isPlaying);
  const playbackSpeed = useExecutionStore((state) => state.playbackSpeed);
  const setIsPlaying = useExecutionStore((state) => state.setIsPlaying);
  const stepForward = useExecutionStore((state) => state.stepForward);

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const speedRef = useRef(playbackSpeed);
  speedRef.current = playbackSpeed;

  useEffect(() => {
    // Background tab visibility guard
    const handleVisibilityChange = () => {
      if (typeof document !== "undefined" && document.hidden) {
        if (isPlayingRef.current) {
          setIsPlaying(false);
        }
      }
    };

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    return () => {
      if (typeof document !== "undefined") {
        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange,
        );
      }
    };
  }, [setIsPlaying]);

  useEffect(() => {
    if (!isPlaying) return;

    let rafId: number;
    let lastTime: number | null = null;
    let accumulated = 0;

    const tick = (now: number) => {
      const interval = calculateStepInterval(speedRef.current);

      if (lastTime === null) {
        lastTime = now;
      }

      // Bound delta to 1000ms to avoid runaway burst when resuming
      const delta = Math.min(now - lastTime, 1000);
      lastTime = now;
      accumulated += delta;

      if (accumulated >= interval) {
        const state = useExecutionStore.getState();
        const maxStep = Math.max(0, state.frames.length - 1);

        if (state.currentStep >= maxStep) {
          setIsPlaying(false);
          return;
        }

        stepForward();
        accumulated %= interval;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [isPlaying, setIsPlaying, stepForward]);
}
