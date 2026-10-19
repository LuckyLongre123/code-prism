'use client';

import React, { useState } from 'react';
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
} from 'lucide-react';
import { useExecutionStore } from '@/lib/store/execution-store';
import { TimelineScrubber } from './TimelineScrubber';
import { usePlaybackEngine } from './usePlaybackEngine';

export function TimeTravelPlayer() {
  // Activate RAF delta-time auto-advance loop
  usePlaybackEngine();

  const [isMinimized, setIsMinimized] = useState(false);

  const frames = useExecutionStore((state) => state.frames);
  const currentStep = useExecutionStore((state) => state.currentStep);
  const isPlaying = useExecutionStore((state) => state.isPlaying);
  const playbackSpeed = useExecutionStore((state) => state.playbackSpeed);
  const autoFollow = useExecutionStore((state) => state.autoFollow);

  const jumpToStart = useExecutionStore((state) => state.jumpToStart);
  const jumpToEnd = useExecutionStore((state) => state.jumpToEnd);
  const stepBackward = useExecutionStore((state) => state.stepBackward);
  const stepForward = useExecutionStore((state) => state.stepForward);
  const togglePlay = useExecutionStore((state) => state.togglePlay);
  const setPlaybackSpeed = useExecutionStore((state) => state.setPlaybackSpeed);
  const setIsPlayerOpen = useExecutionStore((state) => state.setIsPlayerOpen);
  const toggleAutoFollow = useExecutionStore((state) => state.toggleAutoFollow);

  const totalSteps = frames.length;
  const currentFrame = frames[currentStep];

  if (totalSteps === 0) return null;

  const speeds = [0.5, 1, 2, 4];
  const handleCycleSpeed = () => {
    const nextIdx = (speeds.indexOf(playbackSpeed) + 1) % speeds.length;
    setPlaybackSpeed(speeds[nextIdx]);
  };

  return (
    <div
      role="region"
      aria-label="Time-travel execution player"
      className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-2xl select-none rounded-2xl border border-border/80 bg-panel/90 backdrop-blur-md px-4 py-2.5 shadow-2xl transition-all duration-200 animate-in fade-in slide-in-from-bottom-4"
    >
      {/* Top Row: Action Subtitle & Window Controls (D-06, D-03) */}
      <div className="flex items-center justify-between pb-1.5 border-b border-border/40 text-xs">
        <div className="flex items-center gap-2 overflow-hidden pr-2">
          {currentFrame && (
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-panel-border/90 text-foreground border border-border/60 shrink-0">
              {currentFrame.event}
            </span>
          )}
          <span className="font-mono text-xs text-muted-foreground truncate">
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
            onClick={() => setIsPlayerOpen(false)}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-panel-border transition-colors cursor-pointer"
            title="Close player dock"
            aria-label="Close player dock"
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
                onClick={stepBackward}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-panel-border transition-colors cursor-pointer"
                title="Step Backward"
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
                title="Step Forward"
                aria-label="Step Forward"
              >
                <ChevronRight className="h-4 w-4" />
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

            {/* Center: Step Counter Badge */}
            <div className="flex items-center">
              <span className="font-mono text-xs text-muted-foreground font-semibold bg-background/60 px-2.5 py-1 rounded-md border border-border/40">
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
    </div>
  );
}
