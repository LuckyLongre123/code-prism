"use client";

import React, {
  createContext,
  useContext,
  useRef,
  useState,
  useCallback,
} from "react";
import type { AllotmentHandle } from "allotment";
import { useExecutionStore } from "@/lib/store/execution-store";

interface WorkspacePanelContextType {
  verticalAllotmentRef: React.RefObject<AllotmentHandle | null>;
  horizontalAllotmentRef: React.RefObject<AllotmentHandle | null>;
  isVisualizerMaximized: boolean;
  isVisualizerCollapsed: boolean;
  isDescriptionMaximized: boolean;
  toggleVisualizerMaximize: () => void;
  toggleVisualizerCollapse: () => void;
  toggleDescriptionMaximize: () => void;
  maximizeVisualizer: () => void;
  setIsVisualizerCollapsed: (collapsed: boolean) => void;
  setIsVisualizerMaximized: (maximized: boolean) => void;
  setIsDescriptionMaximized: (maximized: boolean) => void;
  resetWorkspaceLayout: () => void;
  setDebugHorizontalSplit: () => void;
  collapseLeftSidebar: () => void;
  setDebugMaxSize: () => void;
  setDebugFullSize: () => void;
  onSizesChange: (sizes: number[]) => void;
  onHorizontalSizesChange: (sizes: number[]) => void;
}

const WorkspacePanelContext = createContext<WorkspacePanelContextType | null>(
  null,
);

export function getContainerHeight(): number {
  if (typeof window === "undefined") return 800;
  const el =
    document.getElementById("algo-trace-vertical-group") ||
    document.getElementById("mobile-editor-visualizer-split") ||
    document.getElementById("mobile-algo-trace-vertical-group");
  if (el && el.clientHeight > 0) {
    return el.clientHeight;
  }
  return Math.max(400, window.innerHeight - 48);
}

export function getContainerWidth(): number {
  if (typeof window === "undefined") return 1200;
  const el = document.getElementById("algo-trace-horizontal-group");
  if (el && el.clientWidth > 0) {
    return el.clientWidth;
  }
  return window.innerWidth;
}

