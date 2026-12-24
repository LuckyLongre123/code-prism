"use client";

import React, { useState, useRef } from "react";
import { Maximize2 } from "lucide-react";
import { useExecutionStore } from "@/lib/store/execution-store";
import { useThemeStore } from "@/lib/store/theme-store";
import { getPointerThemeColor } from "@/lib/graph/frame-layout";

export interface PointerBadgeProps {
  name: string;
  nodeId?: string;
  nodeVal?: number | string | null;
  nextVal?: number | string | null;
  onExpand?: (name: string) => void;
  visualizerType?: string;
  visualizerConfig?: { type: string };
  activePointers?: string[];
}

export function PointerBadge({
  name,
  nodeId,
  nodeVal,
  nextVal,
  onExpand,
  visualizerType: propVisualizerType,
  visualizerConfig,
  activePointers,
}: PointerBadgeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mode = visualizerConfig?.type ?? propVisualizerType ?? "linked-list";
  const isImplicitGraph = mode === "implicit-graph";

  const isDark = useThemeStore((state) => state.theme === "dark");
  const normalized = name.toLowerCase();
  const themeColor = getPointerThemeColor(name, isDark);

  let colorClasses = "";
  let badgeStyle: React.CSSProperties = {
    backgroundColor: `${themeColor}22`,
    color: themeColor,
    borderColor: `${themeColor}66`,
  };

  if (normalized === "head" || normalized === "curr" || normalized === "slow") {
    colorClasses = "bg-easy/12 dark:bg-easy/20 text-easy-text border-easy/30 dark:border-easy/40";
    badgeStyle = {};
  } else if (normalized === "fast") {
    colorClasses = "bg-medium/12 dark:bg-medium/20 text-medium-text border-medium/30 dark:border-medium/40";
    badgeStyle = {};
  } else if (normalized === "prev") {
    colorClasses = "bg-lc-blue/12 dark:bg-lc-blue/20 text-lc-blue border-lc-blue/30 dark:border-lc-blue/40";
    badgeStyle = {};
  } else if (normalized.includes("trunc") || normalized.includes("limit")) {
    colorClasses = "bg-medium/12 dark:bg-medium/20 text-medium-text border-medium/40 dark:border-medium/50";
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
    if (onExpand) {
      onExpand(name);
    } else {
      useExecutionStore.getState().setInspectedPointerName(name);
    }
  };

  const nextDisplay =
    nextVal !== null && nextVal !== undefined
      ? `next: Node(val: ${nextVal})`
      : "next: null";

  const valDisplay =
    nodeVal !== undefined
      ? isImplicitGraph
        ? `Value: ${nodeVal ?? "null"}`
        : `val: ${nodeVal ?? "null"}`
      : null;

  const pointersList =
    activePointers && activePointers.length > 0 ? activePointers : [name];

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
        className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-50 min-w-[150px] p-2 rounded-md bg-panel/95 backdrop-blur-md border border-border/80 shadow-2xl text-left font-mono text-[11px] leading-tight transition-all duration-150 pointer-events-auto ${
          isOpen
            ? "opacity-100 scale-100 visible"
            : "opacity-0 scale-95 invisible group-hover:opacity-100 group-hover:scale-100 group-hover:visible"
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-1 mb-1">
          <span className="font-bold uppercase tracking-wide text-foreground">
            {name}
          </span>
          {nodeId && (
            <span className="text-[10px] text-muted font-mono">
              {nodeId}
            </span>
          )}
        </div>

        {valDisplay && (
          <div className="text-muted-fg py-0.5 text-[11px] font-semibold">
            {valDisplay}
          </div>
        )}

        {/* Next Pointer (.next) - Hidden in implicit-graph mode */}
        {!isImplicitGraph && (
          <div className="text-muted py-0.5 text-[10.5px]">
            {nextDisplay}
          </div>
        )}

        {/* Active Tracked Pointers List - Shown in implicit-graph mode */}
        {isImplicitGraph && pointersList.length > 0 && (
          <div className="mt-1 pt-1 border-t border-border/60 text-[10.5px]">
            <span className="text-muted text-[10px] uppercase font-semibold block mb-0.5">
              Active Pointers:
            </span>
            <div className="flex flex-wrap gap-1">
              {pointersList.map((p) => {
                const pColor = getPointerThemeColor(p, isDark);
                return (
                  <span
                    key={p}
                    className="inline-flex items-center px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold uppercase shadow-2xs border"
                    style={{
                      color: pColor,
                      backgroundColor: `${pColor}22`,
                      borderColor: `${pColor}55`,
                    }}
                  >
                    {p}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Expand Button for Resizable Inspector - Hidden in implicit-graph mode */}
        {!isImplicitGraph && (
          <button
            type="button"
            onClick={handleExpand}
            onTouchEnd={handleExpand}
            className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded bg-panel-border hover:bg-panel-hover active:bg-panel-hover px-2 py-1.5 text-[10.5px] text-foreground font-semibold transition-colors cursor-pointer border border-border/60 pointer-events-auto touch-manipulation"
          >
            <Maximize2 className="h-3 w-3" />
            <span>Expand</span>
          </button>
        )}
      </div>
    </div>
  );
}
