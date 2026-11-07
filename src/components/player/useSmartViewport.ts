"use client";

import { useEffect, useRef } from "react";
import { useReactFlow } from "@xyflow/react";
import { useExecutionStore } from "@/lib/store/execution-store";
import { getActiveNodeId } from "@/lib/graph/frame-layout";
import {
  isNodeInSafeViewport,
  ViewportBox,
} from "@/lib/graph/viewport-tracker";

/**
 * Smart Viewport Camera Tracking Hook (PLAY-07, D-12, D-13).
 *
 * Smoothly centers the active node only when it approaches or leaves the
 * visible canvas boundaries, preventing jittery camera movement.
 * Automatically suspends auto-follow if the user manually drags or pans the canvas.
 */
export function useSmartViewport(
  containerRef: React.RefObject<HTMLDivElement | null>,
) {
  const { getNode, setCenter, getViewport } = useReactFlow();

  const currentStep = useExecutionStore((state) => state.currentStep);
  const frames = useExecutionStore((state) => state.frames);
  const autoFollow = useExecutionStore((state) => state.autoFollow);
  const isPlayerOpen = useExecutionStore((state) => state.isPlayerOpen);

  const userSuspendedRef = useRef(false);

  // Resume camera tracking on step change or when autoFollow toggled back on
  useEffect(() => {
    userSuspendedRef.current = false;
  }, [currentStep, autoFollow]);

  useEffect(() => {
    if (!isPlayerOpen || !autoFollow || userSuspendedRef.current) return;
    if (frames.length === 0) return;

    const frame = frames[currentStep];
    const activeId = getActiveNodeId(frame);
    if (!activeId) return;

    const node = getNode(activeId);
    if (!node) return;

    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const flowViewport = getViewport();
    const zoom = flowViewport.zoom || 1;

    // Convert container dimensions into flow coordinate system
    const viewportInFlow: ViewportBox = {
      x: -flowViewport.x / zoom,
      y: -flowViewport.y / zoom,
      width: rect.width / zoom,
      height: rect.height / zoom,
    };

    const isVisible = isNodeInSafeViewport(
      {
        x: node.position.x,
        y: node.position.y,
        width: 64,
        height: 48,
      },
      viewportInFlow,
      80, // padding in flow coordinates
    );

    // Pan camera only when node leaves safe area (D-12)
    if (!isVisible) {
      setCenter(node.position.x + 32, node.position.y + 24, {
        duration: 350,
        zoom: flowViewport.zoom,
      });
    }
  }, [
    currentStep,
    autoFollow,
    isPlayerOpen,
    frames,
    getNode,
    setCenter,
    getViewport,
    containerRef,
  ]);

  const handleMoveStart = () => {
    // User manual drag/pan temporarily suspends auto camera (D-13)
    userSuspendedRef.current = true;
  };

  return {
    onMoveStart: handleMoveStart,
  };
}
