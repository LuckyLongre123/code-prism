"use client";

import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { useExecutionStore } from "@/lib/store/execution-store";
import { Allotment, LayoutPriority } from "allotment";
import "allotment/dist/style.css";
import { Code2, Loader2, Maximize2, Minimize2 } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import {
  WorkspacePanelProvider,
  useWorkspacePanels,
} from "./WorkspacePanelContext";

interface WorkspaceLayoutProps {
  leftPanel: React.ReactNode;
  topRightPanel: React.ReactNode;
  bottomRightPanel: React.ReactNode;
  difficulty?: string;
}

const WorkspaceLayoutInner = React.memo(function WorkspaceLayoutInner({
  leftPanel,
  topRightPanel,
  bottomRightPanel,
  difficulty,
}: WorkspaceLayoutProps) {
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const [isEditorModalOpen, setIsEditorModalOpen] = useState(false);
  const [isOpeningEditor, setIsOpeningEditor] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const isExecuting = useExecutionStore(
    (state) => state.isExecuting || state.isRunning,
  );
  const isDebugMode = useExecutionStore((state) => state.isDebugMode);
  const isFullScreen = useExecutionStore(
    (state) => state.isFullScreen ?? state.visualizerFullscreen,
  );
  const isFocusMode = useExecutionStore((state) => state.isFocusMode);
  const prevDebugModeRef = useRef(isDebugMode);
  const prevFullScreenRef = useRef(isFullScreen);

  // Auto-close fullscreen editor modal when code starts executing so visualizer/testcases are revealed
  useEffect(() => {
    if (isExecuting) {
      setIsEditorModalOpen(false);
    }
  }, [isExecuting]);

  // Toggle mobile-editor-open class on body to cleanly hide underlying resize sashes/ribbons
  useEffect(() => {
    if (isEditorModalOpen || isFocusMode) {
      document.body.classList.add("mobile-editor-open");
    } else {
      document.body.classList.remove("mobile-editor-open");
    }
    return () => {
      document.body.classList.remove("mobile-editor-open");
    };
  }, [isEditorModalOpen, isFocusMode]);

  const handleOpenEditor = () => {
    setIsOpeningEditor(true);
    setTimeout(() => {
      setIsEditorModalOpen(true);
      setIsOpeningEditor(false);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("resize"));
      }
    }, 300);
  };

  const {
    horizontalAllotmentRef,
    verticalAllotmentRef,
    isDescriptionMaximized,
    isVisualizerCollapsed,
    isVisualizerMaximized,
    setIsVisualizerCollapsed,
    resetWorkspaceLayout,
    setDebugMaxSize,
    setDebugFullSize,
    onSizesChange,
    onHorizontalSizesChange,
  } = useWorkspacePanels();

  // Auto-adjust workspace layout when entering or exiting debug mode
  useEffect(() => {
    // When entering debug mode: auto-trigger Full Size mode (collapse both left sidebar and top editor to 0)
    if (!prevDebugModeRef.current && isDebugMode) {
      useExecutionStore.getState().setIsFullScreen(true);
      setDebugFullSize();
    }

    // Auto-reset workspace layout when exiting debug mode (Stop Debug)
    if (prevDebugModeRef.current && !isDebugMode) {
      if (isDesktop) {
        resetWorkspaceLayout();
      }
      setIsEditorModalOpen(false);
    }
    prevDebugModeRef.current = isDebugMode;
  }, [isDebugMode, isDesktop, resetWorkspaceLayout, setDebugFullSize]);

  // Handle Full Size vs Max Size toggle transitions during Debug mode on Desktop
  useEffect(() => {
    if (!isDesktop || !isDebugMode) {
      prevFullScreenRef.current = isFullScreen;
      return;
    }

    if (prevFullScreenRef.current !== isFullScreen) {
      if (isFullScreen) {
        // Transition to Full Size Mode (Absolute Full Screen): collapse Left Sidebar and Top Editor to 0
        setDebugFullSize();
      } else {
        // Transition to Max Size Mode: restore Left Sidebar (28%) and Top Main Editor (28%), Visualizer (72%)
        setDebugMaxSize();
      }
      prevFullScreenRef.current = isFullScreen;
    }
  }, [isFullScreen, isDebugMode, isDesktop, setDebugFullSize, setDebugMaxSize]);

  // Auto-expand bottom panel if collapsed when user triggers Run on mobile
  React.useEffect(() => {
    const handleRunMobile = () => {
      setIsVisualizerCollapsed(false);
    };
    window.addEventListener("codeprism:run-mobile", handleRunMobile);
    return () =>
      window.removeEventListener("codeprism:run-mobile", handleRunMobile);
  }, [setIsVisualizerCollapsed]);

  // Mobile & Tablet (< lg): Vertical Split / Stack
  // If in debug mode on mobile/tablet: the debugger must ALWAYS remain in Full Size mode (visualizer fills screen)
  if (!isDesktop) {
    if (isDebugMode || isFullScreen) {
      return (
        <div
          data-difficulty={difficulty?.toLowerCase()}
          className={`h-[calc(100dvh-3rem)] w-full max-w-full overflow-hidden bg-background ${
            isFullScreen || isDebugMode ? "p-0" : "p-2"
          }`}
        >
          <div
            className={`h-full w-full flex flex-col ${
              isFullScreen || isDebugMode
                ? "rounded-none border-0 shadow-none"
                : "rounded-lg border border-border shadow-xs"
            } bg-panel overflow-hidden`}
          >
            {bottomRightPanel}
          </div>
        </div>
      );
    }

    if (isDescriptionMaximized) {
      return (
        <div
          data-difficulty={difficulty?.toLowerCase()}
          className={`h-[calc(100dvh-3rem)] w-full max-w-full overflow-hidden bg-background ${
            isFullScreen ? "p-0" : "p-2"
          }`}
        >
          <section
            className="h-full w-full flex flex-col rounded-lg border border-border bg-panel overflow-hidden shadow-xs"
            aria-label="Problem Description Maximized"
          >
            {leftPanel}
          </section>
        </div>
      );
    }

    return (
      <div
        data-difficulty={difficulty?.toLowerCase()}
        className="flex flex-col h-[calc(100dvh-3rem)] w-full max-w-full overflow-y-auto overflow-x-hidden scroll-smooth bg-background p-2 gap-2"
      >
        {/* 1. Problem Description (Top: order-1) */}
        <section
          className="order-1 min-h-[280px] flex-grow h-auto w-full max-w-full flex flex-col rounded-lg border border-border bg-panel overflow-hidden shadow-xs shrink-0 transition-all duration-200"
          aria-label="Problem Description"
        >
          {leftPanel}
        </section>

        {/* 2 & 3. Resizable Vertical Split for Editor Card & Visualizer with Touch-Friendly Separator */}
        <section
          id="mobile-editor-visualizer-split"
          className="order-2 w-full max-w-full h-[calc(100dvh-3rem)] min-h-[550px] flex flex-col rounded-lg border border-border bg-panel overflow-hidden shadow-xs shrink-0"
          aria-label="Code Editor & Visualizer Split"
        >
          <Allotment
            ref={verticalAllotmentRef}
            id="mobile-algo-trace-vertical-group"
            vertical
            defaultSizes={[50, 50]}
            minSize={isVisualizerMaximized ? 0 : 40}
            separator={!isVisualizerMaximized}
            className="h-full w-full"
            onChange={(sizes) => {
              if (sizes.length >= 2) {
                onSizesChange(sizes);
              }
            }}
          >
            {/* 2. Monaco Editor - Replaced with prominent 'Open Editor' card in mobile layout */}
            <Allotment.Pane
              minSize={isVisualizerMaximized ? 0 : 100}
              priority={isVisualizerCollapsed ? LayoutPriority.High : undefined}
              preferredSize={isVisualizerMaximized ? "0%" : "50%"}
              className="flex flex-col h-full bg-panel overflow-hidden"
            >
              <div className="flex flex-col items-center justify-center h-full w-full p-6 text-center bg-panel select-none">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 border border-accent/20 text-accent mb-3 shadow-2xs">
                  <Code2 className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-semibold text-foreground mb-1">
                  Code Editor
                </h3>
                <p className="text-xs text-muted max-w-xs mb-4">
                  Open the fullscreen editor to code, test, and debug your
                  solution without scroll conflicts.
                </p>
                <button
                  id="mobile-open-editor-btn"
                  type="button"
                  disabled={isOpeningEditor}
                  onClick={handleOpenEditor}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-xs font-semibold text-accent-fg shadow-sm transition-all active:scale-95 hover:opacity-90 disabled:opacity-75 cursor-pointer"
                >
                  {isOpeningEditor ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Opening editor...</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-4 w-4" />
                      <span>Open Editor</span>
                    </>
                  )}
                </button>
              </div>
            </Allotment.Pane>

            {/* 3. Visualizer / Testcases */}
            <Allotment.Pane
              minSize={40}
              priority={isVisualizerCollapsed ? LayoutPriority.Low : undefined}
              preferredSize={
                isVisualizerMaximized
                  ? "100%"
                  : isVisualizerCollapsed
                    ? 40
                    : "50%"
              }
              className="flex flex-col bg-panel overflow-hidden h-full min-h-[40px]"
            >
              <div
                id="mobile-bottom-panel"
                className="h-full w-full flex flex-col"
              >
                {bottomRightPanel}
              </div>
            </Allotment.Pane>
          </Allotment>
        </section>

        {/* Fullscreen Editor Modal for Mobile & Tablet Devices */}
        <div
          role="dialog"
          aria-modal={isEditorModalOpen || isFocusMode}
          aria-label="Fullscreen Code Editor"
          className={`fixed inset-0 z-[55] bg-background pt-12 flex flex-col transition-opacity duration-150 ${
            isEditorModalOpen || isFocusMode
              ? "opacity-100 pointer-events-auto visible"
              : "opacity-0 pointer-events-none invisible"
          }`}
        >
          {/* Sub-header inside editor modal with quick collapse button */}
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-panel text-xs shrink-0 select-none">
            <div className="flex items-center gap-1.5 font-medium text-foreground">
              <Code2 className="h-4 w-4 text-accent" />
              <span>Editor</span>
            </div>
            <button
              id="mobile-close-editor-btn"
              type="button"
              onClick={() => {
                setIsEditorModalOpen(false);
                useExecutionStore.getState().setIsFocusMode(false);
              }}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold text-muted hover:text-foreground hover:bg-panel-hover active:scale-95 transition-all border border-border/60"
              aria-label="Collapse Editor"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              <span>Collapse to Visualizer</span>
            </button>
          </div>

          {/* Fullscreen Editor Content Area */}
          <div className="flex-1 min-h-0 w-full overflow-hidden">
            {topRightPanel}
          </div>
        </div>
      </div>
    );
  }

  // Desktop (>= lg): Proportional placeholder matching exact 40/60 and 60/40 layout to prevent layout shifts
  if (!isMounted) {
    return (
      <div
        data-difficulty={difficulty?.toLowerCase()}
        className={`h-[calc(100dvh-3rem)] w-full max-w-full overflow-hidden bg-background ${
          isFullScreen ? "p-0" : "p-2"
        }`}
      >
        <div className="flex h-full w-full overflow-hidden gap-2">
          {/* Left Panel: Problem Details */}
          {!isFullScreen && (
            <div
              className={`${isDescriptionMaximized ? "w-full" : "w-[40%]"} h-full rounded-lg border border-border bg-panel overflow-hidden shadow-xs flex flex-col`}
            >
              {leftPanel}
            </div>
          )}

          {/* Right Column: Top Editor (60%) + Bottom Panel (40%) */}
          {!isDescriptionMaximized && (
            <div
              className={`${isFullScreen ? "w-full" : "flex-1"} h-full overflow-hidden flex flex-col gap-2`}
            >
              <div className="h-[60%] w-full rounded-lg border border-border bg-panel overflow-hidden shadow-xs flex flex-col">
                {topRightPanel}
              </div>
              <div className="h-[40%] w-full rounded-lg border border-border bg-panel overflow-hidden shadow-xs flex flex-col">
                {bottomRightPanel}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Desktop (>= lg): LeetCode-style 3-Panel Resizable Split with Allotment
  return (
    <div
      data-difficulty={difficulty?.toLowerCase()}
      className={`h-[calc(100dvh-3rem)] w-full max-w-full overflow-hidden bg-background ${
        isFullScreen ? "p-0" : "p-2"
      }`}
    >
      {/* Outer Horizontal Split: Left Description vs. Right Panes */}
      <Allotment
        ref={horizontalAllotmentRef}
        id="algo-trace-horizontal-group"
        defaultSizes={[40, 60]}
        minSize={isDescriptionMaximized || isFullScreen ? 0 : 200}
        separator={!isFullScreen}
        className="h-full w-full"
        onChange={(sizes) => {
          if (sizes.length >= 2) {
            onHorizontalSizesChange(sizes);
          }
        }}
      >
        {/* Left Panel: Problem Details, Description, Editorial, Submissions */}
        <Allotment.Pane
          minSize={isDescriptionMaximized || isFullScreen ? 0 : 200}
          preferredSize={
            isDescriptionMaximized ? "100%" : isFullScreen ? "0%" : "40%"
          }
          visible={!isFullScreen}
          className={`h-full w-full overflow-hidden ${isFullScreen ? "hidden !p-0 !m-0 !w-0 !h-0 pointer-events-none" : ""}`}
        >
          <div
            inert={isFocusMode || undefined}
            aria-hidden={isFocusMode || undefined}
            className={`h-full w-full flex flex-col ${!isDescriptionMaximized && !isFullScreen ? "pr-1" : ""} ${
              isFocusMode ? "invisible pointer-events-none" : ""
            }`}
          >
            <div className="h-full w-full rounded-lg border border-border bg-panel overflow-hidden shadow-xs flex flex-col">
              {leftPanel}
            </div>
          </div>
        </Allotment.Pane>

        {/* Right Panel: Split Vertically into Editor and Visualizer */}
        <Allotment.Pane
          minSize={isDescriptionMaximized ? 0 : isFullScreen ? 0 : 350}
          preferredSize={
            isDescriptionMaximized ? "0%" : isFullScreen ? "100%" : "60%"
          }
          className="h-full w-full overflow-hidden"
        >
          <div
            className={`h-full w-full flex flex-col ${!isDescriptionMaximized && !isFullScreen ? "pl-1" : ""}`}
          >
            <Allotment
              ref={verticalAllotmentRef}
              id="algo-trace-vertical-group"
              vertical
              defaultSizes={[60, 40]}
              minSize={isVisualizerMaximized || isFullScreen ? 0 : 40}
              separator={!isFullScreen}
              className="h-full w-full"
              onChange={(sizes) => {
                if (sizes.length >= 2) {
                  onSizesChange(sizes);
                }
              }}
            >
              {/* Top Right Panel: Monaco Editor & Toolbar */}
              <Allotment.Pane
                minSize={isFullScreen || isVisualizerMaximized ? 0 : 100}
                priority={
                  isVisualizerCollapsed ? LayoutPriority.High : undefined
                }
                preferredSize={
                  isFullScreen ? "0%" : isVisualizerMaximized ? "0%" : "60%"
                }
                visible={!isFullScreen}
                className={`h-full w-full overflow-hidden ${isFullScreen ? "hidden !p-0 !m-0 !w-0 !h-0 pointer-events-none" : ""}`}
              >
                <div
                  className={`h-full w-full flex flex-col ${!isVisualizerMaximized && !isFullScreen ? "pb-1" : ""}`}
                >
                  <div
                    className={`h-full w-full ${
                      isFullScreen
                        ? "rounded-none border-0 shadow-none"
                        : "rounded-lg border border-border shadow-xs"
                    } bg-panel overflow-hidden flex flex-col`}
                  >
                    {topRightPanel}
                  </div>
                </div>
              </Allotment.Pane>

              {/* Bottom Right Panel: Visualizer Canvas & Test Cases */}
              <Allotment.Pane
                minSize={isFullScreen ? 0 : 40}
                priority={
                  isVisualizerCollapsed ? LayoutPriority.Low : undefined
                }
                preferredSize={
                  isFullScreen || isVisualizerMaximized
                    ? "100%"
                    : isVisualizerCollapsed
                      ? 40
                      : "40%"
                }
                className="h-full w-full overflow-hidden"
              >
                <div
                  inert={isFocusMode || undefined}
                  aria-hidden={isFocusMode || undefined}
                  className={`h-full w-full flex flex-col ${!isVisualizerMaximized && !isFullScreen ? "pt-1" : ""} ${
                    isFocusMode ? "invisible pointer-events-none" : ""
                  }`}
                >
                  <div
                    className={`h-full w-full ${
                      isFullScreen
                        ? "rounded-none border-0 shadow-none"
                        : "rounded-lg border border-border shadow-xs"
                    } bg-panel overflow-hidden flex flex-col`}
                  >
                    {bottomRightPanel}
                  </div>
                </div>
              </Allotment.Pane>
            </Allotment>
          </div>
        </Allotment.Pane>
      </Allotment>
    </div>
  );
});

/**
 * Nested 3-Panel LeetCode-style Workspace Layout
 * - Outer Horizontal Split: Left (Problem Details) vs. Right (Editor & Visualizer)
 * - Inner Vertical Split: Top-Right (Monaco Editor) vs. Bottom-Right (Visualizer Canvas)
 */
export const WorkspaceLayout = React.memo(function WorkspaceLayout(
  props: WorkspaceLayoutProps,
) {
  return (
    <WorkspacePanelProvider>
      <WorkspaceLayoutInner {...props} />
    </WorkspacePanelProvider>
  );
});
