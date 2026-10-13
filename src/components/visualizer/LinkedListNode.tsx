import React from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { PointerBadge } from './PointerBadge';
import { CustomFlowNode } from '@/lib/graph/layout';

export function LinkedListNode({ data }: NodeProps<CustomFlowNode>) {
  const { val, pointers = [], isNull } = data;

  if (isNull) {
    return (
      <div className="relative flex h-10 w-14 items-center justify-center rounded-md border border-dashed border-border/80 bg-background/40 text-muted select-none shadow-2xs">
        {/* Floating Pointer Badges above null node */}
        {pointers.length > 0 && (
          <div className="absolute -top-6 flex w-full items-center justify-center gap-1 pointer-events-none">
            {pointers.map((pointerName) => (
              <PointerBadge key={pointerName} name={pointerName} />
            ))}
          </div>
        )}

        {/* Target Handle (Left Edge - Linear input from predecessor) */}
        <Handle
          type="target"
          position={Position.Left}
          id="target-left"
          className="!h-2 !w-2 !border-none !bg-border"
        />

        <span className="font-mono text-xs italic text-muted/70">
          null
        </span>
      </div>
    );
  }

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

      {/* Target Handle (Left Edge - Linear input) */}
      <Handle
        type="target"
        position={Position.Left}
        id="target-left"
        className="!h-2 !w-2 !border-none !bg-border hover:!bg-easy transition-colors"
      />

      {/* Target Handle (Top Edge - Self-loop input) */}
      <Handle
        type="target"
        position={Position.Top}
        id="target-top"
        className="!h-1 !w-1 !border-none !bg-transparent opacity-0 pointer-events-none"
      />

      {/* Target Handle (Bottom Edge - Cycle back-edge input) */}
      <Handle
        type="target"
        position={Position.Bottom}
        id="target-bottom"
        className="!h-1 !w-1 !border-none !bg-transparent opacity-0 pointer-events-none"
      />

      {/* Centered Node Monospace Value */}
      <span className="font-mono text-sm font-semibold tracking-tight text-foreground select-none">
        {val}
      </span>

      {/* Source Handle (Right Edge - Linear output) */}
      <Handle
        type="source"
        position={Position.Right}
        id="source-right"
        className="!h-2 !w-2 !border-none !bg-border hover:!bg-easy transition-colors"
      />

      {/* Source Handle (Top Edge - Self-loop output) */}
      <Handle
        type="source"
        position={Position.Top}
        id="source-top"
        className="!h-1 !w-1 !border-none !bg-transparent opacity-0 pointer-events-none"
      />

      {/* Source Handle (Bottom Edge - Cycle back-edge output) */}
      <Handle
        type="source"
        position={Position.Bottom}
        id="source-bottom"
        className="!h-1 !w-1 !border-none !bg-transparent opacity-0 pointer-events-none"
      />
    </div>
  );
}
