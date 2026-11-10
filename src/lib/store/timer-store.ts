"use client";

import { create } from "zustand";

export type TimerMode = "stopwatch" | "timer";
export type TimerStatus = "idle" | "running" | "paused" | "completed";

export interface TimerStoreSnapshot {
  mode: TimerMode;
  status: TimerStatus;
  stopwatchAccumulatedMs: number;
  stopwatchStartedAtMs: number | null;
  timerRemainingAtPauseMs: number;
  timerEndAtMs: number | null;
}

export interface TimerState extends TimerStoreSnapshot {
  activeTab: TimerMode;
  timerHours: number;
  timerMinutes: number;
  timerDurationMs: number;
  isPopoverOpen: boolean;

  setIsPopoverOpen: (open: boolean) => void;
  togglePopover: () => void;
  setActiveTab: (tab: TimerMode) => void;
  setTimerHours: (hours: number) => void;
  setTimerMinutes: (minutes: number) => void;
  startStopwatch: (now?: number) => void;
  startTimer: (hours?: number, minutes?: number, now?: number) => void;
  pause: (now?: number) => void;
  resume: (now?: number) => void;
  reset: () => void;
  markCompleted: () => void;
}

export const DEFAULT_TIMER_HOURS = 1;
export const DEFAULT_TIMER_MINUTES = 0;
export const DEFAULT_TIMER_DURATION_MS =
  (DEFAULT_TIMER_HOURS * 3600 + DEFAULT_TIMER_MINUTES * 60) * 1000;

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

/**
 * Formats integer seconds into zero-padded digital clock notation (HH:MM:SS).
 */
export function formatSecondsHHMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Computes drift-free display seconds for either Stopwatch (count-up) or Timer (count-down).
 */
export function computeDisplaySeconds(
  snapshot: TimerStoreSnapshot,
  now = Date.now(),
): number {
  if (snapshot.mode === "stopwatch") {
    const runningDelta =
      snapshot.status === "running" && snapshot.stopwatchStartedAtMs !== null
        ? Math.max(0, now - snapshot.stopwatchStartedAtMs)
        : 0;
    const elapsedMs = snapshot.stopwatchAccumulatedMs + runningDelta;
    return Math.max(0, Math.floor(elapsedMs / 1000));
  }

  if (snapshot.status === "completed") {
    return 0;
  }

  const remainingMs =
    snapshot.status === "running" && snapshot.timerEndAtMs !== null
      ? Math.max(0, snapshot.timerEndAtMs - now)
      : snapshot.timerRemainingAtPauseMs;

  return Math.max(0, Math.ceil(remainingMs / 1000));
}

export const useTimerStore = create<TimerState>((set, get) => ({
  activeTab: "stopwatch",
  mode: "stopwatch",
  status: "idle",

  stopwatchAccumulatedMs: 0,
  stopwatchStartedAtMs: null,

  timerHours: DEFAULT_TIMER_HOURS,
  timerMinutes: DEFAULT_TIMER_MINUTES,
  timerDurationMs: DEFAULT_TIMER_DURATION_MS,
  timerRemainingAtPauseMs: DEFAULT_TIMER_DURATION_MS,
  timerEndAtMs: null,

  isPopoverOpen: false,

  setIsPopoverOpen: (open) => set({ isPopoverOpen: open }),
  togglePopover: () =>
    set((state) => ({ isPopoverOpen: !state.isPopoverOpen })),

  setActiveTab: (tab) => set({ activeTab: tab }),

  setTimerHours: (hours) =>
    set((state) => {
      const clampedHours = clampInt(hours, 0, 99);
      const durationMs = (clampedHours * 3600 + state.timerMinutes * 60) * 1000;
      return {
        timerHours: clampedHours,
        timerDurationMs: durationMs,
        ...(state.status === "idle"
          ? { timerRemainingAtPauseMs: durationMs }
          : {}),
      };
    }),

  setTimerMinutes: (minutes) =>
    set((state) => {
      const clampedMinutes = clampInt(minutes, 0, 59);
      const durationMs = (state.timerHours * 3600 + clampedMinutes * 60) * 1000;
      return {
        timerMinutes: clampedMinutes,
        timerDurationMs: durationMs,
        ...(state.status === "idle"
          ? { timerRemainingAtPauseMs: durationMs }
          : {}),
      };
    }),

  startStopwatch: (now = Date.now()) =>
    set({
      activeTab: "stopwatch",
      mode: "stopwatch",
      status: "running",
      stopwatchAccumulatedMs: 0,
      stopwatchStartedAtMs: now,
      timerEndAtMs: null,
      isPopoverOpen: false,
    }),

  startTimer: (hours, minutes, now = Date.now()) => {
    const state = get();
    const h = clampInt(hours ?? state.timerHours, 0, 99);
    const m = clampInt(minutes ?? state.timerMinutes, 0, 59);
    const durationMs = (h * 3600 + m * 60) * 1000;
    if (durationMs <= 0) return;

    set({
      activeTab: "timer",
      mode: "timer",
      status: "running",
      timerHours: h,
      timerMinutes: m,
      timerDurationMs: durationMs,
      timerRemainingAtPauseMs: durationMs,
      timerEndAtMs: now + durationMs,
      stopwatchAccumulatedMs: 0,
      stopwatchStartedAtMs: null,
      isPopoverOpen: false,
    });
  },

  pause: (now = Date.now()) => {
    const state = get();
    if (state.status !== "running") return;

    if (state.mode === "stopwatch") {
      const delta =
        state.stopwatchStartedAtMs !== null
          ? Math.max(0, now - state.stopwatchStartedAtMs)
          : 0;
      set({
        status: "paused",
        stopwatchAccumulatedMs: state.stopwatchAccumulatedMs + delta,
        stopwatchStartedAtMs: null,
      });
      return;
    }

    const remaining =
      state.timerEndAtMs !== null
        ? Math.max(0, state.timerEndAtMs - now)
        : state.timerRemainingAtPauseMs;

    set({
      status: remaining <= 0 ? "completed" : "paused",
      timerRemainingAtPauseMs: remaining,
      timerEndAtMs: null,
    });
  },

  resume: (now = Date.now()) => {
    const state = get();
    if (state.status !== "paused") return;

    if (state.mode === "stopwatch") {
      set({
        status: "running",
        stopwatchStartedAtMs: now,
      });
      return;
    }

    if (state.timerRemainingAtPauseMs <= 0) {
      set({
        status: "completed",
        timerRemainingAtPauseMs: 0,
        timerEndAtMs: null,
      });
      return;
    }

    set({
      status: "running",
      timerEndAtMs: now + state.timerRemainingAtPauseMs,
    });
  },

  reset: () =>
    set((state) => ({
      status: "idle",
      stopwatchAccumulatedMs: 0,
      stopwatchStartedAtMs: null,
      timerRemainingAtPauseMs: state.timerDurationMs,
      timerEndAtMs: null,
    })),

  markCompleted: () =>
    set((state) => {
      if (state.mode !== "timer" || state.status === "idle") return state;
      return {
        status: "completed",
        timerRemainingAtPauseMs: 0,
        timerEndAtMs: null,
      };
    }),
}));
