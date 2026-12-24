"use client";

import { PanelResizeGrip, usePanelResize } from "@/lib/hooks/usePanelResize";
import { useExecutionStore } from "@/lib/store/execution-store";
import { motion, useDragControls } from "framer-motion";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Crosshair,
  GripHorizontal,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  X,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { TimelineScrubber } from "./TimelineScrubber";
import { usePlaybackEngine } from "./usePlaybackEngine";

export interface TimeTravelPlayerProps {
  containerRef?: React.RefObject<HTMLDivElement | null>;
  isOpen?: boolean;
  frames?: any[];
}

export function TimeTravelPlayer({
  containerRef,
  isOpen: propIsOpen,
  frames: propFrames,
}: TimeTravelPlayerProps = {}) {
  // Activate RAF delta-time auto-advance loop
  usePlaybackEngine();

  const dragControls = useDragControls();
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth < 768;
  });

  const isDebugMode = useExecutionStore((state) => state.isDebugMode);
  const isFullScreen = useExecutionStore((state) => state.isFullScreen);
  const prevDebugModeRef = React.useRef(isDebugMode);
  const prevFullScreenRef = React.useRef(isFullScreen);
  const [resetCount, setResetCount] = useState(0);
  const [containerSize, setContainerSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const prevContainerSizeRef = React.useRef<{
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    if (!prevDebugModeRef.current && isDebugMode) {
      setResetCount((c) => c + 1);
    }
    prevDebugModeRef.current = isDebugMode;
  }, [isDebugMode]);

  useEffect(() => {
    if (prevFullScreenRef.current !== isFullScreen) {
      prevFullScreenRef.current = isFullScreen;
      setResetCount((c) => c + 1);
    }
  }, [isFullScreen]);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
      setResetCount((c) => c + 1);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setResetCount((c) => c + 1);
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  const {
    size,
    handleResizeRight,
    handleResizeBottom,
    handleResizeBottomRight,
  } = usePanelResize({
    initialWidth: 680,
    initialHeight: 120,
    minWidth: 400,
    minHeight: 90,
    maxWidth: 960,
    maxHeight: 280,
  });

  const storeFrames = useExecutionStore((state) => state.frames);
  const frames = propFrames ?? storeFrames;
  const currentStep = useExecutionStore((state) => state.currentStep);
  const isPlaying = useExecutionStore((state) => state.isPlaying);
  const playbackSpeed = useExecutionStore((state) => state.playbackSpeed);
  const autoFollow = useExecutionStore((state) => state.autoFollow);
  const breakpoints = useExecutionStore((state) => state.breakpoints);
  const isRunning = useExecutionStore((state) => state.isRunning);

  const jumpToStart = useExecutionStore((state) => state.jumpToStart);
  const jumpToEnd = useExecutionStore((state) => state.jumpToEnd);
  const stepBackward = useExecutionStore((state) => state.stepBackward);
  const stepForward = useExecutionStore((state) => state.stepForward);
  const jumpToNextBreakpoint = useExecutionStore(
    (state) => state.jumpToNextBreakpoint,
  );
  const jumpToPreviousBreakpoint = useExecutionStore(
    (state) => state.jumpToPreviousBreakpoint,
  );
  const togglePlay = useExecutionStore((state) => state.togglePlay);
  const setPlaybackSpeed = useExecutionStore((state) => state.setPlaybackSpeed);
  const storeIsTrackerOpen = useExecutionStore((state) => state.isTrackerOpen);
  const storeIsPlayerOpen = useExecutionStore((state) => state.isPlayerOpen);
  const isTrackerOpen =
    propIsOpen !== undefined ? propIsOpen : storeIsTrackerOpen;
  const isPlayerOpen =
    propIsOpen !== undefined ? propIsOpen : storeIsPlayerOpen;
  const setIsTrackerOpen = useExecutionStore((state) => state.setIsTrackerOpen);
  const toggleAutoFollow = useExecutionStore((state) => state.toggleAutoFollow);

  useEffect(() => {
    const el = containerRef?.current;
    if (!el) return;

    const measure = () => {
      const width = el.clientWidth;
      const height = el.clientHeight;
      if (width <= 0 || height <= 0) return;
      const prev = prevContainerSizeRef.current;
      if (
        prev &&
        Math.abs(prev.width - width) <= 1 &&
        Math.abs(prev.height - height) <= 1
      ) {
        return;
      }
      prevContainerSizeRef.current = { width, height };
      setContainerSize({ width, height });
      if (prev) {
        setResetCount((c) => c + 1);
      }
    };

    measure();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      measure();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef, isTrackerOpen, isPlayerOpen]);

  const [isSpeedMenuOpen, setIsSpeedMenuOpen] = useState(false);
  const speedMenuRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        speedMenuRef.current &&
        !speedMenuRef.current.contains(e.target as Node)
      ) {
        setIsSpeedMenuOpen(false);
      }
    };
    if (isSpeedMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isSpeedMenuOpen]);

  const totalSteps = frames.length;
  const currentFrame = frames[currentStep];
  const isAtBreakpoint = Boolean(
    currentFrame?.line && breakpoints.includes(currentFrame.line),
  );

  const displayMessage = React.useMemo(() => {
    if (!currentFrame) {
      return `Execution step ${currentStep} of ${Math.max(0, totalSteps - 1)}`;
    }
    // If inline evaluation exists, render ONLY the evaluation string next to the red badge
    if (currentFrame.inlineEvaluation?.formattedText) {
      return currentFrame.inlineEvaluation.formattedText;
    }
    const rawMsg =
      currentFrame.message ||
      `Execution step ${currentStep} of ${Math.max(0, totalSteps - 1)}`;
    // Fallback cleanup: if message had redundant breakpoint hit prefix prepended, strip it
    if (rawMsg.includes(": [")) {
      const idx = rawMsg.indexOf(": [");
      return rawMsg.slice(idx + 2);
    }
    return rawMsg;
  }, [currentFrame, currentStep, totalSteps]);

  // Strict unmount when tracker dock is closed by user
  if (!isTrackerOpen && !isPlayerOpen) {
    return null;
  }

  // When frames are loading or empty during testcase switch, keep the player dock mounted
  if (totalSteps === 0) {
    if (isMobile) {
      return (
        <div className="fixed bottom-0 left-0 right-0 w-full z-[60] select-none rounded-t-xl rounded-b-none border-t border-border/80 bg-panel/95 backdrop-blur-md px-4 py-3 shadow-2xl flex items-center justify-between text-xs text-muted-foreground animate-in fade-in">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-easy" />
            <span>
              {isRunning
                ? "Tracing test case execution..."
                : "Initializing debugger..."}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsTrackerOpen(false)}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-panel-border transition-colors cursor-pointer"
            title="Hide Tracker Dock"
            aria-label="Hide Tracker Dock"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      );
    }

    return (
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[60] w-[95%] max-w-md select-none pointer-events-auto">
        <div className="rounded-2xl border border-border/80 bg-panel/95 backdrop-blur-md px-4 py-3 shadow-2xl flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-easy" />
            <span>
              {isRunning
                ? "Tracing test case execution..."
                : "Initializing debugger..."}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsTrackerOpen(false)}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-panel-border transition-colors cursor-pointer"
            title="Hide Tracker Dock"
            aria-label="Hide Tracker Dock"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  const innerContent = (
    <div
      role="region"
      aria-label="Time-travel execution player"
      className={`relative w-full h-full max-h-[85vh] flex flex-col justify-between select-none border border-border/80 bg-panel/95 backdrop-blur-md px-3.5 sm:px-4 py-2.5 shadow-lg dark:shadow-2xl pointer-events-auto ${isMobile
          ? "rounded-t-2xl rounded-b-none border-x-0 border-b-0"
          : "rounded-2xl"
        }`}
    >
      {/* Top Header: Action Subtitle & Window Controls (D-06, D-03) */}
      <div
        className="player-dock-drag-handle flex items-start sm:items-center justify-between pb-1.5 border-b border-border/40 text-xs cursor-grab active:cursor-grabbing select-none gap-2 pointer-events-auto"
        onPointerDown={(e) => {
          const target = e.target as HTMLElement;
          if (
            target.closest(
              'button, input, select, [role="button"], [role="slider"]',
            )
          )
            return;
          dragControls.start(e);
        }}
        style={{ touchAction: "none" }}
      >
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0 pr-1 flex-1">
          {!isMobile && (
            <GripHorizontal className="h-4 w-4 text-muted shrink-0 pointer-events-none" />
          )}
          {currentFrame && (
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-panel-border/90 text-foreground border border-border/60 shrink-0">
              {currentFrame.event}
            </span>
          )}
          {isAtBreakpoint && (
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/40 shrink-0 flex items-center gap-1">
              <CircleDot className="h-2.5 w-2.5 fill-current" /> BP: Line{" "}
              {currentFrame?.line}
            </span>
          )}
          <span
            className="font-mono text-xs text-muted-foreground break-words flex-1 leading-snug line-clamp-2 max-h-[2.6rem] overflow-hidden"
            title={displayMessage}
          >
            {displayMessage}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-panel-border transition-colors cursor-pointer"
            title={isMinimized ? "Expand player" : "Minimize player"}
            aria-label={isMinimized ? "Expand player" : "Minimize player"}
          >
            {isMinimized ? (
              <Maximize2 className="h-3.5 w-3.5" />
            ) : (
              <Minimize2 className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setIsTrackerOpen(false)}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-panel-border transition-colors cursor-pointer"
            title="Hide Tracker Dock"
            aria-label="Hide Tracker Dock"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Middle Row: Timeline Scrubber (D-10, D-11) */}
          <TimelineScrubber frames={frames} />

          {/* Bottom Row: Transport Controls (D-05) */}
          <div className="flex flex-col sm:flex-row items-center justify-between pt-1.5 gap-2 text-xs">
            {/* Transport Buttons */}
            <div className="flex items-center justify-center w-full sm:w-auto gap-1">
              <button
                type="button"
                onClick={jumpToStart}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-panel-border transition-colors cursor-pointer"
                title="Jump to Start"
                aria-label="Jump to Start"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={jumpToPreviousBreakpoint}
                disabled={breakpoints.length === 0}
                className={`flex items-center justify-center p-1.5 rounded-lg transition-colors cursor-pointer ${breakpoints.length > 0
                    ? "text-muted-foreground hover:text-red-400 hover:bg-panel-border"
                    : "text-muted-foreground/30 cursor-not-allowed"
                  }`}
                title={
                  breakpoints.length > 0
                    ? "Previous Breakpoint"
                    : "No breakpoints set (click editor gutter to add)"
                }
                aria-label="Previous Breakpoint"
              >
                <div className="flex items-center -space-x-1">
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${breakpoints.length > 0
                        ? "bg-red-500"
                        : "bg-muted-foreground/30"
                      }`}
                  />
                </div>
              </button>

              <button
                type="button"
                onClick={stepBackward}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-panel-border transition-colors cursor-pointer"
                title="Step Backward (Left Arrow)"
                aria-label="Step Backward"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-easy text-accent-fg shadow-xs hover:bg-easy/90 transition-transform active:scale-95 cursor-pointer"
                title={
                  isPlaying
                    ? "Pause execution (Space)"
                    : "Play execution (Space)"
                }
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? (
                  <Pause className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={stepForward}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-panel-border transition-colors cursor-pointer"
                title="Step Forward (Right Arrow)"
                aria-label="Step Forward"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={jumpToNextBreakpoint}
                disabled={breakpoints.length === 0}
                className={`flex items-center justify-center p-1.5 rounded-lg transition-colors cursor-pointer ${breakpoints.length > 0
                    ? "text-muted-foreground hover:text-red-400 hover:bg-panel-border"
                    : "text-muted-foreground/30 cursor-not-allowed"
                  }`}
                title={
                  breakpoints.length > 0
                    ? "Next Breakpoint"
                    : "No breakpoints set (click editor gutter to add)"
                }
                aria-label="Next Breakpoint"
              >
                <div className="flex items-center -space-x-1">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${breakpoints.length > 0
                        ? "bg-red-500"
                        : "bg-muted-foreground/30"
                      }`}
                  />
                  <ChevronRight className="h-3.5 w-3.5" />
                </div>
              </button>

              <button
                type="button"
                onClick={jumpToEnd}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-panel-border transition-colors cursor-pointer"
                title="Jump to End"
                aria-label="Jump to End"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Step Counter Badge and Speed / Auto-Follow */}
            <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-2">
              <span className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground font-semibold bg-background/60 px-2.5 py-1 rounded-md border border-border/40">
                {isAtBreakpoint && (
                  <span
                    className="h-2 w-2 rounded-full bg-red-500 shadow-xs animate-pulse"
                    title="Paused at Breakpoint"
                  />
                )}
                Step {currentStep} / {Math.max(0, totalSteps - 1)}
              </span>

              <div className="flex items-center gap-2">
                <div className="relative" ref={speedMenuRef}>
                  <button
                    type="button"
                    onClick={() => setIsSpeedMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-bold px-2 py-0.5 rounded-md border border-border/60 bg-panel-border/70 hover:bg-panel-border text-foreground hover:text-easy transition-colors cursor-pointer"
                    title="Select playback speed"
                    aria-label="Playback speed"
                    aria-expanded={isSpeedMenuOpen}
                  >
                    <span>{playbackSpeed}x</span>
                    <ChevronDown
                      className={`h-3 w-3 text-muted transition-transform duration-150 ${isSpeedMenuOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  {isSpeedMenuOpen && (
                    <div className="absolute bottom-full mb-1.5 right-0 z-50 min-w-[76px] rounded-lg border border-border/80 bg-panel/95 backdrop-blur-md p-1 shadow-xl flex flex-col gap-0.5 animate-in fade-in zoom-in-95 select-none">
                      {[0.25, 0.5, 1, 2].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setPlaybackSpeed(s);
                            setIsSpeedMenuOpen(false);
                          }}
                          className={`flex items-center justify-between px-2 py-1 text-[11px] font-mono font-medium rounded transition-colors cursor-pointer ${playbackSpeed === s
                              ? "bg-easy/15 text-easy font-bold"
                              : "text-foreground hover:bg-panel-hover"
                            }`}
                        >
                          <span>{s}x</span>
                          {playbackSpeed === s && (
                            <Check className="h-3 w-3 text-easy ml-1.5 shrink-0" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={toggleAutoFollow}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${autoFollow
                      ? "text-easy bg-easy/10 border border-easy/30"
                      : "text-muted-foreground hover:text-foreground hover:bg-panel-border border border-transparent"
                    }`}
                  title={
                    autoFollow
                      ? "Auto-follow camera: ON"
                      : "Auto-follow camera: OFF"
                  }
                  aria-label="Toggle camera auto-follow"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
      {!isMobile && !isMinimized && (
        <PanelResizeGrip
          onResizeBottomRight={handleResizeBottomRight}
          onResizeRight={handleResizeRight}
          onResizeBottom={handleResizeBottom}
        />
      )}
    </div>
  );

  if (isMobile) {
    return (
      <div className="fixed bottom-0 left-0 right-0 w-full z-[60] animate-in fade-in slide-in-from-bottom-2 shadow-2xl pointer-events-auto">
        {innerContent}
      </div>
    );
  }

  const containerW =
    containerSize?.width ??
    containerRef?.current?.clientWidth ??
    (typeof window !== "undefined" ? window.innerWidth : 800);
  const containerH =
    containerSize?.height ??
    containerRef?.current?.clientHeight ??
    (typeof window !== "undefined" ? window.innerHeight : 600);

  const defaultWidth = Math.min(size.width, Math.max(240, containerW - 32));
  const defaultHeight = isMinimized ? 44 : size.height;
  const defaultX = Math.max(16, Math.floor((containerW - defaultWidth) / 2));
  const defaultY = Math.max(16, Math.floor(containerH - defaultHeight - 16));

  return (
    <motion.div
      key={`time-travel-player-${resetCount}`}
      initial={false}
      drag
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragConstraints={containerRef}
      dragElastic={0}
      className="nodrag absolute z-[60] pointer-events-auto select-none shadow-2xl"
      style={{
        top: defaultY,
        left: defaultX,
        width: defaultWidth, maxWidth: "calc(100% - 32px)",
      }}
    >
      {innerContent}
    </motion.div>
  );
}
