import React from "react";
import { Handle, Position, NodeProps } from "@xyflow/react";
import { PointerBadge } from "./PointerBadge";
import { CustomFlowNode } from "@/lib/graph/layout";
import { useExecutionStore } from "@/lib/store/execution-store";
import { useThemeStore } from "@/lib/store/theme-store";

function LinkedListNodeComponent({ id, data }: NodeProps<CustomFlowNode>) {
  const {
    val,
    pointers = [],
    isNull,
    isActive,
    activePointerColor,
    isOrphaned,
    invalidValueMessage,
    nextVal,
  } = data as any;

  const isDark = useThemeStore((state) => state.theme === "dark");
  const ringColor = activePointerColor || (isDark ? "#00b8a3" : "#007a6c");
  const activeStyle = isActive
    ? isDark
      ? {
          borderColor: ringColor,
          boxShadow: `0 0 16px ${ringColor}55`,
          transform: "scale(1.04)",
        }
      : {
          borderColor: ringColor,
          boxShadow: `0 0 0 3px ${ringColor}22, 0 4px 12px rgba(31, 35, 40, 0.08)`,
          transform: "scale(1.04)",
        }
    : undefined;

  if (isNull) {
    return (
      <div
        style={activeStyle}
        className={`relative flex h-10 w-14 items-center justify-center rounded-md border border-dashed border-border/80 bg-panel text-muted select-none shadow-2xs transition-all ${
          isActive ? "ring-2 ring-offset-2 ring-offset-background" : ""
        }`}
      >
        {/* Floating Pointer Badges above null node */}
        {pointers.length > 0 && (
          <div className="absolute -top-6 flex w-full items-center justify-center gap-1 z-30">
            {pointers.map((pointerName: string) => (
              <PointerBadge
                key={pointerName}
                name={pointerName}
                nodeId="null"
                nodeVal={null}
                nextVal={null}
                visualizerType="linked-list"
                activePointers={pointers}
              />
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

        {/* Target Handle (Top Edge - Multi-rank cross connection) */}
        <Handle
          type="target"
          position={Position.Top}
          id="target-top"
          className="!h-1 !w-1 !border-none !bg-transparent opacity-0 pointer-events-none"
        />

        {/* Target Handle (Bottom Edge - Multi-rank cross connection) */}
        <Handle
          type="target"
          position={Position.Bottom}
          id="target-bottom"
          className="!h-1 !w-1 !border-none !bg-transparent opacity-0 pointer-events-none"
        />

        <span className="font-mono text-xs italic text-muted/70">null</span>
      </div>
    );
  }

  const orphanedClasses = isOrphaned
    ? "border-dashed border-amber-500/80 bg-amber-100/70 text-amber-900 dark:bg-amber-950/20 dark:text-amber-200"
    : "border-border bg-panel text-foreground";

  const activeClasses = isActive
    ? "ring-2 ring-offset-2 ring-offset-background scale-105 z-10"
    : "hover:border-easy/60";

  return (
    <div
      style={activeStyle}
      onClick={() => useExecutionStore.getState().setInspectedNodeId(id)}
      className={`relative flex h-12 w-16 items-center justify-center rounded-lg border shadow-xs dark:shadow-sm transition-all duration-200 cursor-pointer ${orphanedClasses} ${activeClasses}`}
    >
      {/* Orphaned Badge */}
      {isOrphaned && (
        <span className="absolute -top-3.5 right-0 rounded bg-amber-100/90 dark:bg-amber-500/20 px-1 py-0.2 text-[9px] font-mono font-medium text-amber-900 dark:text-amber-400 border border-amber-500/50 dark:border-amber-500/40">
          unreachable
        </span>
      )}

      {/* Invalid .next Assignment Error Badge */}
      {invalidValueMessage && (
        <div className="absolute -bottom-6 flex items-center gap-1 rounded bg-red-950/90 border border-red-500/60 px-1.5 py-0.5 text-[10px] font-mono text-red-300 shadow-md whitespace-nowrap z-30 animate-pulse">
          {invalidValueMessage}
        </div>
      )}

      {/* Floating Pointer Badges above the node */}
      {pointers.length > 0 && (
        <div className="absolute -top-6 flex w-full items-center justify-center gap-1 z-30">
          {pointers.map((pointerName: string) => (
            <PointerBadge
              key={pointerName}
              name={pointerName}
              nodeId={id}
              nodeVal={val}
              nextVal={nextVal}
              visualizerType="linked-list"
              activePointers={pointers}
            />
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
      <span className="font-mono text-sm font-semibold tracking-tight select-none">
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
