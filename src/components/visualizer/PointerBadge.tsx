'use client';

import React, { useState, useRef } from 'react';
import { Maximize2 } from 'lucide-react';
import { useExecutionStore } from '@/lib/store/execution-store';
import { getPointerThemeColor } from '@/lib/graph/frame-layout';

export interface PointerBadgeProps {
  name: string;
  nodeId?: string;
  nodeVal?: number | string | null;
  nextVal?: number | string | null;
  onExpand?: (nodeId: string) => void;
}

export function PointerBadge({
  name,
  nodeId,
  nodeVal,
  nextVal,
  onExpand,
}: PointerBadgeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const normalized = name.toLowerCase();
  const themeColor = getPointerThemeColor(name);

  let colorClasses = '';
  let badgeStyle: React.CSSProperties = {
    backgroundColor: `${themeColor}22`,
    color: themeColor,
    borderColor: `${themeColor}66`,
  };

  if (normalized === 'head' || normalized === 'curr' || normalized === 'slow') {
    colorClasses = 'bg-easy/20 text-easy border-easy/40';
    badgeStyle = {};
  } else if (normalized === 'fast') {
    colorClasses = 'bg-medium/20 text-medium border-medium/40';
    badgeStyle = {};
  } else if (normalized === 'prev') {
    colorClasses = 'bg-lc-blue/20 text-lc-blue border-lc-blue/40';
    badgeStyle = {};
  } else if (normalized.includes('trunc') || normalized.includes('limit')) {
    colorClasses = 'bg-medium/20 text-medium border-medium/50';
    badgeStyle = {};
  }

  const handleMouseEnter = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => {
      setIsOpen(true);
    }, 150); // 150ms debounce delay (D-13)
  };

  const handleMouseLeave = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => {
      setIsOpen(false);
    }, 100);
  };

  const handleExpand = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    if (nodeId) {
      if (onExpand) {
        onExpand(nodeId);
      } else {
        useExecutionStore.getState().setInspectedNodeId(nodeId);
      }
    }
  };

  const nextDisplay =
    nextVal !== null && nextVal !== undefined
      ? `next: Node(val: ${nextVal})`
      : 'next: null';

  const valDisplay = nodeVal !== undefined ? `val: ${nodeVal ?? 'null'}` : null;

  return (
    <div
      className="relative group inline-block"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={(e) => {
        e.stopPropagation();
        setIsOpen((prev) => !prev);
      }}
    >
      <span
        style={badgeStyle}
        className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider shadow-xs cursor-pointer select-none transition-transform hover:scale-105 ${colorClasses}`}
      >
        {name}
      </span>

      {/* Structured Tooltip Popover (VARS-02, D-13, D-14) */}
      <div
        className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-50 min-w-[150px] p-2 rounded-md bg-zinc-900/95 backdrop-blur-md border border-zinc-700/80 shadow-2xl text-left font-mono text-[11px] leading-tight transition-all duration-150 pointer-events-auto ${
          isOpen
            ? 'opacity-100 scale-100 visible'
            : 'opacity-0 scale-95 invisible group-hover:opacity-100 group-hover:scale-100 group-hover:visible'
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-zinc-700/60 pb-1 mb-1">
          <span className="font-bold uppercase tracking-wide text-zinc-200">
            {name}
          </span>
          {nodeId && (
            <span className="text-[10px] text-zinc-400 font-mono">
              {nodeId}
            </span>
          )}
        </div>

        {valDisplay && (
          <div className="text-zinc-300 py-0.5 text-[11px] font-semibold">
            {valDisplay}
          </div>
        )}

        <div className="text-zinc-400 py-0.5 text-[10.5px]">
          {nextDisplay}
        </div>

        {/* Expand Button for Resizable Inspector */}
        <button
          type="button"
          onClick={handleExpand}
          onTouchEnd={handleExpand}
          className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 px-2 py-1.5 text-[10.5px] text-zinc-200 font-semibold transition-colors cursor-pointer border border-zinc-700/60 pointer-events-auto touch-manipulation"
        >
          <Maximize2 className="h-3 w-3" />
          <span>Expand</span>
        </button>
      </div>
    </div>
  );
}
