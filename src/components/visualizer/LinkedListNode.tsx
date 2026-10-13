import React from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { PointerBadge } from './PointerBadge';
import { CustomFlowNode } from '@/lib/graph/layout';

export function LinkedListNode({ data }: NodeProps<CustomFlowNode>) {
  const { val, pointers = [] } = data;

  return (
    <div className="relative flex h-12 w-16 items-center justify-center rounded-lg border border-border bg-panel text-foreground shadow-sm transition-all hover:border-easy/60">
      {/* Floating Pointer Badges above the node */}
      {pointers.length > 0 && (
        <div className="absolute -top-6 flex w-full items-center justify-center gap-1 pointer-events-none">
          {pointers.map((pointerName) => (
            <PointerBadge key={pointerName} name={pointerName} />
          ))}
        </div>
      )}

      {/* Target Handle (Left Edge) */}
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-none !bg-border hover:!bg-easy transition-colors"
      />

      {/* Centered Node Monospace Value */}
      <span className="font-mono text-sm font-semibold tracking-tight text-foreground select-none">
        {val}
      </span>

      {/* Source Handle (Right Edge) */}
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-none !bg-border hover:!bg-easy transition-colors"
      />
    </div>
  );
}
