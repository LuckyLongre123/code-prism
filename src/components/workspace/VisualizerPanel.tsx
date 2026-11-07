"use client";

import React, { useEffect, useRef } from "react";
import { useExecutionStore } from "@/lib/store/execution-store";
import { EmptyState } from "./EmptyState";

interface VisualizerPanelProps {
  children: React.ReactNode;
  isDebugModeOverride?: boolean;
  onDebugModeActivated?: () => void;
  className?: string;
}

export function VisualizerPanel({
  children,
  isDebugModeOverride,
  onDebugModeActivated,
  className = "",
}: VisualizerPanelProps) {
  const storeDebugMode = useExecutionStore((s) => s.isDebugMode);
  const isDebugMode =
    isDebugModeOverride !== undefined ? isDebugModeOverride : storeDebugMode;
  const prevDebugModeRef = useRef(isDebugMode);

  useEffect(() => {
    if (!prevDebugModeRef.current && isDebugMode) {
      // Auto-trigger full screen on mobile/tablet (< 1024px) when entering debug mode
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        useExecutionStore.getState().setVisualizerFullscreen(true);
      }
      // On isDebugMode flip to true, trigger next tick callback
      const timer = setTimeout(() => {
        onDebugModeActivated?.();
      }, 50);
      return () => clearTimeout(timer);
    }
    prevDebugModeRef.current = isDebugMode;
  }, [isDebugMode, onDebugModeActivated]);

  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      {/* Gated Canvas Wrapper - always mounted in DOM for ResizeObserver / fitView */}
      <div
        aria-hidden={!isDebugMode}
        className={
          !isDebugMode
            ? "invisible pointer-events-none opacity-0 transition-opacity duration-150 absolute inset-0"
            : "relative h-full w-full"
        }
      >
        {children}
      </div>

      {/* Empty State Overlay when not debugging */}
      {!isDebugMode && <EmptyState />}
    </div>
  );
}

export default VisualizerPanel;
