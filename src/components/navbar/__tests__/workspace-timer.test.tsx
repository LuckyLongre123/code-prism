import { describe, it, expect, beforeEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import {
  computeDisplaySeconds,
  formatSecondsHHMMSS,
  useTimerStore,
} from "@/lib/store/timer-store";
import { WorkspaceTimer } from "../WorkspaceTimer";
import { WorkspaceNavbar } from "../WorkspaceNavbar";

describe("WorkspaceTimer & Global Timer Store", () => {
  beforeEach(() => {
    useTimerStore.getState().reset();
    useTimerStore.setState({
      activeTab: "stopwatch",
      mode: "stopwatch",
      status: "idle",
      timerHours: 1,
      timerMinutes: 0,
      timerDurationMs: 3600 * 1000,
      timerRemainingAtPauseMs: 3600 * 1000,
      isPopoverOpen: false,
    });
  });

  it("defaults strictly to OFF (idle) until explicitly started", () => {
    const state = useTimerStore.getState();
    expect(state.status).toBe("idle");
    expect(state.isPopoverOpen).toBe(false);
    expect(computeDisplaySeconds(state)).toBe(0);
    expect(formatSecondsHHMMSS(0)).toBe("00:00:00");
  });

  it("tracks drift-free Stopwatch elapsed time across start, pause, resume, and reset", () => {
    const t0 = 1_000_000;
    useTimerStore.getState().startStopwatch(t0);

    let state = useTimerStore.getState();
    expect(state.status).toBe("running");
    expect(state.mode).toBe("stopwatch");
    expect(state.isPopoverOpen).toBe(false);
    expect(
      formatSecondsHHMMSS(computeDisplaySeconds(state, t0 + 3_723_400)),
    ).toBe("01:02:03");

    // Pause after 5s
    useTimerStore.getState().pause(t0 + 5_000);
    state = useTimerStore.getState();
    expect(state.status).toBe("paused");
    expect(formatSecondsHHMMSS(computeDisplaySeconds(state, t0 + 25_000))).toBe(
      "00:00:05",
    );

    // Resume at t0 + 10s, inspect at t0 + 12s -> 7s elapsed total
    useTimerStore.getState().resume(t0 + 10_000);
    state = useTimerStore.getState();
    expect(state.status).toBe("running");
    expect(formatSecondsHHMMSS(computeDisplaySeconds(state, t0 + 12_000))).toBe(
      "00:00:07",
    );

    // Reset turns timer cleanly back to idle (OFF)
    useTimerStore.getState().reset();
    state = useTimerStore.getState();
    expect(state.status).toBe("idle");
    expect(computeDisplaySeconds(state)).toBe(0);
  });

  it("tracks drift-free Countdown Timer accurately (e.g. 00:59:57 after 3s on 1h timer) and ignores 0 duration", () => {
    const t0 = 2_000_000;

    // 0h 0m should NOT start timer
    useTimerStore.getState().startTimer(0, 0, t0);
    expect(useTimerStore.getState().status).toBe("idle");

    // 1h 0m -> after 3s elapsed => 00:59:57
    useTimerStore.getState().startTimer(1, 0, t0);
    let state = useTimerStore.getState();
    expect(state.status).toBe("running");
    expect(state.mode).toBe("timer");
    expect(formatSecondsHHMMSS(computeDisplaySeconds(state, t0 + 3_000))).toBe(
      "00:59:57",
    );

    // Pause at 10s elapsed -> 00:59:50 remaining
    useTimerStore.getState().pause(t0 + 10_000);
    state = useTimerStore.getState();
    expect(state.status).toBe("paused");
    expect(formatSecondsHHMMSS(computeDisplaySeconds(state, t0 + 50_000))).toBe(
      "00:59:50",
    );

    // Expiry returns 0 and markCompleted clears running state
    useTimerStore.getState().resume(t0 + 20_000);
    expect(
      computeDisplaySeconds(useTimerStore.getState(), t0 + 4_000_000),
    ).toBe(0);
    useTimerStore.getState().markCompleted();
    expect(useTimerStore.getState().status).toBe("completed");
    expect(
      formatSecondsHHMMSS(computeDisplaySeconds(useTimerStore.getState())),
    ).toBe("00:00:00");
  });

  it("renders Timer icon button when OFF and live clock pill with pause/reset controls when active", () => {
    const idleHtml = renderToString(<WorkspaceTimer statusOverride="idle" />);
    expect(idleHtml).toContain('id="workspace-timer-btn"');
    expect(idleHtml).toContain("h-5 w-5");
    expect(idleHtml).not.toContain('id="workspace-timer-active-pill"');

    // Verify WorkspaceNavbar places Timer toggle strictly to the left of Run button
    const navbarHtml = renderToString(<WorkspaceNavbar />);
    const timerBtnIdx = navbarHtml.indexOf('id="workspace-timer-btn"');
    const runBtnIdx = navbarHtml.indexOf('aria-label="Run Code');
    expect(timerBtnIdx).toBeGreaterThan(-1);
    expect(runBtnIdx).toBeGreaterThan(-1);
    expect(timerBtnIdx).toBeLessThan(runBtnIdx);

    const activeRunningHtml = renderToString(
      <WorkspaceTimer
        statusOverride="running"
        modeOverride="timer"
        displaySecondsOverride={3597}
      />,
    );
    expect(activeRunningHtml).toContain('id="workspace-timer-active-pill"');
    expect(activeRunningHtml).toContain("00:59:57");
    expect(activeRunningHtml).toContain('id="timer-pause-btn"');
    expect(activeRunningHtml).toContain('id="timer-reset-btn"');
    expect(activeRunningHtml).not.toContain('id="workspace-timer-btn"');

    const activePausedHtml = renderToString(
      <WorkspaceTimer
        statusOverride="paused"
        modeOverride="stopwatch"
        displaySecondsOverride={42}
      />,
    );
    expect(activePausedHtml).toContain("00:00:42");
    expect(activePausedHtml).toContain('id="timer-resume-btn"');
    expect(activePausedHtml).toContain('id="timer-reset-btn"');
  });

  it("renders Stopwatch and Timer tabs with Hour/Minute inputs and Start buttons in popover", () => {
    const stopwatchPopoverHtml = renderToString(
      <WorkspaceTimer
        isOpenOverride={true}
        activeTabOverride="stopwatch"
        statusOverride="idle"
      />,
    );
    expect(stopwatchPopoverHtml).toContain('role="tablist"');
    expect(stopwatchPopoverHtml).toContain("Stopwatch");
    expect(stopwatchPopoverHtml).toContain("Timer");
    expect(stopwatchPopoverHtml).toContain('id="start-stopwatch-btn"');
    expect(stopwatchPopoverHtml).toContain("Start Stopwatch");

    const timerPopoverHtml = renderToString(
      <WorkspaceTimer
        isOpenOverride={true}
        activeTabOverride="timer"
        statusOverride="idle"
      />,
    );
    expect(timerPopoverHtml).toContain('id="timer-hours-input"');
    expect(timerPopoverHtml).toContain('id="timer-minutes-input"');
    expect(timerPopoverHtml).toContain("[appearance:textfield]");
    expect(timerPopoverHtml).toContain(
      "[&amp;::-webkit-outer-spin-button]:appearance-none",
    );
    expect(timerPopoverHtml).toContain(
      "[&amp;::-webkit-inner-spin-button]:appearance-none",
    );
    expect(timerPopoverHtml).toContain('id="start-timer-btn"');
    expect(timerPopoverHtml).toContain("Start Timer");
  });

  it("centers popover cleanly on mobile screens, anchors on sm+, scales clock typography, and enforces z-[120]", () => {
    const mobilePopoverHtml = renderToString(
      <WorkspaceTimer
        isOpenOverride={true}
        activeTabOverride="stopwatch"
        statusOverride="running"
        modeOverride="stopwatch"
        displaySecondsOverride={65}
      />,
    );

    expect(mobilePopoverHtml).toContain('id="workspace-timer-popover"');
    expect(mobilePopoverHtml).toContain("fixed left-1/2 -translate-x-1/2");
    expect(mobilePopoverHtml).toContain("w-[calc(100vw-2rem)] max-w-sm");
    expect(mobilePopoverHtml).toContain(
      "sm:absolute sm:right-0 sm:left-auto sm:translate-x-0",
    );
    expect(mobilePopoverHtml).toContain("sm:w-80");
    expect(mobilePopoverHtml).toContain("z-[120]");
    expect(mobilePopoverHtml).toContain("p-4");
    expect(mobilePopoverHtml).toContain("text-3xl sm:text-4xl");
    expect(mobilePopoverHtml).toContain("whitespace-nowrap");
    expect(mobilePopoverHtml).toContain("00:01:05");
  });
});