export function WorkspacePanelProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const verticalAllotmentRef = useRef<AllotmentHandle | null>(null);
  const horizontalAllotmentRef = useRef<AllotmentHandle | null>(null);
  const [isVisualizerMaximized, setIsVisualizerMaximized] = useState(false);
  const [isVisualizerCollapsed, setIsVisualizerCollapsed] = useState(false);
  const [isDescriptionMaximized, setIsDescriptionMaximized] = useState(false);

  // Store previous sizes in pixels before collapse or maximize
  const previousSizesRef = useRef<number[] | null>(null);
  const currentSizesRef = useRef<number[] | null>(null);
  const previousHorizontalSizesRef = useRef<number[] | null>(null);
  const currentHorizontalSizesRef = useRef<number[] | null>(null);
  // Flag to prevent Allotment onChange from overriding programmatic collapse/expand
  const isTransitioningRef = useRef(false);
  const isHorizontalTransitioningRef = useRef(false);

  const onHorizontalSizesChange = useCallback(
    (sizes: number[]) => {
      if (isHorizontalTransitioningRef.current) return;
      if (sizes && sizes.length >= 2) {
        if (!isDescriptionMaximized && sizes[0] >= 200 && sizes[1] >= 200) {
          currentHorizontalSizesRef.current = sizes;
          previousHorizontalSizesRef.current = sizes;
        }
      }
    },
    [isDescriptionMaximized],
  );

  const toggleDescriptionMaximize = useCallback(() => {
    const allotment = horizontalAllotmentRef.current;
    isHorizontalTransitioningRef.current = true;

    if (isDescriptionMaximized) {
      // RESTORE: restore previous horizontal split size
      setIsDescriptionMaximized(false);
      if (allotment) {
        const totalWidth = getContainerWidth();
        let prevLeft = previousHorizontalSizesRef.current?.[0];
        let prevRight = previousHorizontalSizesRef.current?.[1];
        if (!prevLeft || !prevRight || prevLeft < 200 || prevRight < 200) {
          prevLeft = Math.round(totalWidth * 0.4);
          prevRight = totalWidth - prevLeft;
        }
        allotment.resize([prevLeft, prevRight]);
      }
    } else {
      // MAXIMIZE: save current size first, expand left panel to 100%
      if (
        currentHorizontalSizesRef.current &&
        currentHorizontalSizesRef.current.length >= 2
      ) {
        if (currentHorizontalSizesRef.current[0] >= 200) {
          previousHorizontalSizesRef.current = [
            ...currentHorizontalSizesRef.current,
          ];
        }
      }
      setIsDescriptionMaximized(true);
      if (allotment) {
        const totalWidth = getContainerWidth();
        allotment.resize([totalWidth, 0]);
      }
    }

    setTimeout(() => {
      isHorizontalTransitioningRef.current = false;
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("resize"));
      }
    }, 300);
  }, [isDescriptionMaximized]);

  const onSizesChange = useCallback(
    (sizes: number[]) => {
      if (isTransitioningRef.current) return;
      if (sizes && sizes.length >= 2) {
        const bottomSize = sizes[1];
        // Only record valid split when neither collapsed nor maximized and bottom panel is reasonably sized
        if (
          !isVisualizerCollapsed &&
          !isVisualizerMaximized &&
          bottomSize >= 80
        ) {
          currentSizesRef.current = sizes;
          previousSizesRef.current = sizes;
        }
        // If user manually drags divider with mouse down to collapsed height (<= 44px)
        if (bottomSize <= 44 && !isVisualizerCollapsed) {
          setIsVisualizerCollapsed(true);
        } else if (bottomSize > 70 && isVisualizerCollapsed) {
          setIsVisualizerCollapsed(false);
        }
      }
    },
    [isVisualizerCollapsed, isVisualizerMaximized],
  );

  const setCollapsed = useCallback(
    (collapsed: boolean) => {
      const allotment = verticalAllotmentRef.current;
      isTransitioningRef.current = true;

      if (collapsed) {
        // COLLAPSE: save current height first, then collapse to 40px (tabs header)
        if (
          !isVisualizerMaximized &&
          currentSizesRef.current &&
          currentSizesRef.current.length >= 2
        ) {
          if (currentSizesRef.current[1] >= 80) {
            previousSizesRef.current = [...currentSizesRef.current];
          }
        }
        setIsVisualizerMaximized(false);
        setIsVisualizerCollapsed(true);
        if (allotment) {
          const totalHeight = getContainerHeight();
          const bottomHeight = 40;
          const topHeight = Math.max(100, totalHeight - bottomHeight);
          allotment.resize([topHeight, bottomHeight]);
          requestAnimationFrame(() => {
            try {
              allotment.resize([topHeight, bottomHeight]);
            } catch {}
          });
        }
      } else {
        // EXPAND: restore previous height or default 50%
        setIsVisualizerCollapsed(false);
        const applyExpand = () => {
          if (allotment) {
            const totalHeight = getContainerHeight();
            let prevBottom = previousSizesRef.current?.[1];
            if (!prevBottom || prevBottom < 80) {
              prevBottom = Math.round(totalHeight * 0.5);
            }
            // Ensure top pane has at least 100px (its minSize)
            prevBottom = Math.min(prevBottom, Math.max(80, totalHeight - 100));
            const prevTop = totalHeight - prevBottom;
            try {
              allotment.resize([prevTop, prevBottom]);
            } catch {}
          }
        };

        applyExpand();
        requestAnimationFrame(() => {
          applyExpand();
          setTimeout(applyExpand, 50);
        });
      }

      setTimeout(() => {
        isTransitioningRef.current = false;
      }, 400);
    },
    [isVisualizerMaximized],
  );

  const toggleVisualizerCollapse = useCallback(() => {
    setCollapsed(!isVisualizerCollapsed);
  }, [setCollapsed, isVisualizerCollapsed]);

  const maximizeVisualizer = useCallback(() => {
    const allotment = verticalAllotmentRef.current;
    isTransitioningRef.current = true;
    if (
      !isVisualizerCollapsed &&
      currentSizesRef.current &&
      currentSizesRef.current.length >= 2
    ) {
      if (currentSizesRef.current[1] >= 80) {
        previousSizesRef.current = [...currentSizesRef.current];
      }
    }
    setIsVisualizerCollapsed(false);
    setIsVisualizerMaximized(true);
    if (allotment) {
      const totalHeight = getContainerHeight();
      allotment.resize([0, totalHeight]);
    }
    setTimeout(() => {
      isTransitioningRef.current = false;
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("resize"));
      }
    }, 300);
  }, [isVisualizerCollapsed]);

  const toggleVisualizerMaximize = useCallback(() => {
    const allotment = verticalAllotmentRef.current;
    isTransitioningRef.current = true;

    if (isVisualizerMaximized) {
      // RESTORE: restore previous split size
      setIsVisualizerMaximized(false);
      if (allotment) {
        const totalHeight = getContainerHeight();
        let prevBottom = previousSizesRef.current?.[1];
        if (!prevBottom || prevBottom < 80) {
          prevBottom = Math.round(totalHeight * 0.4);
        }
        prevBottom = Math.min(prevBottom, Math.max(80, totalHeight - 100));
        const prevTop = totalHeight - prevBottom;
        allotment.resize([prevTop, prevBottom]);
      }
    } else {
      maximizeVisualizer();
      return;
    }

    setTimeout(() => {
      isTransitioningRef.current = false;
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("resize"));
      }
    }, 300);
  }, [isVisualizerMaximized, maximizeVisualizer]);

  const setVisualizerMaximized = useCallback(
    (maximized: boolean) => {
      if (maximized) {
        maximizeVisualizer();
      } else if (isVisualizerMaximized) {
        toggleVisualizerMaximize();
      }
    },
    [maximizeVisualizer, isVisualizerMaximized, toggleVisualizerMaximize],
  );

  // Listen for maximize bottom panel event (e.g. triggered on Run or Debug)
  React.useEffect(() => {
    const handleMaximize = () => {
      maximizeVisualizer();
    };

    window.addEventListener("algotrace:maximize-bottom-panel", handleMaximize);
    return () =>
      window.removeEventListener(
        "algotrace:maximize-bottom-panel",
        handleMaximize,
      );
  }, [maximizeVisualizer]);

  // Programmatically reset all panels and sizes back to default workspace layout (50/50 horizontal, 60/40 vertical)
  const resetWorkspaceLayout = useCallback(() => {
    isTransitioningRef.current = true;
    isHorizontalTransitioningRef.current = true;

    // Reset boolean states
    setIsVisualizerMaximized(false);
    setIsDescriptionMaximized(false);
    setIsVisualizerCollapsed(false);

    // Reset execution store fullscreen states
    useExecutionStore.getState().setEditorFullscreen(false);
    useExecutionStore.getState().setIsFocusMode(false);
    useExecutionStore.getState().setVisualizerFullscreen(false);

    const applyDefaultSizes = () => {
      const totalWidth = getContainerWidth();
      const leftWidth = Math.round(totalWidth * 0.4);
      const rightWidth = totalWidth - leftWidth;

      if (horizontalAllotmentRef.current) {
        try {
          horizontalAllotmentRef.current.resize([leftWidth, rightWidth]);
        } catch {}
        currentHorizontalSizesRef.current = [leftWidth, rightWidth];
        previousHorizontalSizesRef.current = [leftWidth, rightWidth];
      }

      const totalHeight = getContainerHeight();
      const topHeight = Math.round(totalHeight * 0.6);
      const bottomHeight = totalHeight - topHeight;

      if (verticalAllotmentRef.current) {
        try {
          verticalAllotmentRef.current.resize([topHeight, bottomHeight]);
        } catch {}
        currentSizesRef.current = [topHeight, bottomHeight];
        previousSizesRef.current = [topHeight, bottomHeight];
      }
    };

    applyDefaultSizes();
    requestAnimationFrame(() => {
      applyDefaultSizes();
      setTimeout(applyDefaultSizes, 50);
    });

    setTimeout(() => {
      isTransitioningRef.current = false;
      isHorizontalTransitioningRef.current = false;
    }, 300);
  }, []);

  // Set horizontal split ratio for Debug Mode: Left Panel 28% (within 25% - 30%), Right Column 72% (70% - 75%)
  const setDebugHorizontalSplit = useCallback(() => {
    isHorizontalTransitioningRef.current = true;
    setIsDescriptionMaximized(false);

    const applyDebugSizes = () => {
      const totalWidth = getContainerWidth();
      // Exactly 28% left (within 25% - 30% range) and 72% right (within 70% - 75% range)
      const leftWidth = Math.round(totalWidth * 0.28);
      const rightWidth = totalWidth - leftWidth;

      if (horizontalAllotmentRef.current) {
        try {
          horizontalAllotmentRef.current.resize([leftWidth, rightWidth]);
        } catch {}
        currentHorizontalSizesRef.current = [leftWidth, rightWidth];
        previousHorizontalSizesRef.current = [leftWidth, rightWidth];
      }
    };

    applyDebugSizes();
    requestAnimationFrame(() => {
      applyDebugSizes();
      setTimeout(applyDebugSizes, 50);
    });

    setTimeout(() => {
      isHorizontalTransitioningRef.current = false;
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("resize"));
      }
    }, 300);
  }, []);

  // Completely collapse left sidebar to size 0 (Full Size mode)
  const collapseLeftSidebar = useCallback(() => {
    isHorizontalTransitioningRef.current = true;
    if (horizontalAllotmentRef.current) {
      const totalWidth = getContainerWidth();
      try {
        horizontalAllotmentRef.current.resize([0, totalWidth]);
      } catch {}
    }
    setTimeout(() => {
      isHorizontalTransitioningRef.current = false;
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("resize"));
      }
    }, 300);
  }, []);

  // Set Max Size Mode: Left Sidebar ~28%, Right Column ~72%, and inside Right Column: Top Editor ~28%, Bottom Visualizer ~72%
  // Both Left Sidebar and Top Editor are STILL VISIBLE, just taking up less space
  const setDebugMaxSize = useCallback(() => {
    isHorizontalTransitioningRef.current = true;
    isTransitioningRef.current = true;
    setIsDescriptionMaximized(false);
    setIsVisualizerMaximized(false);
    setIsVisualizerCollapsed(false);

    const applyMaxSizeSizes = () => {
      const totalWidth = getContainerWidth();
      const leftWidth = Math.round(totalWidth * 0.28);
      const rightWidth = totalWidth - leftWidth;

      if (horizontalAllotmentRef.current) {
        try {
          horizontalAllotmentRef.current.resize([leftWidth, rightWidth]);
        } catch {}
        currentHorizontalSizesRef.current = [leftWidth, rightWidth];
        previousHorizontalSizesRef.current = [leftWidth, rightWidth];
      }

      const totalHeight = getContainerHeight();
      const topHeight = Math.round(totalHeight * 0.28);
      const bottomHeight = totalHeight - topHeight;

      if (verticalAllotmentRef.current) {
        try {
          verticalAllotmentRef.current.resize([topHeight, bottomHeight]);
        } catch {}
        currentSizesRef.current = [topHeight, bottomHeight];
        previousSizesRef.current = [topHeight, bottomHeight];
      }
    };

    applyMaxSizeSizes();
    requestAnimationFrame(() => {
      applyMaxSizeSizes();
      setTimeout(applyMaxSizeSizes, 50);
    });

    setTimeout(() => {
      isHorizontalTransitioningRef.current = false;
      isTransitioningRef.current = false;
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("resize"));
      }
    }, 300);
  }, []);

  // Set Full Size Mode (Absolute Full Screen): Both Left Sidebar and Top Editor collapsed to 0, Visualizer occupies 100%
  const setDebugFullSize = useCallback(() => {
    isHorizontalTransitioningRef.current = true;
    isTransitioningRef.current = true;
    setIsVisualizerMaximized(true);
    setIsVisualizerCollapsed(false);

    const applyFullSize = () => {
      const totalWidth = getContainerWidth();
      if (horizontalAllotmentRef.current) {
        try {
          horizontalAllotmentRef.current.resize([0, totalWidth]);
        } catch {}
      }

      const totalHeight = getContainerHeight();
      if (verticalAllotmentRef.current) {
        try {
          verticalAllotmentRef.current.resize([0, totalHeight]);
        } catch {}
      }
    };

    applyFullSize();
    requestAnimationFrame(() => {
      applyFullSize();
      setTimeout(applyFullSize, 50);
    });

    setTimeout(() => {
      isHorizontalTransitioningRef.current = false;
      isTransitioningRef.current = false;
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("resize"));
      }
    }, 300);
  }, []);

  // Listen for programmatic reset workspace layout event
  React.useEffect(() => {
    const handleReset = () => {
      resetWorkspaceLayout();
    };
    window.addEventListener("algotrace:reset-workspace-layout", handleReset);
    return () =>
      window.removeEventListener(
        "algotrace:reset-workspace-layout",
        handleReset,
      );
  }, [resetWorkspaceLayout]);

  // Listen for programmatic debug workspace layout event
  React.useEffect(() => {
    const handleDebug = () => {
      setDebugHorizontalSplit();
    };
    window.addEventListener("algotrace:debug-workspace-layout", handleDebug);
    return () =>
      window.removeEventListener(
        "algotrace:debug-workspace-layout",
        handleDebug,
      );
  }, [setDebugHorizontalSplit]);

  // Escape key restores panels when maximized
  React.useEffect(() => {
    if (!isVisualizerMaximized && !isDescriptionMaximized) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isDescriptionMaximized) {
          toggleDescriptionMaximize();
        } else if (isVisualizerMaximized) {
          toggleVisualizerMaximize();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isVisualizerMaximized,
    isDescriptionMaximized,
    toggleVisualizerMaximize,
    toggleDescriptionMaximize,
  ]);

  return (
    <WorkspacePanelContext.Provider
      value={{
        verticalAllotmentRef,
        horizontalAllotmentRef,
        isVisualizerMaximized,
        isVisualizerCollapsed,
        isDescriptionMaximized,
        toggleVisualizerMaximize,
        toggleVisualizerCollapse,
        toggleDescriptionMaximize,
        maximizeVisualizer,
        setIsVisualizerCollapsed: setCollapsed,
        setIsVisualizerMaximized: setVisualizerMaximized,
        setIsDescriptionMaximized,
        resetWorkspaceLayout,
        setDebugHorizontalSplit,
        collapseLeftSidebar,
        setDebugMaxSize,
        setDebugFullSize,
        onSizesChange,
        onHorizontalSizesChange,
      }}
    >
      {children}
    </WorkspacePanelContext.Provider>
  );
}

export function useWorkspacePanels() {
  const context = useContext(WorkspacePanelContext);
  if (!context) {
    return {
      verticalAllotmentRef: { current: null },
      horizontalAllotmentRef: { current: null },
      isVisualizerMaximized: false,
      isVisualizerCollapsed: false,
      isDescriptionMaximized: false,
      toggleVisualizerMaximize: () => {},
      toggleVisualizerCollapse: () => {},
      toggleDescriptionMaximize: () => {},
      maximizeVisualizer: () => {},
      setIsVisualizerCollapsed: () => {},
      setIsVisualizerMaximized: () => {},
      setIsDescriptionMaximized: () => {},
      resetWorkspaceLayout: () => {},
      setDebugHorizontalSplit: () => {},
      collapseLeftSidebar: () => {},
      setDebugMaxSize: () => {},
      setDebugFullSize: () => {},
      onSizesChange: () => {},
      onHorizontalSizesChange: () => {},
    };
  }
  return context;
}
