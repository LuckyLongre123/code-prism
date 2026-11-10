"use client";

import React, { useEffect, useRef, useState } from "react";
import { Clock, Pause, Play, RotateCcw, Timer, TimerReset } from "lucide-react";
import {
  computeDisplaySeconds,
  formatSecondsHHMMSS,
  TimerMode,
  TimerStatus,
  useTimerStore,
} from "@/lib/store/timer-store";

interface TimerDigitalReadoutProps {
  modeOverride?: TimerMode;
  statusOverride?: TimerStatus;
  initialSecondsOverride?: number;
  className?: string;
}

/**
 * Isolated leaf readout component that manages the 1Hz local interval tick.
 * By keeping per-second state strictly local to this leaf, parent components
 * (WorkspaceNavbar, CodeEditor, WorkspaceLayout) never re-render every second.
 */
const TimerDigitalReadout = React.memo(function TimerDigitalReadout({
  modeOverride,
  statusOverride,
  initialSecondsOverride,
  className = "font-mono text-xs font-semibold tabular-nums tracking-tight whitespace-nowrap",
}: TimerDigitalReadoutProps) {
  const storeMode = useTimerStore((s) => s.mode);
  const storeStatus = useTimerStore((s) => s.status);
  const stopwatchAccumulatedMs = useTimerStore((s) => s.stopwatchAccumulatedMs);
  const stopwatchStartedAtMs = useTimerStore((s) => s.stopwatchStartedAtMs);
  const timerRemainingAtPauseMs = useTimerStore(
    (s) => s.timerRemainingAtPauseMs,
  );
  const timerEndAtMs = useTimerStore((s) => s.timerEndAtMs);
  const markCompleted = useTimerStore((s) => s.markCompleted);

  const mode = modeOverride ?? storeMode;
  const status = statusOverride ?? storeStatus;

  const [displaySeconds, setDisplaySeconds] = useState<number>(() => {
    if (initialSecondsOverride !== undefined) return initialSecondsOverride;
    return computeDisplaySeconds({
      mode,
      status,
      stopwatchAccumulatedMs,
      stopwatchStartedAtMs,
      timerRemainingAtPauseMs,
      timerEndAtMs,
    });
  });

  // Sync display immediately whenever store state changes (start, pause, resume, reset)
  useEffect(() => {
    if (initialSecondsOverride !== undefined) {
      setDisplaySeconds(initialSecondsOverride);
      return;
    }
    const next = computeDisplaySeconds({
      mode,
      status,
      stopwatchAccumulatedMs,
      stopwatchStartedAtMs,
      timerRemainingAtPauseMs,
      timerEndAtMs,
    });
    setDisplaySeconds(next);

    if (mode === "timer" && status === "running" && next <= 0) {
      markCompleted();
    }
  }, [
    mode,
    status,
    stopwatchAccumulatedMs,
    stopwatchStartedAtMs,
    timerRemainingAtPauseMs,
    timerEndAtMs,
    markCompleted,
    initialSecondsOverride,
  ]);

  // Lightweight local tick active ONLY when status === "running"
  useEffect(() => {
    if (status !== "running" || initialSecondsOverride !== undefined) return;

    const interval = setInterval(() => {
      const next = computeDisplaySeconds(
        {
          mode,
          status,
          stopwatchAccumulatedMs,
          stopwatchStartedAtMs,
          timerRemainingAtPauseMs,
          timerEndAtMs,
        },
        Date.now(),
      );

      setDisplaySeconds((prev) => (prev !== next ? next : prev));

      if (mode === "timer" && next <= 0) {
        markCompleted();
      }
    }, 250);

    return () => clearInterval(interval);
  }, [
    mode,
    status,
    stopwatchAccumulatedMs,
    stopwatchStartedAtMs,
    timerRemainingAtPauseMs,
    timerEndAtMs,
    markCompleted,
    initialSecondsOverride,
  ]);

  return (
    <span className={className}>{formatSecondsHHMMSS(displaySeconds)}</span>
  );
});

export interface WorkspaceTimerProps {
  /** Optional controlled overrides for SSR testing */
  isOpenOverride?: boolean;
  statusOverride?: TimerStatus;
  modeOverride?: TimerMode;
  activeTabOverride?: TimerMode;
  displaySecondsOverride?: number;
}

