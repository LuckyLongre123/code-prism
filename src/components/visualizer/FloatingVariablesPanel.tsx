"use client";

import React, { useMemo, useState } from "react";
import { motion, useDragControls } from "framer-motion";
import { GripHorizontal, Minus, Square, X, Variable } from "lucide-react";
import { useExecutionStore } from "@/lib/store/execution-store";
import { usePanelResize, PanelResizeGrip } from "@/lib/hooks/usePanelResize";
import { VariablesTabContent } from "@/components/workspace/VariablesTabContent";

export interface FloatingVariablesPanelProps {
  containerRef?: React.RefObject<HTMLDivElement | null>;
  isDebugMode?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
}

export function FloatingVariablesPanel({
  containerRef,
  isDebugMode: propIsDebugMode,
  isOpen: propIsOpen,
  onClose,
}: FloatingVariablesPanelProps) {
  const storeIsOpen = useExecutionStore(
    (state) => state.isFloatingVariablesOpen,
  );
  const isFloatingVariablesOpen =
    propIsOpen !== undefined ? propIsOpen : storeIsOpen;
  const setIsFloatingVariablesOpen = useExecutionStore(
    (state) => state.setIsFloatingVariablesOpen,
  );
  const storeIsDebugMode = useExecutionStore((state) => state.isDebugMode);
  const isDebugMode = propIsDebugMode ?? storeIsDebugMode;
  const frames = useExecutionStore((state) => state.frames);
  const currentStep = useExecutionStore((state) => state.currentStep);

  const [isMinimized, setIsMinimized] = useState(false);
  const dragControls = useDragControls();

  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth < 768;
  });

  React.useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const activeFrame =
    frames && frames.length > 0 ? frames[currentStep] || frames[0] : undefined;

  const totalCount = useMemo(() => {
    if (!activeFrame) return 0;
    const pointersCount = Object.keys(activeFrame.pointers ?? {}).length;
    const varsCount = Object.keys(activeFrame.variables ?? {}).length;
    return pointersCount + varsCount;
  }, [activeFrame]);

  const defaultWidth = 360;
  const defaultHeight = 360;

  const containerW =
    containerRef?.current?.clientWidth ??
    (typeof window !== "undefined" ? window.innerWidth : 800);

  // Position on top-right quadrant
  const defaultX = Math.max(20, containerW - defaultWidth - 20);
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
    minHeight: 180,
    maxWidth: 600,
    maxHeight: 650,
  });

  // Only render during active debug mode when opened
  if (!isDebugMode || !isFloatingVariablesOpen) {
    return null;
  }

  // Mobile layout: Fixed bottom sheet
  if (isMobile) {
    return (
      <div className="fixed inset-x-2 bottom-16 z-[55] flex flex-col h-64 max-h-[45vh] rounded-xl border border-border/80 bg-panel/95 backdrop-blur-md shadow-2xl overflow-hidden select-none animate-in fade-in slide-in-from-bottom-2 pointer-events-auto">
        <div className="flex items-center justify-between border-b border-border/80 bg-panel-hover/60 px-3 py-2 text-xs font-sans">
          <div className="flex items-center gap-2">
            <Variable className="h-4 w-4 text-easy" />
            <span className="font-semibold text-foreground">Variables</span>
            <span className="rounded-full bg-easy/20 border border-easy/40 text-easy px-1.5 py-0.2 text-[10px] font-mono font-medium">
              {totalCount}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsFloatingVariablesOpen(false);
              onClose?.();
            }}
            className="p-1 rounded text-muted hover:text-foreground hover:bg-panel transition-colors cursor-pointer"
            title="Close variables panel"
            aria-label="Close variables panel"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 font-mono">
          <VariablesTabContent frame={activeFrame} />
        </div>
      </div>
    );
  }

  // Desktop layout: Draggable & Resizable floating window
  return (
    <motion.div
      key="floating-variables-panel"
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
        {/* Header with Drag Handle, Title, Badge & Controls */}
        <div
          onPointerDown={(e) => {
            const target = e.target as HTMLElement;
            if (target.closest('button, input, select, [role="button"]'))
              return;
            dragControls.start(e);
          }}
          style={{ touchAction: "none" }}
          className="flex items-center justify-between border-b border-border/70 bg-background/50 px-3 py-2 text-xs cursor-grab active:cursor-grabbing pointer-events-auto select-none gap-2 shrink-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <GripHorizontal className="h-3.5 w-3.5 text-muted shrink-0 pointer-events-none" />
            <Variable className="h-3.5 w-3.5 text-easy shrink-0 pointer-events-none" />
            <span className="font-semibold text-foreground text-xs truncate pointer-events-none">
              Variables
            </span>
            <span
              className="rounded-full bg-easy/20 border border-easy/40 text-easy px-1.5 py-0.2 text-[10px] font-mono font-medium shrink-0"
              title={`Total tracked variables & pointers: ${totalCount}`}
            >
              {totalCount}
            </span>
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
                setIsFloatingVariablesOpen(false);
                onClose?.();
              }}
              className="rounded p-1 text-muted hover:bg-hard/20 hover:text-hard transition-colors cursor-pointer"
              title="Close Variables Panel"
              aria-label="Close Variables Panel"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Variables Content Body */}
        {!isMinimized && (
          <div className="flex-1 overflow-y-auto p-3 font-mono text-xs">
            <VariablesTabContent frame={activeFrame} />
          </div>
        )}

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

export default FloatingVariablesPanel;
