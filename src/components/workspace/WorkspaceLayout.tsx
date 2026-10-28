'use client';

import { useMediaQuery } from '@/lib/hooks/useMediaQuery';
import { useExecutionStore } from '@/lib/store/execution-store';
import { Allotment, LayoutPriority } from 'allotment';
import 'allotment/dist/style.css';
import { Code2, Maximize2, Minimize2, Loader2 } from 'lucide-react';
import React, { useState, useEffect } from 'react';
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
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const [isEditorModalOpen, setIsEditorModalOpen] = useState(false);
  const [isOpeningEditor, setIsOpeningEditor] = useState(false);

  const isExecuting = useExecutionStore((state) => state.isExecuting || state.isRunning);

  // Auto-close fullscreen editor modal when code starts executing so visualizer/testcases are revealed
  useEffect(() => {
    if (isExecuting) {
      setIsEditorModalOpen(false);
    }
  }, [isExecuting]);

  // Toggle mobile-editor-open class on body to cleanly hide underlying resize sashes/ribbons
  useEffect(() => {
    if (isEditorModalOpen) {
      document.body.classList.add('mobile-editor-open');
    } else {
      document.body.classList.remove('mobile-editor-open');
    }
    return () => {
      document.body.classList.remove('mobile-editor-open');
    };
  }, [isEditorModalOpen]);

  const handleOpenEditor = () => {
    setIsOpeningEditor(true);
    setTimeout(() => {
      setIsEditorModalOpen(true);
      setIsOpeningEditor(false);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('resize'));
      }
    }, 300);
  };

  const {
    verticalAllotmentRef,
    isVisualizerCollapsed,
    isVisualizerMaximized,
    setIsVisualizerCollapsed,
    onSizesChange,
  } = useWorkspacePanels();

  // Auto-expand bottom panel if collapsed when user triggers Run on mobile
  React.useEffect(() => {
    const handleRunMobile = () => {
      setIsVisualizerCollapsed(false);
    };
    window.addEventListener('algotrace:run-mobile', handleRunMobile);
    return () => window.removeEventListener('algotrace:run-mobile', handleRunMobile);
  }, [setIsVisualizerCollapsed]);

  // Mobile & Tablet (< lg): Vertical Split / Stack
  // Order: 1. Problem Description (Top), 2. Prominent Open Editor Card (Middle) & 3. Visualizer/Testcases (Bottom)
  if (!isDesktop) {
    if (isVisualizerMaximized) {
      return (
        <div className="h-[calc(100dvh-3rem)] w-full max-w-full overflow-hidden bg-background">
          <section className="h-full w-full flex flex-col bg-panel" aria-label="Visualizer Maximized">
            {bottomRightPanel}
          </section>
        </div>
      );
    }

    return (
      <div className="flex flex-col h-[calc(100dvh-3rem)] w-full max-w-full overflow-y-auto overflow-x-hidden scroll-smooth bg-background divide-y divide-border">
        {/* 1. Problem Description (Top: order-1) */}
        <section
          className="order-1 min-h-[280px] flex-grow h-auto w-full max-w-full flex flex-col bg-panel shrink-0 transition-all duration-200"
          aria-label="Problem Description"
        >
          {leftPanel}
        </section>

        {/* 2 & 3. Resizable Vertical Split for Editor Card & Visualizer with Touch-Friendly Separator */}
        <section
          id="mobile-editor-visualizer-split"
          className="order-2 w-full max-w-full h-[calc(100dvh-3rem)] min-h-[550px] flex flex-col bg-panel shrink-0 overflow-hidden"
          aria-label="Code Editor & Visualizer Split"
        >
          <Allotment
            ref={verticalAllotmentRef}
            id="mobile-algo-trace-vertical-group"
            vertical
            defaultSizes={[50, 50]}
            minSize={40}
            separator={true}
            className="h-full w-full"
            onChange={(sizes) => {
              if (sizes.length >= 2) {
                onSizesChange(sizes);
              }
            }}
          >
            {/* 2. Monaco Editor - Replaced with prominent 'Open Editor' card in mobile layout */}
            <Allotment.Pane
              visible={!isVisualizerMaximized}
              minSize={100}
              priority={isVisualizerCollapsed ? LayoutPriority.High : undefined}
              preferredSize="50%"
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
                  Open the fullscreen editor to code, test, and debug your solution without scroll conflicts.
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
              maxSize={isVisualizerCollapsed ? 40 : undefined}
              priority={isVisualizerCollapsed ? LayoutPriority.Low : undefined}
              preferredSize={isVisualizerCollapsed ? 40 : '50%'}
              className={`flex flex-col bg-panel overflow-hidden ${isVisualizerCollapsed ? 'pane-collapsed h-10 max-h-10' : 'h-full min-h-[200px]'
                }`}
            >
              <div id="mobile-bottom-panel" className="h-full w-full flex flex-col">
                {bottomRightPanel}
              </div>
            </Allotment.Pane>
          </Allotment>
        </section>

        {/* Fullscreen Editor Modal for Mobile & Tablet Devices */}
        <div
          role="dialog"
          aria-modal={isEditorModalOpen}
          aria-label="Fullscreen Code Editor"
          className={`fixed inset-0 z-[45] bg-background pt-12 flex flex-col transition-opacity duration-150 ${
            isEditorModalOpen
              ? 'opacity-100 pointer-events-auto visible'
              : 'opacity-0 pointer-events-none invisible'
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
              onClick={() => setIsEditorModalOpen(false)}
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

  // Desktop (>= lg): LeetCode-style 3-Panel Resizable Split with Allotment
  return (
    <div className="h-[calc(100dvh-3rem)] w-full max-w-full overflow-hidden bg-background">
      {/* Outer Horizontal Split: Left Description vs. Right Panes */}
      <Allotment
        id="algo-trace-horizontal-group"
        defaultSizes={[40, 60]}
        minSize={250}
        separator={true}
        className="h-full w-full"
      >
        {/* Left Panel: Problem Details, Description, Editorial, Submissions */}
        <Allotment.Pane
          minSize={280}
          preferredSize="40%"
          className="flex flex-col h-full bg-panel overflow-hidden"
        >
          {leftPanel}
        </Allotment.Pane>

        {/* Right Panel: Split Vertically into Editor and Visualizer */}
        <Allotment.Pane
          minSize={350}
          preferredSize="60%"
          className="flex flex-col h-full overflow-hidden"
        >
          <Allotment
            ref={verticalAllotmentRef}
            id="algo-trace-vertical-group"
            vertical
            defaultSizes={[60, 40]}
            minSize={40}
            separator={true}
            className="h-full w-full"
            onChange={(sizes) => {
              if (sizes.length >= 2) {
                onSizesChange(sizes);
              }
            }}
          >
            {/* Top Right Panel: Monaco Editor & Toolbar */}
            <Allotment.Pane
              visible={!isVisualizerMaximized}
              minSize={100}
              priority={isVisualizerCollapsed ? LayoutPriority.High : undefined}
              preferredSize="60%"
              className="flex flex-col h-full bg-panel overflow-hidden"
            >
              {topRightPanel}
            </Allotment.Pane>

            {/* Bottom Right Panel: Visualizer Canvas & Test Cases */}
            <Allotment.Pane
              minSize={40}
              maxSize={isVisualizerCollapsed ? 40 : undefined}
              priority={isVisualizerCollapsed ? LayoutPriority.Low : undefined}
              preferredSize={
                isVisualizerMaximized
                  ? '100%'
                  : isVisualizerCollapsed
                    ? 40
                    : '40%'
              }
              className={`flex flex-col bg-panel overflow-hidden ${isVisualizerCollapsed ? 'pane-collapsed h-10 max-h-10' : 'h-full'
                }`}
            >
              {bottomRightPanel}
            </Allotment.Pane>
          </Allotment>
        </Allotment.Pane>
      </Allotment>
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
