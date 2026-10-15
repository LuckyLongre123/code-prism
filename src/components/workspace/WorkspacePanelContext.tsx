'use client';

import React, { createContext, useContext, useRef, useState, useCallback } from 'react';
import type { PanelImperativeHandle } from 'react-resizable-panels';

interface WorkspacePanelContextType {
  visualizerPanelRef: React.RefObject<PanelImperativeHandle | null>;
  isVisualizerMaximized: boolean;
  isVisualizerCollapsed: boolean;
  toggleVisualizerMaximize: () => void;
  toggleVisualizerCollapse: () => void;
  setIsVisualizerCollapsed: (collapsed: boolean) => void;
  setIsVisualizerMaximized: (maximized: boolean) => void;
}

const WorkspacePanelContext = createContext<WorkspacePanelContextType | null>(null);

export function WorkspacePanelProvider({ children }: { children: React.ReactNode }) {
  const visualizerPanelRef = useRef<PanelImperativeHandle | null>(null);
  const [isVisualizerMaximized, setIsVisualizerMaximized] = useState(false);
  const [isVisualizerCollapsed, setIsVisualizerCollapsed] = useState(false);

  const toggleVisualizerCollapse = useCallback(() => {
    const panel = visualizerPanelRef.current;
    if (panel) {
      if (panel.isCollapsed()) {
        panel.expand();
        setIsVisualizerCollapsed(false);
      } else {
        panel.collapse();
        setIsVisualizerCollapsed(true);
        setIsVisualizerMaximized(false);
      }
    } else {
      // Fallback for mobile / non-resizable layout
      setIsVisualizerCollapsed((prev) => {
        const next = !prev;
        if (next) setIsVisualizerMaximized(false);
        return next;
      });
    }
  }, []);

  const toggleVisualizerMaximize = useCallback(() => {
    const panel = visualizerPanelRef.current;
    if (panel) {
      if (isVisualizerMaximized) {
        panel.resize('40%');
        setIsVisualizerMaximized(false);
      } else {
        if (panel.isCollapsed()) {
          panel.expand();
          setIsVisualizerCollapsed(false);
        }
        panel.resize('85%');
        setIsVisualizerMaximized(true);
      }
    } else {
      // Fallback for mobile / non-resizable layout
      setIsVisualizerMaximized((prev) => {
        const next = !prev;
        if (next) setIsVisualizerCollapsed(false);
        return next;
      });
    }
  }, [isVisualizerMaximized]);

  return (
    <WorkspacePanelContext.Provider
      value={{
        visualizerPanelRef,
        isVisualizerMaximized,
        isVisualizerCollapsed,
        toggleVisualizerMaximize,
        toggleVisualizerCollapse,
        setIsVisualizerCollapsed,
        setIsVisualizerMaximized,
      }}
    >
      {children}
    </WorkspacePanelContext.Provider>
  );
}

export function useWorkspacePanels() {
  const context = useContext(WorkspacePanelContext);
  if (!context) {
    // Graceful fallback if rendered outside provider
    return {
      visualizerPanelRef: { current: null },
      isVisualizerMaximized: false,
      isVisualizerCollapsed: false,
      toggleVisualizerMaximize: () => {},
      toggleVisualizerCollapse: () => {},
      setIsVisualizerCollapsed: () => {},
      setIsVisualizerMaximized: () => {},
    };
  }
  return context;
}
