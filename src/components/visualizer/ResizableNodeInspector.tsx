'use client';

import { getPointerThemeColor } from '@/lib/graph/frame-layout';
import { useExecutionStore } from '@/lib/store/execution-store';
import {
    ArrowRight,
    Compass,
    Database,
    GripHorizontal,
    History,
    Layers,
    Minus,
    X
} from 'lucide-react';
import React, { useState } from 'react';
import { motion, useDragControls } from 'framer-motion';
import { usePanelResize, PanelResizeGrip } from '@/lib/hooks/usePanelResize';

export interface ResizableNodeInspectorProps {
  containerRef?: React.RefObject<HTMLDivElement | null>;
}

export function ResizableNodeInspector({ containerRef }: ResizableNodeInspectorProps = {}) {
  const inspectedNodeId = useExecutionStore((state) => state.inspectedNodeId);
  const setInspectedNodeId = useExecutionStore((state) => state.setInspectedNodeId);
  const frames = useExecutionStore((state) => state.frames);
  const currentStep = useExecutionStore((state) => state.currentStep);

  const [isMinimized, setIsMinimized] = useState(false);
  const dragControls = useDragControls();

  const isMobileScreen = typeof window !== 'undefined' && window.innerWidth < 640;
  const defaultWidth = typeof window !== 'undefined'
    ? isMobileScreen
      ? Math.min(340, window.innerWidth - 24)
      : 340
    : 340;
  const defaultHeight = isMobileScreen ? 280 : 320;

  const containerW =
    containerRef?.current?.clientWidth ??
    (typeof window !== 'undefined' ? window.innerWidth * 0.5 : 800);

  const defaultX = typeof window !== 'undefined'
    ? isMobileScreen
      ? Math.max(12, Math.round((window.innerWidth - defaultWidth) / 2))
      : Math.max(20, Math.min(350, Math.round(containerW - defaultWidth - 20)))
    : 350;
  const defaultY = isMobileScreen ? 16 : 20;

  const {
    size,
    setSize,
    handleResizeRight,
    handleResizeBottom,
    handleResizeBottomRight,
  } = usePanelResize({
    initialWidth: defaultWidth,
    initialHeight: defaultHeight,
    minWidth: 260,
    minHeight: 180,
    maxWidth: 700,
    maxHeight: 700,
  });

  if (!inspectedNodeId) return null;

  const activeFrame = frames && frames.length > 0 ? frames[currentStep] : undefined;
  const node = activeFrame?.nodes?.[inspectedNodeId];
  const pointers = activeFrame?.pointers ?? {};

  // Find all pointers currently referencing this node
  const activePointers = Object.entries(pointers)
    .filter(([, targetId]) => targetId === inspectedNodeId)
    .map(([name]) => name);

  // Compute historical value transitions across steps for this node
  const valueHistory: { step: number; line: number; val: number; nextId: string | null }[] = [];
  if (frames && frames.length > 0) {
    frames.forEach((f) => {
      const n = f.nodes?.[inspectedNodeId];
      if (n) {
        const last = valueHistory[valueHistory.length - 1];
        if (!last || last.val !== n.value || last.nextId !== n.nextId) {
          valueHistory.push({
            step: f.step,
            line: f.line,
            val: n.value,
            nextId: n.nextId,
          });
        }
      }
    });
  }

  return (
    <motion.div
      key={`node-inspector-${inspectedNodeId}`}
      drag
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragConstraints={containerRef}
      dragElastic={0.05}
      className="nodrag absolute z-[70] select-none shadow-2xl pointer-events-auto"
      style={{
        top: defaultY,
        left: defaultX,
        width: isMobileScreen
          ? Math.min(size.width, typeof window !== 'undefined' ? window.innerWidth - 24 : size.width)
          : size.width,
        height: isMinimized ? 'auto' : size.height,
        maxWidth: 'calc(100% - 24px)',
        maxHeight: 'calc(100% - 32px)',
      }}
    >
      <div className="flex h-full flex-col rounded-lg border border-[#3A3A3A] bg-[#262626]/95 backdrop-blur-md text-foreground font-mono overflow-hidden shadow-2xl pointer-events-auto">
        {/* Header with Drag Handle, Title & Window Controls */}
        <div
          onPointerDown={(e) => {
            const target = e.target as HTMLElement;
            if (target.closest('button, input, select, [role="button"]')) return;
            dragControls.start(e);
          }}
          style={{ touchAction: 'none' }}
          className="node-inspector-drag-handle flex items-center justify-between border-b border-[#3A3A3A] bg-black/40 px-3 py-2 text-xs cursor-grab active:cursor-grabbing pointer-events-auto select-none gap-2"
        >
          <div className="flex items-center gap-2 min-w-0">
            <GripHorizontal className="h-3.5 w-3.5 text-muted shrink-0 pointer-events-none" />
            <Database className="h-3.5 w-3.5 text-easy shrink-0 pointer-events-none" />
            <span className="font-semibold text-foreground truncate pointer-events-none">
              Node Inspector — {inspectedNodeId}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0 pointer-events-auto z-20">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMinimized(!isMinimized);
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                setIsMinimized(!isMinimized);
              }}
              className="rounded-md p-2 sm:p-1 text-muted hover:bg-white/10 hover:text-foreground active:bg-white/20 transition-colors cursor-pointer touch-manipulation pointer-events-auto"
              title={isMinimized ? 'Expand' : 'Minimize'}
              aria-label={isMinimized ? 'Expand' : 'Minimize'}
            >
              <Minus className="h-4 w-4 sm:h-3 sm:w-3" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setInspectedNodeId(null);
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                setInspectedNodeId(null);
              }}
              className="rounded-md p-2 sm:p-1 text-muted hover:bg-white/10 hover:text-red-400 active:bg-red-500/20 active:text-red-400 transition-colors cursor-pointer touch-manipulation pointer-events-auto relative z-30"
              title="Close Inspector"
              aria-label="Close Inspector"
            >
              <X className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            </button>
          </div>
        </div>

        {/* Inspector Body Content */}
        {!isMinimized && (
          <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
            {/* Primary Properties */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-md border border-[#3A3A3A] bg-black/20 p-2">
                <span className="text-[10px] uppercase font-bold text-muted block mb-1">
                  Value (.val)
                </span>
                <span className="text-base font-bold text-foreground">
                  {node ? node.value : 'N/A'}
                </span>
              </div>

              <div className="rounded-md border border-[#3A3A3A] bg-black/20 p-2">
                <span className="text-[10px] uppercase font-bold text-muted block mb-1">
                  Next Pointer (.next)
                </span>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground truncate">
                  {node?.nextId ? (
                    <>
                      <ArrowRight className="h-3 w-3 text-easy shrink-0" />
                      <span className="truncate">{node.nextId}</span>
                    </>
                  ) : (
                    <span className="italic text-muted/60">null</span>
                  )}
                </div>
              </div>
            </div>

            {/* Referencing Pointers */}
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-muted mb-1.5">
                <Compass className="h-3 w-3 text-easy" />
                <span>Active Pointer References</span>
              </div>
              {activePointers.length === 0 ? (
                <div className="rounded-md border border-[#3A3A3A]/60 bg-black/10 p-2 text-center text-muted/60 italic text-[11px]">
                  No pointers currently targeting this node
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {activePointers.map((pName) => {
                    const color = getPointerThemeColor(pName);
                    return (
                      <span
                        key={pName}
                        className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider border shadow-xs"
                        style={{
                          color,
                          backgroundColor: `${color}18`,
                          borderColor: `${color}40`,
                        }}
                      >
                        {pName}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Reachability & Heap Status */}
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-muted mb-1.5">
                <Layers className="h-3 w-3 text-medium" />
                <span>Memory & Reachability</span>
              </div>
              <div className="rounded-md border border-[#3A3A3A] bg-black/20 p-2 space-y-1 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-muted">Heap Identifier:</span>
                  <span className="text-foreground font-semibold">{inspectedNodeId}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Reachability Status:</span>
                  {node?.isOrphaned ? (
                    <span className="text-amber-400 font-semibold">Orphaned (Severed)</span>
                  ) : (
                    <span className="text-emerald-400 font-semibold">Reachable</span>
                  )}
                </div>
                {node?.invalidValueMessage && (
                  <div className="flex items-center justify-between text-red-400">
                    <span>Violation:</span>
                    <span className="truncate max-w-[180px]">{node.invalidValueMessage}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Value Transition History Across Steps */}
            {valueHistory.length > 1 && (
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-muted mb-1.5">
                  <History className="h-3 w-3 text-sky-400" />
                  <span>State History ({valueHistory.length} states)</span>
                </div>
                <div className="rounded-md border border-[#3A3A3A] bg-black/20 p-2 space-y-1.5 max-h-[100px] overflow-y-auto">
                  {valueHistory.map((h, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-[10.5px] border-b border-[#3A3A3A]/40 pb-1 last:border-none last:pb-0"
                    >
                      <span className="text-muted">Step {h.step} (L{h.line}):</span>
                      <span className="text-foreground font-semibold">
                        val = {h.val}, next = {h.nextId || 'null'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      {!isMinimized && (
        <PanelResizeGrip
          onResizeBottomRight={handleResizeBottomRight}
          onResizeRight={handleResizeRight}
          onResizeBottom={handleResizeBottom}
        />
      )}
    </motion.div>
  );
}
