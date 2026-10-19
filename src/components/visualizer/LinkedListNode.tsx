import React from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { PointerBadge } from './PointerBadge';
import { CustomFlowNode } from '@/lib/graph/layout';

function LinkedListNodeComponent({ data }: NodeProps<CustomFlowNode>) {
  const { val, pointers = [], isNull, isActive, activePointerColor } = data;

  const activeStyle = isActive
    ? {
        borderColor: activePointerColor || '#22c55e',
        boxShadow: `0 0 16px ${activePointerColor || '#22c55e'}55`,
      }
    : undefined;

  if (isNull) {
    return (
      <div
        style={activeStyle}
        className={`relative flex h-10 w-14 items-center justify-center rounded-md border border-dashed border-border/80 bg-background/40 text-muted select-none shadow-2xs transition-all ${
          isActive ? 'ring-2 ring-offset-2 ring-offset-background' : ''
        }`}
      >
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

  const activeClasses = isActive
    ? 'ring-2 ring-offset-2 ring-offset-background scale-105 z-10'
    : 'hover:border-easy/60';

  return (
    <div
      style={activeStyle}
      className={`relative flex h-12 w-16 items-center justify-center rounded-lg border border-border bg-panel text-foreground shadow-sm transition-all duration-200 ${activeClasses}`}
    >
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

export const LinkedListNode = React.memo(LinkedListNodeComponent);
