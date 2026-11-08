"use client";

import React, { useState, useEffect } from "react";
import { motion, useDragControls } from "framer-motion";
import {
  Database,
  GripHorizontal,
  Minus,
  Square,
  X,
  Layers,
} from "lucide-react";
import { useExecutionStore } from "@/lib/store/execution-store";
import { usePanelResize, PanelResizeGrip } from "@/lib/hooks/usePanelResize";
import { SerializedMapEntry, Frame } from "@/types";

export interface FloatingHashMapPanelProps {
  containerRef?: React.RefObject<HTMLDivElement | null>;
  isDebugMode?: boolean;
  isOpen?: boolean;
  frames?: Frame[];
  onClose?: () => void;
}

export function FloatingHashMapPanel({
  containerRef,
  isDebugMode = true,
  isOpen: propIsOpen,
  frames: propFrames,
  onClose,
}: FloatingHashMapPanelProps) {
  const dragControls = useDragControls();
  const [isMinimized, setIsMinimized] = useState(false);

  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth < 768;
  });

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const storeIsOpen = useExecutionStore((state) => state.isFloatingHashMapOpen);
  const isFloatingHashMapOpen =
    propIsOpen !== undefined ? propIsOpen : storeIsOpen;
  const setIsFloatingHashMapOpen = useExecutionStore(
    (state) => state.setIsFloatingHashMapOpen,
  );

  const storeFrames = useExecutionStore((state) => state.frames);
  const frames = propFrames ?? storeFrames;
  const currentStep = useExecutionStore((state) => state.currentStep);
  const activeFrame =
    frames && frames.length > 0 ? frames[currentStep] : undefined;

  const mapsData: Record<string, SerializedMapEntry[]> =
    activeFrame?._maps ?? {};
  const mapNames = Object.keys(mapsData);
  const [selectedMapName, setSelectedMapName] = useState<string>(
    mapNames.length > 0 ? mapNames[0] : "",
  );

  // Sync selected map name if maps change
  useEffect(() => {
    if (
      mapNames.length > 0 &&
      (!selectedMapName || !mapsData[selectedMapName])
    ) {
      setSelectedMapName(mapNames[0]);
    }
  }, [mapNames, selectedMapName, mapsData]);

  const activeEntries: SerializedMapEntry[] =
    selectedMapName && mapsData[selectedMapName]
      ? mapsData[selectedMapName]
      : [];

  const defaultWidth = 320;
  const defaultHeight = 220;

  const containerW =
    containerRef?.current?.clientWidth ??
    (typeof window !== "undefined" ? window.innerWidth : 1200);

  // Position on desktop (top-left quadrant, avoiding the centered Code Panel)
  const defaultX = 20;
  const defaultY = 60;

  const {
    size,
    handleResizeRight,
    handleResizeBottom,
    handleResizeBottomRight,
  } = usePanelResize({
    initialWidth: defaultWidth,
    initialHeight: defaultHeight,
    minWidth: 260,
    minHeight: 140,
    maxWidth: 600,
    maxHeight: 500,
  });

  // Strict visibility guard
  if (!isDebugMode || !isFloatingHashMapOpen) {
    return null;
  }

  const formatValString = (val: unknown): string => {
    if (val === null) return "null";
    if (val === undefined) return "undefined";
    if (typeof val === "object") {
      try {
        return JSON.stringify(val);
      } catch {
        return String(val);
      }
    }
    return String(val);
  };

  const headerContent = (
    <div
      onPointerDown={(e) => {
        const target = e.target as HTMLElement;
        if (target.closest('button, input, select, [role="button"]')) return;
        dragControls.start(e);
      }}
      style={{ touchAction: "none" }}
      className="flex items-center justify-between border-b border-border/70 bg-background/50 px-3 py-2 text-xs cursor-grab active:cursor-grabbing pointer-events-auto select-none gap-2 shrink-0"
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <GripHorizontal className="h-3.5 w-3.5 text-muted shrink-0 pointer-events-none" />
        <Database className="h-3.5 w-3.5 text-amber-400 shrink-0 pointer-events-none" />
        <span className="font-semibold text-foreground text-xs truncate pointer-events-none">
          HashMap
        </span>
        {mapNames.length > 0 && (
          <span
            className="rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-400 px-1.5 py-0.2 text-[10px] font-mono font-medium shrink-0"
            title={`Active map size: ${activeEntries.length}`}
          >
            {activeEntries.length}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0 pointer-events-auto z-20">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsMinimized((prev) => !prev);
          }}
          className="rounded p-1 text-muted hover:bg-panel-hover hover:text-foreground transition-colors cursor-pointer"
          title={isMinimized ? "Expand panel" : "Minimize panel"}
          aria-label={isMinimized ? "Expand panel" : "Minimize panel"}
        >
          {isMinimized ? (
            <Square className="h-3 w-3" />
          ) : (
            <Minus className="h-3 w-3" />
          )}
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsFloatingHashMapOpen(false);
            onClose?.();
          }}
          className="rounded p-1 text-muted hover:bg-hard/20 hover:text-hard transition-colors cursor-pointer"
          title="Close HashMap Panel"
          aria-label="Close HashMap Panel"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  const bodyContent = !isMinimized && (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-mono text-xs">
      {/* Tab bar if multiple Maps exist */}
      {mapNames.length > 1 && (
        <div className="flex items-center gap-1 px-2.5 py-1.5 border-b border-border/40 bg-panel-border/30 overflow-x-auto scrollbar-hide">
          {mapNames.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setSelectedMapName(name)}
              className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors cursor-pointer shrink-0 ${
                selectedMapName === name
                  ? "bg-amber-400/20 text-amber-400 font-bold border border-amber-400/50"
                  : "text-muted hover:text-foreground hover:bg-panel-border"
              }`}
            >
              {name} ({mapsData[name]?.length ?? 0})
            </button>
          ))}
        </div>
      )}

      {/* Entries table */}
      <div className="flex-1 overflow-y-auto p-2">
        {activeEntries.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[120px] py-6 text-center select-none">
            <div className="h-9 w-9 rounded-full bg-zinc-800/80 border border-zinc-700/60 flex items-center justify-center mb-2 text-zinc-400">
              <Database className="h-4 w-4" />
            </div>
            <p className="text-xs font-medium text-zinc-300">Map is empty</p>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              No entries recorded in this execution step
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <div className="grid grid-cols-2 px-2 py-1 text-[10px] text-muted-foreground/80 font-sans uppercase font-bold border-b border-border/40 select-none">
              <span>Key [type]</span>
              <span>Value [type]</span>
            </div>
            {activeEntries.map((entry, idx) => (
              <div
                key={`map-entry-${entry.key}-${idx}`}
                className="grid grid-cols-2 items-center px-2 py-1.5 rounded bg-panel-border/30 border border-border/40 hover:bg-panel-border/50 transition-colors"
              >
                <div className="flex items-center gap-1.5 min-w-0 pr-1">
                  <span
                    className="font-semibold text-foreground truncate"
                    title={entry.key}
                  >
                    {entry.key}
                  </span>
                  <span className="bg-zinc-800 text-zinc-400 text-xs px-1 rounded font-mono shrink-0 select-none border border-zinc-700/50">
                    [{entry.keyType}]
                  </span>
                </div>
                <div className="flex items-center gap-1.5 min-w-0 pl-1 border-l border-border/40">
                  <span
                    className="font-semibold text-amber-400 dark:text-amber-300 truncate"
                    title={formatValString(entry.val)}
                  >
                    {formatValString(entry.val)}
                  </span>
                  <span className="bg-zinc-800 text-zinc-400 text-xs px-1 rounded font-mono shrink-0 select-none border border-zinc-700/50">
                    [{entry.valType}]
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  // Mobile layout (< 768px): Bottom sheet
  if (isMobile) {
    return (
      <div className="fixed inset-x-2 bottom-16 z-[55] flex flex-col max-h-[45vh] rounded-xl border border-border/80 bg-panel/95 backdrop-blur-md shadow-2xl overflow-hidden select-none animate-in fade-in slide-in-from-bottom-2 pointer-events-auto">
        {headerContent}
        {bodyContent}
      </div>
    );
  }

  // Desktop layout: Draggable & Resizable floating window
  return (
    <motion.div
      key="floating-hashmap-panel"
      drag
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragConstraints={containerRef}
      dragElastic={0}
      className="nodrag absolute z-[55] select-none shadow-2xl pointer-events-auto flex flex-col"
      style={{
        top: defaultY,
        left: defaultX,
        width: size.width,
        height: isMinimized ? "auto" : size.height,
        maxWidth: "calc(100% - 24px)",
        maxHeight: "calc(100% - 32px)",
      }}
    >
      <div className="flex h-full w-full flex-col rounded-xl border border-border/80 bg-panel/95 backdrop-blur-md text-foreground font-sans overflow-hidden shadow-2xl pointer-events-auto transition-colors">
        {headerContent}
        {bodyContent}
        {!isMinimized && (
          <PanelResizeGrip
            onResizeBottomRight={handleResizeBottomRight}
            onResizeRight={handleResizeRight}
            onResizeBottom={handleResizeBottom}
          />
        )}
      </div>
    </motion.div>
  );
}

export default FloatingHashMapPanel;