export const WorkspaceTimer = React.memo(function WorkspaceTimer({
  isOpenOverride,
  statusOverride,
  modeOverride,
  activeTabOverride,
  displaySecondsOverride,
}: WorkspaceTimerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const storeStatus = useTimerStore((s) => s.status);
  const storeMode = useTimerStore((s) => s.mode);
  const storeActiveTab = useTimerStore((s) => s.activeTab);
  const storeIsPopoverOpen = useTimerStore((s) => s.isPopoverOpen);

  const status = statusOverride ?? storeStatus;
  const mode = modeOverride ?? storeMode;
  const activeTab = activeTabOverride ?? storeActiveTab;
  const isPopoverOpen = isOpenOverride ?? storeIsPopoverOpen;

  const timerHours = useTimerStore((s) => s.timerHours);
  const timerMinutes = useTimerStore((s) => s.timerMinutes);

  const setIsPopoverOpen = useTimerStore((s) => s.setIsPopoverOpen);
  const togglePopover = useTimerStore((s) => s.togglePopover);
  const setActiveTab = useTimerStore((s) => s.setActiveTab);
  const setTimerHours = useTimerStore((s) => s.setTimerHours);
  const setTimerMinutes = useTimerStore((s) => s.setTimerMinutes);
  const startStopwatch = useTimerStore((s) => s.startStopwatch);
  const startTimer = useTimerStore((s) => s.startTimer);
  const pause = useTimerStore((s) => s.pause);
  const resume = useTimerStore((s) => s.resume);
  const reset = useTimerStore((s) => s.reset);

  const stopwatchTabRef = useRef<HTMLButtonElement>(null);
  const timerTabRef = useRef<HTMLButtonElement>(null);

  // Close popover on click outside or Escape key
  useEffect(() => {
    if (!isPopoverOpen) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsPopoverOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsPopoverOpen(false);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPopoverOpen, setIsPopoverOpen]);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const nextTab: TimerMode =
        activeTab === "stopwatch" ? "timer" : "stopwatch";
      setActiveTab(nextTab);
      if (nextTab === "stopwatch") {
        stopwatchTabRef.current?.focus();
      } else {
        timerTabRef.current?.focus();
      }
    }
  };

  const isActive = status !== "idle";
  const isTimerZero = timerHours === 0 && timerMinutes === 0;

  return (
    <div ref={containerRef} className="relative flex items-center shrink-0">
      {/* Default / Idle State: Sleek Timer Icon Button */}
      {!isActive ? (
        <button
          id="workspace-timer-btn"
          type="button"
          onClick={togglePopover}
          aria-expanded={isPopoverOpen}
          aria-label="Open Timer and Stopwatch"
          title="Timer & Stopwatch"
          className={`flex h-8 w-8 items-center justify-center rounded-md border transition-all active:scale-95 shadow-2xs cursor-pointer ${
            isPopoverOpen
              ? "border-accent/50 bg-panel-hover text-foreground"
              : "border-border bg-background text-muted hover:bg-panel-hover hover:text-foreground"
          }`}
        >
          <Timer className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : (
        /* Active State UI: Live Digital Clock + Inline Pause/Resume + Reset */
        <div
          id="workspace-timer-active-pill"
          className={`flex h-8 sm:h-7 items-center gap-1 rounded-md border px-1.5 sm:px-2 shadow-2xs transition-colors ${
            status === "completed"
              ? "border-hard/50 bg-hard/10 text-hard"
              : status === "paused"
                ? "border-border bg-background text-muted-fg"
                : mode === "timer"
                  ? "border-accent/40 bg-accent/10 text-accent"
                  : "border-easy/40 bg-easy/10 text-easy"
          }`}
        >
          {/* Pause / Resume Inline Button */}
          {status === "running" ? (
            <button
              id="timer-pause-btn"
              type="button"
              onClick={() => pause()}
              aria-label="Pause timer"
              title="Pause"
              className="flex h-5 w-5 items-center justify-center rounded hover:bg-background/70 transition-colors cursor-pointer active:scale-95 shrink-0"
            >
              <Pause className="h-3 w-3 fill-current" aria-hidden="true" />
            </button>
          ) : status === "paused" ? (
            <button
              id="timer-resume-btn"
              type="button"
              onClick={() => resume()}
              aria-label="Resume timer"
              title="Resume"
              className="flex h-5 w-5 items-center justify-center rounded hover:bg-background/70 transition-colors cursor-pointer active:scale-95 shrink-0"
            >
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            </button>
          ) : null}

          {/* Digital Clock Display (clickable to open popover) */}
          <button
            id="workspace-timer-clock-btn"
            type="button"
            onClick={togglePopover}
            aria-expanded={isPopoverOpen}
            aria-label={
              mode === "stopwatch" ? "Stopwatch running" : "Countdown timer"
            }
            title="Click to configure Timer or Stopwatch"
            className="flex items-center gap-1 px-1 py-0.5 rounded hover:bg-background/50 transition-colors cursor-pointer"
          >
            {mode === "stopwatch" ? (
              <Clock
                className="h-3 w-3 shrink-0 hidden sm:inline"
                aria-hidden="true"
              />
            ) : (
              <Timer
                className="h-3 w-3 shrink-0 hidden sm:inline"
                aria-hidden="true"
              />
            )}
            <TimerDigitalReadout
              modeOverride={modeOverride}
              statusOverride={statusOverride}
              initialSecondsOverride={displaySecondsOverride}
            />
          </button>

          {/* Reset Inline Button */}
          <button
            id="timer-reset-btn"
            type="button"
            onClick={reset}
            aria-label="Reset timer"
            title="Reset & Close Timer"
            className="flex h-5 w-5 items-center justify-center rounded text-muted hover:text-foreground hover:bg-background/70 transition-colors cursor-pointer active:scale-95 shrink-0"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Popover Controls Card */}
      {isPopoverOpen && (
        <div
          id="workspace-timer-popover"
          role="dialog"
          aria-label="Stopwatch and Timer Controls"
          className="fixed left-1/2 -translate-x-1/2 top-12 mt-4 w-[calc(100vw-2rem)] max-w-sm sm:absolute sm:right-0 sm:left-auto sm:translate-x-0 sm:top-full sm:mt-2 sm:w-80 sm:max-w-[calc(100vw-1rem)] z-[120] rounded-xl border border-border bg-panel p-4 shadow-2xl animate-in fade-in zoom-in-95 duration-100 select-none"
        >
          {/* Tab Switcher: Stopwatch | Timer */}
          <div
            role="tablist"
            aria-label="Timer Mode"
            onKeyDown={handleTabKeyDown}
            className="grid grid-cols-2 border-b border-border mb-3"
          >
            <button
              ref={stopwatchTabRef}
              id="tab-stopwatch"
              type="button"
              role="tab"
              aria-selected={activeTab === "stopwatch"}
              tabIndex={activeTab === "stopwatch" ? 0 : -1}
              onClick={() => setActiveTab("stopwatch")}
              className={`relative flex items-center justify-center gap-1.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === "stopwatch"
                  ? "text-foreground border-b-2 border-easy -mb-px"
                  : "text-muted hover:text-foreground border-b-2 border-transparent -mb-px"
              }`}
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Stopwatch</span>
            </button>

            <button
              ref={timerTabRef}
              id="tab-timer"
              type="button"
              role="tab"
              aria-selected={activeTab === "timer"}
              tabIndex={activeTab === "timer" ? 0 : -1}
              onClick={() => setActiveTab("timer")}
              className={`relative flex items-center justify-center gap-1.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === "timer"
                  ? "text-foreground border-b-2 border-accent -mb-px"
                  : "text-muted hover:text-foreground border-b-2 border-transparent -mb-px"
              }`}
            >
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Timer</span>
            </button>
          </div>

          {/* Tab Panel 1: Stopwatch */}
          <div
            role="tabpanel"
            aria-labelledby="tab-stopwatch"
            hidden={activeTab !== "stopwatch"}
          >
            {activeTab === "stopwatch" && (
              <div className="flex flex-col items-center gap-3 py-1">
                <div className="flex flex-col items-center justify-center w-full rounded-lg border border-border/70 bg-background/70 py-3.5 px-3">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted mb-1">
                    Elapsed Time
                  </span>
                  <div className="text-3xl sm:text-4xl font-mono font-bold tabular-nums text-foreground tracking-wide whitespace-nowrap">
                    {isActive && mode === "stopwatch" ? (
                      <TimerDigitalReadout
                        modeOverride={modeOverride}
                        statusOverride={statusOverride}
                        initialSecondsOverride={displaySecondsOverride}
                        className="font-mono text-3xl sm:text-4xl font-bold tabular-nums tracking-wide whitespace-nowrap"
                      />
                    ) : (
                      "00:00:00"
                    )}
                  </div>
                </div>

                <button
                  id="start-stopwatch-btn"
                  type="button"
                  onClick={() => startStopwatch()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-easy hover:bg-easy/90 px-4 py-2 text-xs font-semibold text-zinc-950 shadow-sm transition-all active:scale-[0.98] cursor-pointer"
                >
                  <Play
                    className="h-3.5 w-3.5 fill-current"
                    aria-hidden="true"
                  />
                  <span>
                    {isActive && mode === "stopwatch"
                      ? "Restart Stopwatch"
                      : "Start Stopwatch"}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Tab Panel 2: Countdown Timer */}
          <div
            role="tabpanel"
            aria-labelledby="tab-timer"
            hidden={activeTab !== "timer"}
          >
            {activeTab === "timer" && (
              <div className="flex flex-col gap-3 py-1">
                <div className="flex items-center justify-center gap-2 rounded-lg border border-border/70 bg-background/70 px-3 py-3">
                  <div className="flex flex-col items-center gap-1 flex-1 min-w-0">
                    <label
                      htmlFor="timer-hours-input"
                      className="text-[10px] font-semibold uppercase tracking-wider text-muted"
                    >
                      Hours
                    </label>
                    <input
                      id="timer-hours-input"
                      type="number"
                      min={0}
                      max={99}
                      value={timerHours}
                      onChange={(e) => {
                        const parsed = parseInt(e.target.value, 10);
                        setTimerHours(Number.isNaN(parsed) ? 0 : parsed);
                      }}
                      aria-label="Hours"
                      className="w-full min-w-0 rounded-md border border-border bg-panel px-2 py-1.5 text-center font-mono text-lg font-bold tabular-nums text-foreground focus:border-accent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>

                  <span className="text-lg font-mono font-bold text-muted pt-4">
                    :
                  </span>

                  <div className="flex flex-col items-center gap-1 flex-1 min-w-0">
                    <label
                      htmlFor="timer-minutes-input"
                      className="text-[10px] font-semibold uppercase tracking-wider text-muted"
                    >
                      Minutes
                    </label>
                    <input
                      id="timer-minutes-input"
                      type="number"
                      min={0}
                      max={59}
                      value={timerMinutes}
                      onChange={(e) => {
                        const parsed = parseInt(e.target.value, 10);
                        setTimerMinutes(Number.isNaN(parsed) ? 0 : parsed);
                      }}
                      aria-label="Minutes"
                      className="w-full min-w-0 rounded-md border border-border bg-panel px-2 py-1.5 text-center font-mono text-lg font-bold tabular-nums text-foreground focus:border-accent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>
                </div>

                {/* Quick Presets matching common interview durations */}
                <div className="flex items-center justify-between gap-1.5">
                  {[
                    { label: "15m", h: 0, m: 15 },
                    { label: "30m", h: 0, m: 30 },
                    { label: "45m", h: 0, m: 45 },
                    { label: "1h", h: 1, m: 0 },
                  ].map((preset) => {
                    const selected =
                      timerHours === preset.h && timerMinutes === preset.m;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setTimerHours(preset.h);
                          setTimerMinutes(preset.m);
                        }}
                        className={`flex-1 rounded-md border py-1 text-[11px] font-mono font-medium transition-colors cursor-pointer ${
                          selected
                            ? "border-accent/50 bg-accent/15 text-accent font-semibold"
                            : "border-border bg-background/60 text-muted hover:text-foreground hover:bg-panel-hover"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  id="start-timer-btn"
                  type="button"
                  disabled={isTimerZero}
                  onClick={() => startTimer(timerHours, timerMinutes)}
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold shadow-sm transition-all ${
                    isTimerZero
                      ? "bg-muted/30 text-muted cursor-not-allowed"
                      : "bg-accent hover:bg-accent-hover text-zinc-950 active:scale-[0.98] cursor-pointer"
                  }`}
                >
                  <TimerReset className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isActive && mode === "timer"
                      ? "Restart Timer"
                      : "Start Timer"}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

export default WorkspaceTimer;
