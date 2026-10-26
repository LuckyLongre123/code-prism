'use client';

import React from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { WorkspacePanelProvider, useWorkspacePanels } from './WorkspacePanelContext';

import { useMediaQuery } from '@/lib/hooks/useMediaQuery';

interface WorkspaceLayoutProps {
  leftPanel: React.ReactNode;
  topRightPanel: React.ReactNode;
  bottomRightPanel: React.ReactNode;
}

function WorkspaceLayoutInner({
  leftPanel,
  topRightPanel,
  bottomRightPanel,
}: WorkspaceLayoutProps) {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const {
    visualizerPanelRef,
    isVisualizerCollapsed,
    isVisualizerMaximized,
    setIsVisualizerCollapsed,
    setIsVisualizerMaximized,
  } = useWorkspacePanels();

  // Auto-expand bottom panel if collapsed when user triggers Run on mobile
  React.useEffect(() => {
    const handleRunMobile = () => {
      setIsVisualizerCollapsed(false);
    };
    window.addEventListener('algotrace:run-mobile', handleRunMobile);
    return () => window.removeEventListener('algotrace:run-mobile', handleRunMobile);
  }, [setIsVisualizerCollapsed]);

  // Mobile & Tablet (< lg): Vertical Stack
  // Order: 1. Problem Description (Top), 2. Monaco Editor (Middle), 3. Visualizer/Testcases (Bottom)
  if (!isDesktop) {
    return (
      <div className="flex flex-col h-[calc(100dvh-3rem)] w-full max-w-full overflow-y-auto overflow-x-hidden scroll-smooth bg-background divide-y divide-border pb-8 sm:pb-0">
        {/* 1. Problem Description (Top: order-1) */}
        {!isVisualizerMaximized && (
          <section
            className="order-1 min-h-[350px] flex-grow h-auto w-full max-w-full flex flex-col bg-panel shrink-0 transition-all duration-200"
            aria-label="Problem Description"
          >
            {leftPanel}
          </section>
        )}

        {/* 2. Monaco Editor (Middle: order-2) */}
        {!isVisualizerMaximized && (
          <section
            className="order-2 h-[45vh] min-h-[320px] w-full max-w-full flex flex-col bg-panel shrink-0 overflow-hidden transition-all duration-200"
            aria-label="Code Editor"
          >
            {topRightPanel}
          </section>
        )}

        {/* 3. Visualizer / Testcases (Bottom: order-3) - Interactive Height Toggle */}
        <section
          id="mobile-bottom-panel"
          className={`order-3 w-full max-w-full flex flex-col bg-panel shrink-0 overflow-hidden transition-all duration-200 ${isVisualizerCollapsed
              ? 'h-12 min-h-[48px]'
              : isVisualizerMaximized
                ? 'h-[calc(100dvh-3rem)] min-h-[500px]'
                : 'h-[45vh] min-h-[350px]'
            }`}
          aria-label="Visualizer & Testcases"
        >
          {bottomRightPanel}
        </section>
      </div>
    );
  }

  // Desktop (>= lg): LeetCode-style 3-Panel Resizable Split
  return (
    <div className="h-[calc(100dvh-3rem)] w-full max-w-full overflow-hidden bg-background">
      {/* Outer Horizontal Split: Left Description vs. Right Panes */}
      <Group
        orientation="horizontal"
        id="algo-trace-horizontal-group"
        resizeTargetMinimumSize={{ fine: 16, coarse: 24 }}
      >
        {/* Left Panel: Problem Details, Description, Editorial, Submissions */}
        <Panel
          id="panel-left-description"
          defaultSize="40%"
          minSize="25%"
          maxSize="70%"
          className="flex flex-col h-full bg-panel border-r border-border overflow-hidden"
        >
          {leftPanel}
        </Panel>

        {/* Horizontal Resize Separator Handle (Column divider between left and right panes) */}
        <Separator
          id="sep-horizontal"
          style={{ cursor: 'col-resize' }}
          className="group relative z-30 flex w-2 shrink-0 cursor-col-resize select-none items-center justify-center bg-border transition-colors hover:bg-easy/50 data-[separator=active]:bg-easy before:absolute before:-left-2 before:-right-2 before:top-0 before:bottom-0 before:z-40 before:content-['']"
        >
          <div className="h-7 w-0.5 rounded-full bg-muted/60 transition-colors group-hover:bg-foreground group-active:bg-easy pointer-events-none" />
        </Separator>

        {/* Right Panel: Split Vertically into Editor and Visualizer */}
        <Panel
          id="panel-right-container"
          defaultSize="60%"
          minSize="30%"
          className="flex flex-col h-full overflow-hidden"
        >
          <Group
            orientation="vertical"
            id="algo-trace-vertical-group"
            resizeTargetMinimumSize={{ fine: 16, coarse: 24 }}
          >
            {/* Top Right Panel: Monaco Editor & Toolbar */}
            <Panel
              id="panel-top-right-editor"
              defaultSize="60%"
              minSize="10%"
              className="flex flex-col h-full bg-panel border-b border-border overflow-hidden"
            >
              {topRightPanel}
            </Panel>

            {/* Vertical Resize Separator Handle (Row divider between editor and visualizer) */}
            <Separator
              id="sep-vertical"
              style={{ cursor: 'row-resize' }}
              className="group relative z-30 flex h-2 shrink-0 cursor-row-resize select-none items-center justify-center bg-border transition-colors hover:bg-easy/50 data-[separator=active]:bg-easy before:absolute before:-top-2 before:-bottom-2 before:left-0 before:right-0 before:z-40 before:content-['']"
            >
              <div className="h-0.5 w-7 rounded-full bg-muted/60 transition-colors group-hover:bg-foreground group-active:bg-easy pointer-events-none" />
            </Separator>

            {/* Bottom Right Panel: Visualizer Canvas & Test Cases */}
            <Panel
              id="panel-bottom-right-visualizer"
              panelRef={visualizerPanelRef}
              collapsible={true}
              collapsedSize="40px"
              defaultSize="40%"
              minSize="15%"
              maxSize="90%"
              onResize={(size) => {
                const isCol = visualizerPanelRef.current?.isCollapsed() ?? false;
                setIsVisualizerCollapsed(isCol);
                if (typeof size === 'number' && size < 70) {
                  setIsVisualizerMaximized(false);
                }
              }}
              className="flex flex-col h-full bg-panel overflow-hidden"
            >
              {bottomRightPanel}
            </Panel>
          </Group>
        </Panel>
      </Group>
    </div>
  );
}

/**
 * Nested 3-Panel LeetCode-style Workspace Layout
 * - Outer Horizontal Split: Left (Problem Details) vs. Right (Editor & Visualizer)
 * - Inner Vertical Split: Top-Right (Monaco Editor) vs. Bottom-Right (Visualizer Canvas)
 */
export function WorkspaceLayout(props: WorkspaceLayoutProps) {
  return (
    <WorkspacePanelProvider>
      <WorkspaceLayoutInner {...props} />
    </WorkspacePanelProvider>
  );
}
