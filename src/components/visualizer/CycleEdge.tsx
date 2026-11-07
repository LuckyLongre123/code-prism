import React from "react";
import { BaseEdge, EdgeProps, getSmoothStepPath } from "@xyflow/react";

/**
 * Custom edge component for linked list cycle back-edges and self-loops.
 * Renders an upward loop for self-loops and smoothstep orthogonal paths for back-edges,
 * ensuring clean routing around nodes without crossing through node bodies.
 */
function CycleEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  className,
}: EdgeProps & { className?: string }) {
  const isSelfLoop =
    Math.abs(sourceX - targetX) < 10 && Math.abs(sourceY - targetY) < 10;

  let path = "";

  if (isSelfLoop) {
    // Loop arched above the node from source-top to target-top (VIZ-04, D-10)
    const loopRadius = 24;
    path = `M ${sourceX - 8} ${sourceY} C ${sourceX - loopRadius * 1.5} ${sourceY - loopRadius * 2.2}, ${sourceX + loopRadius * 1.5} ${sourceY - loopRadius * 2.2}, ${sourceX + 8} ${sourceY}`;
  } else {
    // Render clean orthogonal smoothstep path with rounded corners that route around nodes
    const distance = Math.abs(sourceX - targetX);
    const offset = Math.min(
      75,
      Math.max(38, 32 + Math.round(distance / 250) * 10),
    );
    const [smoothPath] = getSmoothStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      borderRadius: 16,
      offset,
    });
    path = smoothPath;
  }

  return (
    <BaseEdge
      id={id}
      path={path}
      style={style}
      markerEnd={markerEnd}
      className={className}
    />
  );
}

export const CycleEdge = React.memo(CycleEdgeComponent);
