"use client";

import { LocalVariablesPanel } from "@/components/player/LocalVariablesPanel";
import { PanelResizeGrip, usePanelResize } from "@/lib/hooks/usePanelResize";
import { setupMonaco } from "@/lib/monaco/setup";
import { useExecutionStore } from "@/lib/store/execution-store";
import { formatInlineEvaluationDisplay } from "@/lib/tracker/execution-tracker";
import { ProblemDef } from "@/types";
import Editor, { BeforeMount, Monaco, OnMount } from "@monaco-editor/react";
import { motion, useDragControls } from "framer-motion";
import {
  CircleDot,
  Code2,
  GripHorizontal,
  Loader2,
  Variable,
  X,
} from "lucide-react";
import type * as monacoType from "monaco-editor";
import React, { useCallback, useEffect, useRef } from "react";

interface FloatingCodePanelProps {
  problem: ProblemDef;
  containerRef?: React.RefObject<HTMLDivElement | null>;
}

export function FloatingCodePanel({
  problem,
  containerRef,
}: FloatingCodePanelProps) {
  const isFullscreen = useExecutionStore((state) => state.visualizerFullscreen);
  const isFloatingCodeOpen = useExecutionStore(
    (state) => state.isFloatingCodeOpen,
  );
  const setIsFloatingCodeOpen = useExecutionStore(
    (state) => state.setIsFloatingCodeOpen,
  );
  const currentCode = useExecutionStore((state) => state.currentCode);
  const activeLanguage = useExecutionStore((state) => state.activeLanguage);
  const frames = useExecutionStore((state) => state.frames);
  const currentStep = useExecutionStore((state) => state.currentStep);
  const breakpoints = useExecutionStore((state) => state.breakpoints);
  const [activeTab, setActiveTab] = React.useState<"code" | "variables">(
    "code",
  );

  const [isMobile, setIsMobile] = React.useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth < 768;
  });

  React.useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const panelDragControls = useDragControls();

  const editorRef = useRef<monacoType.editor.IStandaloneCodeEditor | null>(
    null,
  );
  const monacoRef = useRef<Monaco | null>(null);
  const decorationsCollectionRef =
    useRef<monacoType.editor.IEditorDecorationsCollection | null>(null);
  const lineDecorationsRef = useRef<string[]>([]);
  const inlineEvalCollectionRef =
    useRef<monacoType.editor.IEditorDecorationsCollection | null>(null);
  const inlineEvalDecorationsRef = useRef<string[]>([]);
  const inlineEvalDebounceTimerRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const breakpointCollectionRef =
    useRef<monacoType.editor.IEditorDecorationsCollection | null>(null);
  const breakpointDecorationsRef = useRef<string[]>([]);

  const currentFrame =
    frames && frames.length > 0 ? frames[currentStep] : undefined;
  const activeLine = currentFrame?.line;

  // Clean up inline evaluation debounce timer on unmount
  useEffect(() => {
    const timer = inlineEvalDebounceTimerRef.current;
    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, []);

  // Resolve active starter code fallback
  const fallbackCode =
    activeLanguage === "javascript"
      ? (problem.starterCodes?.javascript ?? problem.starterCode)
      : activeLanguage === "cpp"
        ? (problem.starterCodes?.cpp ?? problem.starterCode)
        : (problem.starterCodes?.typescript ?? problem.starterCode);

  const displayCode = currentCode || fallbackCode;

  // Update executing line highlight
  const updateLineHighlight = useCallback(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    const model = editor.getModel();
    if (!model || model.isDisposed()) return;

    if (!frames || frames.length === 0 || !activeLine) {
      if (decorationsCollectionRef.current) {
        decorationsCollectionRef.current.clear();
      }
      if (lineDecorationsRef.current.length > 0) {
        lineDecorationsRef.current = editor.deltaDecorations(
          lineDecorationsRef.current,
          [],
        );
      }
      return;
    }

    if (activeLine > 0 && activeLine <= model.getLineCount()) {
      const isBreakpoint = breakpoints.includes(activeLine);
      const decorationOptions = {
        range: new monaco.Range(activeLine, 1, activeLine, 1),
        options: {
          isWholeLine: true,
          className: "algo-executing-line algo-inline-eval-active-line",
          glyphMarginClassName: isBreakpoint
            ? undefined
            : "algo-executing-glyph",
          overviewRuler: {
            color: "#00B8A3",
            position: monaco.editor.OverviewRulerLane.Full,
          },
        },
      };

      if (typeof editor.createDecorationsCollection === "function") {
        if (!decorationsCollectionRef.current) {
          decorationsCollectionRef.current =
            editor.createDecorationsCollection();
        }
        decorationsCollectionRef.current.set([decorationOptions]);
      } else {
        lineDecorationsRef.current = editor.deltaDecorations(
          lineDecorationsRef.current,
          [decorationOptions],
        );
      }

      if (!isMobile) {
        editor.revealLineInCenter(activeLine);
      } else {
        editor.revealLineInCenterIfOutsideViewport(activeLine);
      }
    } else {
      if (decorationsCollectionRef.current) {
        decorationsCollectionRef.current.clear();
      }
      if (lineDecorationsRef.current.length > 0) {
        lineDecorationsRef.current = editor.deltaDecorations(
          lineDecorationsRef.current,
          [],
        );
      }
    }
  }, [frames, activeLine, breakpoints, isMobile]);

  // Dedicated Inline Variable Evaluation Effect (Directly driven by currentFrame)
  const updateInlineEvaluationDecorations = useCallback(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    const model = editor.getModel();
    if (!model || model.isDisposed()) return;

    const clearInlineDecorations = () => {
      if (inlineEvalCollectionRef.current) {
        inlineEvalCollectionRef.current.clear();
      }
      if (inlineEvalDecorationsRef.current.length > 0) {
        inlineEvalDecorationsRef.current = editor.deltaDecorations(
          inlineEvalDecorationsRef.current,
          [],
        );
      }
    };

    if (!currentFrame || !currentFrame.line) {
      clearInlineDecorations();
      return;
    }

    const frameLine = currentFrame.line;
    if (frameLine <= 0 || frameLine > model.getLineCount()) {
      clearInlineDecorations();
      return;
    }

    const inlineEval = currentFrame.inlineEvaluation;
    const displayText = formatInlineEvaluationDisplay(inlineEval);
    if (!displayText) {
      clearInlineDecorations();
      return;
    }

    let inlineClass = "algo-inline-eval-badge algo-inline-eval-muted";
    if (inlineEval?.conditionResult === true) {
      inlineClass = "algo-inline-eval-badge algo-inline-eval-true";
    } else if (inlineEval?.conditionResult === false) {
      inlineClass = "algo-inline-eval-badge algo-inline-eval-false";
    }

    const maxCol = model.getLineMaxColumn(frameLine);
    const range = new monaco.Range(frameLine, maxCol, frameLine, maxCol);

    const evalDecoration = {
      range: range,
      options: {
        description: "inline-eval-badge",
        showIfCollapsed: true,
        stickiness: 1, // TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges
        after: {
          content: displayText,
          inlineClassName: inlineClass,
        },
      },
    };

    if (typeof editor.createDecorationsCollection === "function") {
      if (!inlineEvalCollectionRef.current) {
        inlineEvalCollectionRef.current = editor.createDecorationsCollection(
          [],
        );
      }
      inlineEvalCollectionRef.current.set([evalDecoration]);
    } else {
      inlineEvalDecorationsRef.current = editor.deltaDecorations(
        inlineEvalDecorationsRef.current,
        [evalDecoration],
      );
    }
  }, [currentFrame]);

  useEffect(() => {
    updateInlineEvaluationDecorations();
  }, [updateInlineEvaluationDecorations]);

  // Update breakpoint glyphs in floating read-only editor
  const updateBreakpointDecorations = useCallback(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    const model = editor.getModel();
    if (!model || model.isDisposed()) return;

    const totalLines = model.getLineCount();
    const validBreakpoints = breakpoints.filter(
      (l) => l > 0 && l <= totalLines,
    );

    const decorations = validBreakpoints.map((line) => ({
      range: new monaco.Range(line, 1, line, 1),
      options: {
        isWholeLine: false,
        glyphMarginClassName: "algo-breakpoint-glyph",
        glyphMarginHoverMessage: { value: `Breakpoint (Line ${line})` },
        overviewRuler: {
          color: "#EF4444",
          position: monaco.editor.OverviewRulerLane.Left,
        },
      },
    }));

    if (typeof editor.createDecorationsCollection === "function") {
      if (!breakpointCollectionRef.current) {
        breakpointCollectionRef.current = editor.createDecorationsCollection();
      }
      breakpointCollectionRef.current.set(decorations);
    } else {
      breakpointDecorationsRef.current = editor.deltaDecorations(
        breakpointDecorationsRef.current,
        decorations,
      );
    }
  }, [breakpoints]);

  useEffect(() => {
    updateLineHighlight();
  }, [updateLineHighlight]);

  useEffect(() => {
    updateBreakpointDecorations();
  }, [updateBreakpointDecorations]);

  // Enhance Execution Line Visibility: Auto-scroll Monaco to active line on step change (desktop only)
  useEffect(() => {
    if (isMobile) return;
    const editor = editorRef.current;
    if (!editor) return;
    const model = editor.getModel();
    if (!model || model.isDisposed()) return;

    if (activeLine && activeLine > 0 && activeLine <= model.getLineCount()) {
      editor.revealLineInCenter(activeLine);
    }
  }, [currentStep, activeLine, isMobile]);

  // State Restoration: Automatically restore line highlight whenever panel reopens
  useEffect(() => {
    if (!isFloatingCodeOpen) {
      if (decorationsCollectionRef.current) {
        try {
          decorationsCollectionRef.current.clear();
        } catch {
          // ignore
        }
      }
      decorationsCollectionRef.current = null;
      breakpointCollectionRef.current = null;
      lineDecorationsRef.current = [];
      breakpointDecorationsRef.current = [];
      editorRef.current = null;
    } else {
      updateLineHighlight();
      updateBreakpointDecorations();
      updateInlineEvaluationDecorations();
      const timer = setTimeout(() => {
        updateLineHighlight();
        updateBreakpointDecorations();
        updateInlineEvaluationDecorations();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [
    isFloatingCodeOpen,
    updateLineHighlight,
    updateBreakpointDecorations,
    updateInlineEvaluationDecorations,
  ]);

  const handleBeforeMount: BeforeMount = (monaco: Monaco) => {
    setupMonaco(monaco);
  };

  const handleOnMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    monaco.editor.setTheme("tokyo-night");

    const model = editor.getModel();
    if (model && !model.isDisposed()) {
      if (model.getValue() !== displayCode) {
        model.setValue(displayCode);
      }
    }

    if (typeof editor.createDecorationsCollection === "function") {
      decorationsCollectionRef.current = editor.createDecorationsCollection([]);
      breakpointCollectionRef.current = editor.createDecorationsCollection([]);
      inlineEvalCollectionRef.current = editor.createDecorationsCollection([]);
    }

    // Lock breakpoints in floating read-only code panel during active debug mode
    editor.onMouseDown((e: monacoType.editor.IEditorMouseEvent) => {
      const targetType = e.target.type;
      const isGlyphGutter =
        targetType === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN ||
        targetType === monaco.editor.MouseTargetType.GUTTER_LINE_NUMBERS ||
        targetType === monaco.editor.MouseTargetType.GUTTER_LINE_DECORATIONS ||
        (targetType as any) === 2 ||
        (targetType as any) === 3 ||
        (targetType as any) === 4;

      if (isGlyphGutter) {
        // Strictly ignore glyph margin clicks in read-only debug mode
        return;
      }
    });

    updateLineHighlight();
    updateBreakpointDecorations();
    updateInlineEvaluationDecorations();
    setTimeout(() => {
      updateLineHighlight();
      updateBreakpointDecorations();
      updateInlineEvaluationDecorations();
    }, 50);
  };

  // Strictly synchronize read-only floating editor's model value whenever displayCode changes
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const model = editor.getModel();
    if (model && !model.isDisposed()) {
      if (model.getValue() !== displayCode) {
        model.setValue(displayCode);
      }
    }
  }, [displayCode]);

  // Enforce locked custom Tokyo Night theme if mounted while panel is open
  useEffect(() => {
    if (monacoRef.current) {
      monacoRef.current.editor.setTheme("tokyo-night");
    }
  }, []);

  const monacoLanguage =
    activeLanguage === "cpp"
      ? "cpp"
      : activeLanguage === "javascript"
        ? "javascript"
        : "typescript";

  const defaultWidth = 440;
  const defaultHeight = 320;

  const containerW =
    containerRef?.current?.clientWidth ??
    (typeof window !== "undefined" ? window.innerWidth : 800);
  const containerH =
    containerRef?.current?.clientHeight ??
    (typeof window !== "undefined" ? window.innerHeight : 600);

  const defaultX = Math.max(20, Math.round((containerW - defaultWidth) / 2));
  const defaultY = Math.max(20, Math.round((containerH - defaultHeight) / 2));

  const {
    size,
    setSize,
    handleResizeRight,
    handleResizeBottom,
    handleResizeBottomRight,
  } = usePanelResize({
    initialWidth: defaultWidth,
    initialHeight: defaultHeight,
    minWidth: 320,
    minHeight: 220,
    maxWidth: 900,
    maxHeight: 800,
  });

  const [resetCount, setResetCount] = React.useState(0);

  React.useEffect(() => {
    const handleReset = () => {
      setResetCount((c) => c + 1);
      setSize({
        width: 440,
        height: 320,
      });
    };

    const handleWindowResize = () => {
      if (containerRef?.current) {
        const rect = containerRef.current.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setSize((prev) => {
            const maxAllowedW = Math.max(320, rect.width - 40);
            const maxAllowedH = Math.max(220, rect.height - 40);
            if (prev.width > maxAllowedW || prev.height > maxAllowedH) {
              return {
                width: Math.min(prev.width, maxAllowedW),
                height: Math.min(prev.height, maxAllowedH),
              };
            }
            return prev;
          });
        }
      }
    };

    window.addEventListener("algotrace:reset-workspace-layout", handleReset);
    window.addEventListener("resize", handleWindowResize);
    return () => {
      window.removeEventListener(
        "algotrace:reset-workspace-layout",
        handleReset,
      );
      window.removeEventListener("resize", handleWindowResize);
    };
  }, [containerRef, setSize]);

  const isDebugMode = useExecutionStore((state) => state.isDebugMode);
  const prevDebugModeRef = useRef(isDebugMode);

  useEffect(() => {
    // When entering debug mode, reset spawn position to default top-left quadrant
    if (!prevDebugModeRef.current && isDebugMode) {
      setResetCount((c) => c + 1);
      setSize({
        width: 440,
        height: 320,
      });
    }
    prevDebugModeRef.current = isDebugMode;
  }, [isDebugMode, setSize]);

  useEffect(() => {
    setResetCount((c) => c + 1);
  }, [problem.id]);

  // Only render during active debug sessions
  if (!isDebugMode) {
    return null;
  }

  // Only render when Visualizer is in Fullscreen mode (on mobile) or when open on desktop
  if (isMobile && !isFullscreen) {
    return null;
  }

  if (!isFloatingCodeOpen) {
    return null;
  }

  // Derive function signature chip label (e.g. </> hasCycle())
  const fnMatch = problem.starterCode?.match(/function\s+([a-zA-Z0-9_$]+)/);
  const functionName = fnMatch ? fnMatch[1] : problem.id.replace(/-/g, "_");
  const functionSignature = `</> ${functionName}()`;

  const panelHeader = (
    <div
      onPointerDown={(e) => {
        if (isMobile) return;
        const target = e.target as HTMLElement;
        if (target.closest('button, input, select, [role="button"]')) return;
        panelDragControls.start(e);
      }}
      style={{ touchAction: isMobile ? "auto" : "none" }}
      className={`floating-code-panel-header flex items-center justify-between px-3 py-2 border-b border-border/80 bg-panel-hover/60 text-xs select-none gap-2 pointer-events-auto ${
        isMobile ? "cursor-default" : "cursor-grab active:cursor-grabbing"
      }`}
    >
      <div className="flex items-center gap-2 overflow-hidden min-w-0">
        {!isMobile && (
          <GripHorizontal className="h-4 w-4 text-muted shrink-0 pointer-events-none" />
        )}
        {isMobile ? (
          <div className="flex items-center gap-1 bg-black/20 dark:bg-black/40 p-0.5 rounded-lg border border-border/60 pointer-events-auto">
            <button
              type="button"
              onClick={() => setActiveTab("code")}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                activeTab === "code"
                  ? "bg-panel text-foreground shadow-sm font-semibold"
                  : "text-muted hover:text-foreground"
              }`}
            >
              <Code2 className="h-3 w-3 text-easy" />
              <span>Code</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("variables")}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                activeTab === "variables"
                  ? "bg-panel text-foreground shadow-sm font-semibold"
                  : "text-muted hover:text-foreground"
              }`}
            >
              <Variable className="h-3 w-3 text-medium" />
              <span>Variables</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-panel border border-border/80 text-easy font-mono text-xs font-semibold shadow-xs select-none pointer-events-none">
            <Code2 className="h-3.5 w-3.5 text-easy shrink-0" />
            <span>{functionSignature}</span>
          </div>
        )}
        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-black/20 dark:bg-black/40 text-muted border border-border/60 shrink-0 pointer-events-none">
          {activeLanguage}
        </span>
        {activeLine && (
          <span className="flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-easy/20 text-easy border border-easy/40 font-semibold animate-in fade-in shrink-0 pointer-events-none">
            <span className="h-1.5 w-1.5 rounded-full bg-easy animate-pulse" />
            Line {activeLine}
          </span>
        )}
        {breakpoints.length > 0 && (
          <span className="flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/40 shrink-0 pointer-events-none">
            <CircleDot className="h-2.5 w-2.5 fill-current" />
            {breakpoints.length}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => setIsFloatingCodeOpen(false)}
        className="p-1 rounded text-muted hover:text-foreground hover:bg-panel transition-colors cursor-pointer shrink-0 pointer-events-auto"
        title="Close floating code panel"
        aria-label="Close floating code panel"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  const editorCanvas = (
    <div className="flex-1 min-h-0 w-full h-full overflow-hidden bg-background/50">
      <Editor
        height="100%"
        path={`file:///floating-readonly-${problem.id}-${activeLanguage}.${activeLanguage === "cpp" ? "cpp" : activeLanguage === "javascript" ? "js" : "ts"}`}
        language={monacoLanguage}
        value={displayCode}
        theme="tokyo-night"
        beforeMount={handleBeforeMount}
        onMount={handleOnMount}
        keepCurrentModel={true}
        saveViewState={true}
        loading={
          <div className="flex h-full w-full items-center justify-center bg-background/50 text-xs text-muted">
            <Loader2 className="h-4 w-4 animate-spin text-easy mr-2" />
            <span>Loading editor...</span>
          </div>
        }
        options={{
          readOnly: true,
          domReadOnly: true,
          glyphMargin: true,
          lineNumbers: "on",
          lineNumbersMinChars: 3,
          minimap: { enabled: false },
          fontSize: 13,
          lineHeight: 20,
          scrollBeyondLastLine: false,
          wordWrap: "on",
          automaticLayout: true,
          folding: true,
          renderLineHighlight: "none",
          fontFamily: "'JetBrains Mono', monospace",
          "semanticHighlighting.enabled": false,
        }}
      />
    </div>
  );

  const panelContent =
    isMobile && activeTab === "variables" ? (
      <div className="flex-1 min-h-0 w-full h-full overflow-y-auto bg-background/50">
        <LocalVariablesPanel />
      </div>
    ) : (
      editorCanvas
    );

  // Mobile layout: Fixed top sheet overlay across the screen
  if (isMobile) {
    return (
      <div className="fixed inset-x-2 top-13 z-[45] flex flex-col h-60 max-h-[45vh] rounded-xl border border-border/80 bg-panel/95 backdrop-blur-md shadow-2xl overflow-hidden select-none animate-in fade-in slide-in-from-top-2 pointer-events-auto">
        {panelHeader}
        {panelContent}
      </div>
    );
  }

  // Desktop layout: Draggable & Resizable floating window
  return (
    <motion.div
      key={`floating-code-panel-${resetCount}`}
      initial={false}
      drag
      dragControls={panelDragControls}
      dragListener={false}
      dragMomentum={false}
      dragConstraints={containerRef}
      dragElastic={0}
      className="nodrag absolute z-[50] flex flex-col rounded-xl border border-border/80 bg-panel/95 backdrop-blur-md shadow-2xl overflow-hidden select-none pointer-events-auto"
      style={{
        top: defaultY,
        left: defaultX,
        width: size.width,
        height: size.height,
        maxWidth: "calc(100% - 24px)",
        maxHeight: "calc(100% - 32px)",
      }}
    >
      {panelHeader}
      {panelContent}
      <PanelResizeGrip
        onResizeBottomRight={handleResizeBottomRight}
        onResizeRight={handleResizeRight}
        onResizeBottom={handleResizeBottom}
      />
    </motion.div>
  );
}
