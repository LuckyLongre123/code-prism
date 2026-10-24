import React from 'react';
import { BaseEdge, EdgeProps } from '@xyflow/react';

/**
 * Custom curved edge component for linked list cycle back-edges and self-loops.
 * Renders a smooth, distinct arc below or above nodes rather than crossing through node bodies.
 */
function CycleEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  style,
  markerEnd,
  className,
}: EdgeProps & { className?: string }) {
  const isSelfLoop = Math.abs(sourceX - targetX) < 10 && Math.abs(sourceY - targetY) < 10;

  let path = '';

  if (isSelfLoop) {
    // Loop arched above the node from source-top to target-top (VIZ-04, D-10)
    const loopRadius = 24;
    path = `M ${sourceX - 8} ${sourceY} C ${sourceX - loopRadius * 1.5} ${sourceY - loopRadius * 2.2}, ${sourceX + loopRadius * 1.5} ${sourceY - loopRadius * 2.2}, ${sourceX + 8} ${sourceY}`;
  } else {
    // Arc curving downward below the horizontal line of nodes
    const dx = Math.abs(sourceX - targetX);
    const arcHeight = Math.max(50, Math.min(120, dx * 0.22 + 40));

    const cp1X = sourceX;
    const cp1Y = sourceY + arcHeight;
    const cp2X = targetX;
    const cp2Y = targetY + arcHeight;

    path = `M ${sourceX} ${sourceY} C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${targetX} ${targetY}`;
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
