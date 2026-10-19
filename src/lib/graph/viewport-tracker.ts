export interface ViewportBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface NodePoint {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

/**
 * Determines whether a node is comfortably visible within the safe viewport area.
 * Prevents camera jitter when stepping through nodes that are already visible (D-12).
 */
export function isNodeInSafeViewport(
  node: NodePoint,
  viewport: ViewportBox,
  padding = 60
): boolean {
  const nodeW = node.width ?? 64;
  const nodeH = node.height ?? 48;

  const minX = viewport.x + padding;
  const maxX = viewport.x + viewport.width - nodeW - padding;
  const minY = viewport.y + padding;
  const maxY = viewport.y + viewport.height - nodeH - padding;

  return (
    node.x >= minX &&
    node.x <= maxX &&
    node.y >= minY &&
    node.y <= maxY
  );
}
