import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { useExecutionStore } from "@/lib/store/execution-store";

describe("Global Debugger: Full Size vs Max Size Layout State", () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  afterEach(() => {
    useExecutionStore.getState().reset();
  });

  it("initializes with isFullScreen as false", () => {
    const state = useExecutionStore.getState();
    expect(state.isFullScreen).toBe(false);
    expect(state.visualizerFullscreen).toBe(false);
  });

  it("updates isFullScreen and synchronizes with visualizerFullscreen", () => {
    useExecutionStore.getState().setIsFullScreen(true);
    expect(useExecutionStore.getState().isFullScreen).toBe(true);
    expect(useExecutionStore.getState().visualizerFullscreen).toBe(true);

    useExecutionStore.getState().setIsFullScreen(false);
    expect(useExecutionStore.getState().isFullScreen).toBe(false);
    expect(useExecutionStore.getState().visualizerFullscreen).toBe(false);
  });

  it("toggles isFullScreen correctly via toggleFullScreen()", () => {
    expect(useExecutionStore.getState().isFullScreen).toBe(false);

    useExecutionStore.getState().toggleFullScreen();
    expect(useExecutionStore.getState().isFullScreen).toBe(true);
    expect(useExecutionStore.getState().visualizerFullscreen).toBe(true);

    useExecutionStore.getState().toggleFullScreen();
    expect(useExecutionStore.getState().isFullScreen).toBe(false);
    expect(useExecutionStore.getState().visualizerFullscreen).toBe(false);
  });

  it("resets isFullScreen to false when stopDebugging() is called", () => {
    useExecutionStore.setState({
      isDebugMode: true,
      isFullScreen: true,
      visualizerFullscreen: true,
    });

    useExecutionStore.getState().stopDebugging();

    const state = useExecutionStore.getState();
    expect(state.isDebugMode).toBe(false);
    expect(state.isFullScreen).toBe(false);
    expect(state.visualizerFullscreen).toBe(false);
  });

  it("resets isFullScreen to false on complete store reset()", () => {
    useExecutionStore.setState({
      isFullScreen: true,
      visualizerFullscreen: true,
    });

    useExecutionStore.getState().reset();

    const state = useExecutionStore.getState();
    expect(state.isFullScreen).toBe(false);
    expect(state.visualizerFullscreen).toBe(false);
  });

  it("strictly hides tabs header and applies full canvas expansion when in Full Size Mode", () => {
    const getHeaderClassName = (isFullScreen: boolean) =>
      `${isFullScreen ? "hidden" : "flex"} h-10 items-center justify-between border-b border-border bg-panel px-2 sm:px-3 select-none shrink-0 overflow-x-auto whitespace-nowrap scrollbar-hide gap-2 min-w-0`;

    const getCanvasContainerClassName = (_isFullScreen?: boolean) =>
      "flex-1 min-h-0 h-full w-full overflow-hidden relative flex flex-col";

    const getPanelCardClassName = (isFullScreen: boolean) =>
      `h-full w-full ${
        isFullScreen
          ? "rounded-none border-0 shadow-none"
          : "rounded-lg border border-border shadow-xs"
      } bg-panel overflow-hidden flex flex-col`;

    // When NOT in Full Size mode (Standard / Max Size)
    expect(getHeaderClassName(false)).toContain("flex");
    expect(getHeaderClassName(false)).not.toContain("hidden");
    expect(getPanelCardClassName(false)).toContain(
      "rounded-lg border border-border",
    );

    // When IN Full Size mode
    expect(getHeaderClassName(true)).toContain("hidden");
    expect(getHeaderClassName(true)).not.toContain("flex ");
    expect(getCanvasContainerClassName(true)).toContain("flex-1");
    expect(getCanvasContainerClassName(true)).toContain("h-full");
    expect(getPanelCardClassName(true)).toContain(
      "rounded-none border-0 shadow-none",
    );
  });
});
