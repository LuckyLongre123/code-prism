'use client';

import React from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { WorkspacePanelProvider, useWorkspacePanels } from './WorkspacePanelContext';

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
  const { visualizerPanelRef, setIsVisualizerCollapsed, setIsVisualizerMaximized } =
    useWorkspacePanels();

  return (
    <div className="h-[calc(100vh-3rem)] w-full overflow-hidden bg-background">
      {/* Outer Horizontal Split: Left Description vs. Right Panes */}
      <Group orientation="horizontal" id="algo-trace-horizontal-group">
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

        {/* Horizontal Resize Separator Handle */}
        <Separator
          id="sep-horizontal"
          className="group relative flex w-1.5 cursor-col-resize items-center justify-center bg-border transition-colors hover:bg-muted/40 active:bg-easy"
        >
          <div className="h-6 w-0.5 rounded-full bg-muted/60 transition-colors group-hover:bg-foreground group-active:bg-easy" />
        </Separator>

        {/* Right Panel: Split Vertically into Editor and Visualizer */}
        <Panel
          id="panel-right-container"
          defaultSize="60%"
          minSize="30%"
          className="flex flex-col h-full overflow-hidden"
        >
          <Group orientation="vertical" id="algo-trace-vertical-group">
            {/* Top Right Panel: Monaco Editor & Toolbar */}
            <Panel
              id="panel-top-right-editor"
              defaultSize="60%"
              minSize="10%"
              className="flex flex-col h-full bg-panel border-b border-border overflow-hidden"
            >
              {topRightPanel}
            </Panel>

            {/* Vertical Resize Separator Handle */}
            <Separator
              id="sep-vertical"
              className="group relative flex h-1.5 cursor-row-resize items-center justify-center bg-border transition-colors hover:bg-muted/40 active:bg-easy"
            >
              <div className="h-0.5 w-6 rounded-full bg-muted/60 transition-colors group-hover:bg-foreground group-active:bg-easy" />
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
