"use client";

import React, { useMemo } from "react";
import { useExecutionStore } from "@/lib/store/execution-store";
import { useThemeStore } from "@/lib/store/theme-store";
import { Frame } from "@/types";

interface MilestoneTick {
  step: number;
  percent: number;
  event: Frame["event"];
  color: string;
  label: string;
}

export function TimelineScrubber({
  frames: propFrames,
}: {
  frames?: Frame[];
} = {}) {
  const storeFrames = useExecutionStore((state) => state.frames);
  const frames = propFrames ?? storeFrames;
  const currentStep = useExecutionStore((state) => state.currentStep);
  const setCurrentStep = useExecutionStore((state) => state.setCurrentStep);
  const breakpoints = useExecutionStore((state) => state.breakpoints);
  const isDark = useThemeStore((state) => state.theme === "dark");

  const totalSteps = frames.length;
  const maxStep = Math.max(0, totalSteps - 1);

  // Compute color-coded milestone tick pips on track (D-11)
  const milestoneTicks = useMemo<MilestoneTick[]>(() => {
    if (totalSteps <= 1) return [];

    const ticks: MilestoneTick[] = [];
    frames.forEach((frame, idx) => {
      let color = "";
      if (frame.event === "mutation") {
        color = isDark ? "#f59e0b" : "#d97706"; // Amber
      } else if (frame.event === "return") {
        color = isDark ? "#0a84ff" : "#0066cc"; // LC Blue
      } else if (frame.event === "error") {
        color = isDark ? "#ef4444" : "#c93b37"; // Red
      }

      if (color) {
        ticks.push({
          step: idx,
          percent: (idx / maxStep) * 100,
          event: frame.event,
          color,
          label: frame.message || `${frame.event} at step ${idx}`,
        });
      }
    });

    return ticks;
  }, [frames, totalSteps, maxStep, isDark]);

  // Compute active breakpoint checkpoint markers on the timeline track
  const breakpointTicks = useMemo(() => {
    if (totalSteps <= 1 || breakpoints.length === 0) return [];

    const ticks: {
      step: number;
      percent: number;
      line: number;
      message?: string;
    }[] = [];
    frames.forEach((frame, idx) => {
      if (frame.line && breakpoints.includes(frame.line)) {
        ticks.push({
          step: idx,
          percent: (idx / maxStep) * 100,
          line: frame.line,
          message: frame.message,
        });
      }
    });

    return ticks;
  }, [frames, breakpoints, totalSteps, maxStep]);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Direct O(1) synchronous update to Zustand store (D-10)
    setCurrentStep(Number(e.target.value));
  };

  const currentFrame = frames[currentStep];
  const isErrorStep = Boolean(
    currentFrame?.event === "error" || currentFrame?.error,
  );

  return (
    <div className="relative flex w-full flex-col select-none py-1.5">
      <div className="relative flex w-full items-center h-4">
        {/* Color-coded milestone event ticks overlaid on scrubber track (D-11) */}
        {milestoneTicks.map((tick) => (
          <button
            key={`tick-${tick.step}-${tick.event}`}
            type="button"
            onClick={() => setCurrentStep(tick.step)}
            aria-label={`Jump to Step ${tick.step}: ${tick.event} — ${tick.label}`}
            title={`Step ${tick.step}: ${tick.event} — ${tick.label}`}
            className="group absolute z-10 flex h-3 w-3 items-center justify-center cursor-pointer focus:outline-none pointer-events-auto"
            style={{
              left: `${tick.percent}%`,
              top: "50%",
              transform: "translate(-50%, -50%)",
            }}
          >
            <span
              className="h-2 w-2 rounded-full transition-transform group-hover:scale-150 shadow-xs"
              style={{ backgroundColor: tick.color }}
            />
            {/* Tooltip on hover */}
            <span className="pointer-events-none absolute bottom-4 hidden rounded bg-popover px-2 py-0.5 font-mono text-[10px] text-popover-foreground whitespace-nowrap shadow-md group-hover:block border border-border z-30">
              Step {tick.step}: {tick.event}
            </span>
          </button>
        ))}

        {/* User Breakpoint Checkpoint Markers */}
        {breakpointTicks.map((bp) => (
          <button
            key={`bp-${bp.step}-${bp.line}`}
            type="button"
            onClick={() => setCurrentStep(bp.step)}
            aria-label={`Jump to Breakpoint at Line ${bp.line} (Step ${bp.step} of ${maxStep})`}
            title={`Breakpoint at Line ${bp.line} (Step ${bp.step} of ${maxStep})`}
            className="group absolute z-20 flex h-3.5 w-3.5 items-center justify-center cursor-pointer focus:outline-none pointer-events-auto"
            style={{
              left: `${bp.percent}%`,
              top: "50%",
              transform: "translate(-50%, -50%)",
            }}
          >
            <span
              className="h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-panel transition-transform group-hover:scale-150 shadow-md"
              style={{ backgroundColor: "#EF4444" }}
            />
            {/* Tooltip on hover */}
            <span className="pointer-events-none absolute bottom-4 hidden rounded bg-popover px-2 py-0.5 font-mono text-[10px] text-popover-foreground whitespace-nowrap shadow-md group-hover:block border border-border z-30">
              Breakpoint Line {bp.line} · Step {bp.step}
            </span>
          </button>
        ))}

        {/* Continuous Range Slider Input */}
        <input
          type="range"
          min={0}
          max={maxStep}
          value={currentStep}
          onChange={handleSliderChange}
          aria-label="Execution step scrubber"
          aria-valuemin={0}
          aria-valuemax={maxStep}
          aria-valuenow={currentStep}
          className={`m-0 p-0 block h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-panel-border/80 transition-all focus:outline-none ${
            isErrorStep ? "accent-red-500" : "accent-easy"
          }`}
        />
      </div>
    </div>
  );
}
