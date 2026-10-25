'use client';

import React, { useState, useEffect } from 'react';
import { Rnd } from 'react-rnd';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  X,
  Minimize2,
  Maximize2,
  CircleDot,
  GripHorizontal,
  Loader2,
} from 'lucide-react';
import { useExecutionStore } from '@/lib/store/execution-store';
import { TimelineScrubber } from './TimelineScrubber';
import { usePlaybackEngine } from './usePlaybackEngine';

export function TimeTravelPlayer() {
  // Activate RAF delta-time auto-advance loop
  usePlaybackEngine();

  const [isMinimized, setIsMinimized] = useState(false);
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768;
  });

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const frames = useExecutionStore((state) => state.frames);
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
  const jumpToNextBreakpoint = useExecutionStore((state) => state.jumpToNextBreakpoint);
  const jumpToPreviousBreakpoint = useExecutionStore((state) => state.jumpToPreviousBreakpoint);
  const togglePlay = useExecutionStore((state) => state.togglePlay);
  const setPlaybackSpeed = useExecutionStore((state) => state.setPlaybackSpeed);
  const setIsTrackerOpen = useExecutionStore((state) => state.setIsTrackerOpen);
  const stopDebugging = useExecutionStore((state) => state.stopDebugging);
  const toggleAutoFollow = useExecutionStore((state) => state.toggleAutoFollow);

  const totalSteps = frames.length;
  const currentFrame = frames[currentStep];
  const isAtBreakpoint = Boolean(currentFrame?.line && breakpoints.includes(currentFrame.line));

  const speeds = [0.5, 1, 2, 4];
  const handleCycleSpeed = () => {
    const nextIdx = (speeds.indexOf(playbackSpeed) + 1) % speeds.length;
    setPlaybackSpeed(speeds[nextIdx]);
  };

  const defaultWidth = typeof window !== 'undefined' ? (isMobile ? window.innerWidth - 24 : Math.min(680, window.innerWidth - 40)) : 640;
  const defaultX = typeof window !== 'undefined' ? (isMobile ? 12 : Math.max(16, (window.innerWidth - defaultWidth) / 2)) : 100;
  const defaultY = typeof window !== 'undefined' ? Math.max(20, window.innerHeight - 170) : 400;

  const rndRef = React.useRef<Rnd>(null);
  const userHasMovedRef = React.useRef(false);

  useEffect(() => {
    if (rndRef.current && !userHasMovedRef.current) {
      const container =
        document.getElementById('visualizer-canvas-container') ||
        rndRef.current.getSelfElement()?.closest('#visualizer-canvas-container') ||
        rndRef.current.getSelfElement()?.parentElement?.parentElement;
      if (container) {
        const parentWidth = container.clientWidth;
        const parentHeight = container.clientHeight;
        const initialWidth = Math.min(680, Math.max(340, parentWidth - 48));
        const initialX = Math.max(16, Math.round((parentWidth - initialWidth) / 2));
        const initialY = Math.max(20, parentHeight - (isMinimized ? 52 : 138));
        rndRef.current.updateSize({ width: initialWidth, height: 'auto' });
        rndRef.current.updatePosition({ x: initialX, y: initialY });
      }
    }
  }, [isMinimized]);

  // When frames are loading or empty during testcase switch, keep the player dock mounted
  if (totalSteps === 0) {
    if (isMobile) {
      return (
        <div className="fixed bottom-0 left-0 right-0 w-full z-40 select-none rounded-t-xl rounded-b-none border-t border-border/80 bg-panel/95 backdrop-blur-md px-4 py-3 shadow-2xl flex items-center justify-between text-xs text-muted-foreground animate-in fade-in">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-easy" />
            <span>{isRunning ? 'Tracing test case execution...' : 'Initializing debugger...'}</span>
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
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-md select-none pointer-events-auto">
        <div className="rounded-2xl border border-border/80 bg-panel/95 backdrop-blur-md px-4 py-3 shadow-2xl flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-easy" />
            <span>{isRunning ? 'Tracing test case execution...' : 'Initializing debugger...'}</span>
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
      className={`relative w-full h-full flex flex-col justify-between select-none border border-border/80 bg-panel/95 backdrop-blur-md px-3.5 sm:px-4 py-2.5 shadow-2xl pointer-events-auto ${
        isMobile ? 'rounded-t-2xl rounded-b-none border-x-0 border-b-0' : 'rounded-2xl'
      }`}
    >
      {/* Top Row: Action Subtitle & Window Controls (D-06, D-03) */}
      <div className="player-dock-drag-handle flex items-center justify-between pb-1.5 border-b border-border/40 text-xs cursor-grab active:cursor-grabbing select-none gap-2 pointer-events-auto">
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-hidden min-w-0 pr-1 pointer-events-none">
          {!isMobile && <GripHorizontal className="h-4 w-4 text-muted shrink-0 cursor-grab active:cursor-grabbing" />}
          {currentFrame && (
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-panel-border/90 text-foreground border border-border/60 shrink-0">
              {currentFrame.event}
            </span>
          )}
          {isAtBreakpoint && (
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/40 shrink-0 flex items-center gap-1">
              <CircleDot className="h-2.5 w-2.5 fill-current" /> BP: Line {currentFrame?.line}
            </span>
          )}
          <span className="font-mono text-xs text-muted-foreground truncate max-w-[170px] xs:max-w-[220px] sm:max-w-none">
            {currentFrame?.message || `Execution step ${currentStep} of ${Math.max(0, totalSteps - 1)}`}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-panel-border transition-colors cursor-pointer"
            title={isMinimized ? 'Expand player' : 'Minimize player'}
            aria-label={isMinimized ? 'Expand player' : 'Minimize player'}
          >
            {isMinimized ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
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
          <TimelineScrubber />

          {/* Bottom Row: Transport Controls (D-05) */}
          <div className="flex items-center justify-between pt-1 text-xs">
            {/* Left Transport Buttons */}
            <div className="flex items-center gap-1">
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
                className={`flex items-center justify-center p-1.5 rounded-lg transition-colors cursor-pointer ${
                  breakpoints.length > 0
                    ? 'text-muted-foreground hover:text-red-400 hover:bg-panel-border'
                    : 'text-muted-foreground/30 cursor-not-allowed'
                }`}
                title={
                  breakpoints.length > 0
                    ? 'Previous Breakpoint'
                    : 'No breakpoints set (click editor gutter to add)'
                }
                aria-label="Previous Breakpoint"
              >
                <div className="flex items-center -space-x-1">
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      breakpoints.length > 0 ? 'bg-red-500' : 'bg-muted-foreground/30'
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
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-easy text-black shadow-xs hover:bg-easy/90 transition-transform active:scale-95 cursor-pointer"
                title={isPlaying ? 'Pause execution (Space)' : 'Play execution (Space)'}
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? (
                  <Pause className="h-3.5 w-3.5 fill-black" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-black ml-0.5" />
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
                className={`flex items-center justify-center p-1.5 rounded-lg transition-colors cursor-pointer ${
                  breakpoints.length > 0
                    ? 'text-muted-foreground hover:text-red-400 hover:bg-panel-border'
                    : 'text-muted-foreground/30 cursor-not-allowed'
                }`}
                title={
                  breakpoints.length > 0
                    ? 'Next Breakpoint'
                    : 'No breakpoints set (click editor gutter to add)'
                }
                aria-label="Next Breakpoint"
              >
                <div className="flex items-center -space-x-1">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      breakpoints.length > 0 ? 'bg-red-500' : 'bg-muted-foreground/30'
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

            {/* Center: Step Counter Badge with Breakpoint indicator */}
            <div className="flex items-center">
              <span className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground font-semibold bg-background/60 px-2.5 py-1 rounded-md border border-border/40">
                {isAtBreakpoint && (
                  <span className="h-2 w-2 rounded-full bg-red-500 shadow-xs animate-pulse" title="Paused at Breakpoint" />
                )}
                Step {currentStep} / {Math.max(0, totalSteps - 1)}
              </span>
            </div>

            {/* Right: Speed & Auto-Follow */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCycleSpeed}
                className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md border border-border/60 bg-panel-border/70 hover:bg-panel-border text-foreground hover:text-easy transition-colors cursor-pointer"
                title="Click to cycle playback speed"
                aria-label="Playback speed"
              >
                {playbackSpeed}x
              </button>

              <button
                type="button"
                onClick={toggleAutoFollow}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  autoFollow
                    ? 'text-easy bg-easy/10 border border-easy/30'
                    : 'text-muted-foreground hover:text-foreground hover:bg-panel-border border border-transparent'
                }`}
                title={autoFollow ? 'Auto-follow camera: ON' : 'Auto-follow camera: OFF'}
                aria-label="Toggle camera auto-follow"
              >
                <Crosshair className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
      {!isMobile && !isMinimized && (
        <div
          className="absolute bottom-1 right-1 pointer-events-none text-muted-foreground/30"
          aria-hidden="true"
        >
          <svg width="6" height="6" viewBox="0 0 6 6" fill="none">
            <path d="M5 1L1 5M5 3L3 5M5 5L5 5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
          </svg>
        </div>
      )}
    </div>
  );

  if (isMobile) {
    return (
      <div className="fixed bottom-0 left-0 right-0 w-full z-40 animate-in fade-in slide-in-from-bottom-2 shadow-2xl pointer-events-auto">
        {innerContent}
      </div>
    );
  }

  return (
    <Rnd
      ref={rndRef}
      default={{
        x: defaultX,
        y: defaultY,
        width: defaultWidth,
        height: 'auto',
      }}
      minWidth={320}
      maxWidth={1200}
      minHeight={isMinimized ? 40 : 100}
      maxHeight={400}
      dragHandleClassName="player-dock-drag-handle"
      cancel="button, input, select, .no-drag, [role='slider'], .timeline-scrubber"
      onDragStart={() => {
        userHasMovedRef.current = true;
      }}
      onDragStop={(e, data) => {
        userHasMovedRef.current = true;
        const container =
          document.getElementById('visualizer-canvas-container') ||
          rndRef.current?.getSelfElement()?.closest('#visualizer-canvas-container') ||
          rndRef.current?.getSelfElement()?.parentElement?.parentElement ||
          document.body;
        const currentElem = rndRef.current?.getSelfElement();
        const elemW = currentElem?.offsetWidth || defaultWidth;
        const elemH = currentElem?.offsetHeight || (isMinimized ? 40 : 138);
        const maxW = Math.max(0, container.clientWidth - elemW);
        const maxH = Math.max(0, container.clientHeight - elemH);
        const clampedX = Math.max(0, Math.min(maxW, data.x));
        const clampedY = Math.max(0, Math.min(maxH, data.y));
        if (data.x !== clampedX || data.y !== clampedY) {
          rndRef.current?.updatePosition({ x: clampedX, y: clampedY });
        }
      }}
      enableResizing={
        isMinimized
          ? false
          : {
              top: true,
              right: true,
              bottom: true,
              left: true,
              topRight: true,
              bottomRight: true,
              bottomLeft: true,
              topLeft: true,
            }
      }
      resizeHandleClasses={{
        top: 'h-2 cursor-ns-resize hover:bg-easy/30 transition-colors',
        right: 'w-2 cursor-ew-resize hover:bg-easy/30 transition-colors',
        bottom: 'h-2 cursor-ns-resize hover:bg-easy/30 transition-colors',
        left: 'w-2 cursor-ew-resize hover:bg-easy/30 transition-colors',
        topRight: 'w-3 h-3 cursor-nesw-resize hover:bg-easy/40 transition-colors',
        bottomRight: 'w-3 h-3 cursor-nwse-resize hover:bg-easy/40 transition-colors',
        bottomLeft: 'w-3 h-3 cursor-nesw-resize hover:bg-easy/40 transition-colors',
        topLeft: 'w-3 h-3 cursor-nwse-resize hover:bg-easy/40 transition-colors',
      }}
      className="z-[45] pointer-events-auto select-none shadow-2xl"
    >
      {innerContent}
    </Rnd>
  );
}
