'use client';

import { LocalVariablesPanel } from '@/components/player/LocalVariablesPanel';
import { PanelResizeGrip, usePanelResize } from '@/lib/hooks/usePanelResize';
import { useExecutionStore } from '@/lib/store/execution-store';
import { useThemeStore } from '@/lib/store/theme-store';
import { ProblemDef } from '@/types';
import Editor, { Monaco, OnMount } from '@monaco-editor/react';
import { motion, useDragControls } from 'framer-motion';
import {
  CircleDot,
  Code2,
  GripHorizontal,
  Variable,
  X,
} from 'lucide-react';
import type * as monacoType from 'monaco-editor';
import React, { useCallback, useEffect, useRef } from 'react';

interface FloatingCodePanelProps {
  problem: ProblemDef;
}

export function FloatingCodePanel({ problem }: FloatingCodePanelProps) {
  const isFullscreen = useExecutionStore((state) => state.visualizerFullscreen);
  const isFloatingCodeOpen = useExecutionStore((state) => state.isFloatingCodeOpen);
  const setIsFloatingCodeOpen = useExecutionStore((state) => state.setIsFloatingCodeOpen);
  const currentCode = useExecutionStore((state) => state.currentCode);
  const activeLanguage = useExecutionStore((state) => state.activeLanguage);
  const frames = useExecutionStore((state) => state.frames);
  const currentStep = useExecutionStore((state) => state.currentStep);
  const breakpoints = useExecutionStore((state) => state.breakpoints);
  const toggleBreakpoint = useExecutionStore((state) => state.toggleBreakpoint);
  const theme = useThemeStore((state) => state.theme);
  const [activeTab, setActiveTab] = React.useState<'code' | 'variables'>('code');

  const [isMobile, setIsMobile] = React.useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768;
  });

  React.useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const chipDragControls = useDragControls();
  const panelDragControls = useDragControls();

  const editorRef = useRef<monacoType.editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const decorationsCollectionRef = useRef<monacoType.editor.IEditorDecorationsCollection | null>(null);
  const lineDecorationsRef = useRef<string[]>([]);
  const breakpointCollectionRef = useRef<monacoType.editor.IEditorDecorationsCollection | null>(null);
  const breakpointDecorationsRef = useRef<string[]>([]);

  const currentFrame = frames && frames.length > 0 ? frames[currentStep] : undefined;
  const activeLine = currentFrame?.line;

  // Resolve active starter code fallback
  const fallbackCode =
    activeLanguage === 'javascript'
      ? problem.starterCodes?.javascript ?? problem.starterCode
      : activeLanguage === 'cpp'
        ? problem.starterCodes?.cpp ?? problem.starterCode
        : problem.starterCodes?.typescript ?? problem.starterCode;

  const displayCode = currentCode || fallbackCode;

  // Update executing line highlight in floating read-only editor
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
        lineDecorationsRef.current = editor.deltaDecorations(lineDecorationsRef.current, []);
      }
      return;
    }

    if (activeLine > 0 && activeLine <= model.getLineCount()) {
      const isBreakpoint = breakpoints.includes(activeLine);
      const decorationOptions = {
        range: new monaco.Range(activeLine, 1, activeLine, 1),
        options: {
          isWholeLine: true,
          className: 'algo-executing-line',
          glyphMarginClassName: isBreakpoint ? undefined : 'algo-executing-glyph',
          overviewRuler: {
            color: '#00B8A3',
            position: monaco.editor.OverviewRulerLane.Full,
          },
        },
      };

      if (typeof editor.createDecorationsCollection === 'function') {
        if (!decorationsCollectionRef.current) {
          decorationsCollectionRef.current = editor.createDecorationsCollection();
        }
        decorationsCollectionRef.current.set([decorationOptions]);
      } else {
        lineDecorationsRef.current = editor.deltaDecorations(lineDecorationsRef.current, [decorationOptions]);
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
        lineDecorationsRef.current = editor.deltaDecorations(lineDecorationsRef.current, []);
      }
    }
  }, [frames, activeLine, breakpoints, isMobile]);

  // Update breakpoint glyphs in floating read-only editor
  const updateBreakpointDecorations = useCallback(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    const model = editor.getModel();
    if (!model || model.isDisposed()) return;

    const totalLines = model.getLineCount();
    const validBreakpoints = breakpoints.filter((l) => l > 0 && l <= totalLines);

    const decorations = validBreakpoints.map((line) => ({
      range: new monaco.Range(line, 1, line, 1),
      options: {
        isWholeLine: false,
        glyphMarginClassName: 'algo-breakpoint-glyph',
        glyphMarginHoverMessage: { value: `Breakpoint (Line ${line})` },
        overviewRuler: {
          color: '#EF4444',
          position: monaco.editor.OverviewRulerLane.Left,
        },
      },
    }));

    if (typeof editor.createDecorationsCollection === 'function') {
      if (!breakpointCollectionRef.current) {
        breakpointCollectionRef.current = editor.createDecorationsCollection();
      }
      breakpointCollectionRef.current.set(decorations);
    } else {
      breakpointDecorationsRef.current = editor.deltaDecorations(
        breakpointDecorationsRef.current,
        decorations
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
      const timer = setTimeout(() => {
        updateLineHighlight();
        updateBreakpointDecorations();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isFloatingCodeOpen, updateLineHighlight, updateBreakpointDecorations]);

  const handleOnMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    if (typeof editor.createDecorationsCollection === 'function') {
      decorationsCollectionRef.current = editor.createDecorationsCollection();
      breakpointCollectionRef.current = editor.createDecorationsCollection();
    }

    // Allow toggling breakpoints directly from floating panel gutter
    editor.onMouseDown((e: monacoType.editor.IEditorMouseEvent) => {
      const targetType = e.target.type;
      const isGlyphGutter =
        targetType === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN ||
        targetType === monaco.editor.MouseTargetType.GUTTER_LINE_NUMBERS ||
        (targetType as any) === 2 ||
        (targetType as any) === 3;

      if (isGlyphGutter) {
        const line = e.target.position?.lineNumber;
        if (line) {
          toggleBreakpoint(line);
        }
      }
    });

    updateLineHighlight();
    updateBreakpointDecorations();
    setTimeout(() => {
      updateLineHighlight();
      updateBreakpointDecorations();
    }, 50);
  };

  const monacoLanguage =
    activeLanguage === 'cpp'
      ? 'cpp'
      : activeLanguage === 'javascript'
        ? 'javascript'
        : 'typescript';

  const defaultWidth = typeof window !== 'undefined' ? (isMobile ? window.innerWidth - 24 : 440) : 440;
  const defaultHeight = isMobile ? 260 : 380;
  const defaultX = typeof window !== 'undefined' ? (isMobile ? 12 : Math.max(16, window.innerWidth - 470)) : 600;
  const defaultY = isMobile ? 50 : 60;

  const {
    size,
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

  // Only render when Visualizer is in Fullscreen mode (on mobile) or when open on desktop
  if (isMobile && !isFullscreen) {
    return null;
  }

  if (!isMobile && !isFullscreen && !isFloatingCodeOpen) {
    return null;
  }

  // Derive function signature chip label (e.g. </> hasCycle())
  const fnMatch = problem.starterCode?.match(/function\s+([a-zA-Z0-9_$]+)/);
  const functionName = fnMatch ? fnMatch[1] : problem.id.replace(/-/g, '_');
  const functionSignature = `</> ${functionName}()`;

  // Recoverable & Minimizable Code Panel Chip
  if (!isFloatingCodeOpen) {
    if (isMobile) {
      return (
        <div className="absolute top-12 right-2.5 z-40 animate-in fade-in slide-in-from-top-1">
          <button
            type="button"
            onClick={() => setIsFloatingCodeOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-easy/50 bg-panel/95 hover:bg-panel text-easy shadow-xl backdrop-blur-md text-xs font-mono font-semibold tracking-wide transition-all active:scale-95 cursor-pointer"
            title="Restore Execution Code Panel (C)"
            aria-label="Restore Execution Code Panel"
          >
            <Code2 className="h-3.5 w-3.5 text-easy shrink-0" />
            <span>{functionSignature}</span>
            {activeLine && (
              <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.2 rounded-full bg-easy/20 text-easy font-mono">
                L{activeLine}
              </span>
            )}
          </button>
        </div>
      );
    }

    return (
      <motion.div
        drag
        dragControls={chipDragControls}
        dragListener={false}
        dragMomentum={false}
        className="nodrag absolute z-[45] pointer-events-auto"
        style={{
          top: 56,
          right: 20,
        }}
      >
        <div
          onPointerDown={(e) => chipDragControls.start(e)}
          style={{ touchAction: 'none' }}
          className="floating-code-chip-handle flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-easy/50 bg-panel/95 hover:bg-panel text-easy shadow-xl backdrop-blur-md text-xs font-mono font-semibold tracking-wide transition-all cursor-grab active:cursor-grabbing group select-none pointer-events-auto"
          title="Draggable function anchor"
          aria-label="Draggable function anchor"
        >
          <Code2 className="h-3.5 w-3.5 group-hover:scale-110 transition-transform text-easy shrink-0 pointer-events-none" />
          <span>{functionSignature}</span>
          {activeLine && (
            <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.2 rounded-full bg-easy/20 text-easy font-mono pointer-events-none">
              L{activeLine}
            </span>
          )}
        </div>
      </motion.div>
    );
  }

  const panelHeader = (
    <div
      onPointerDown={(e) => {
        const target = e.target as HTMLElement;
        if (target.closest('button, input, select, [role="button"]')) return;
        panelDragControls.start(e);
      }}
      style={{ touchAction: 'none' }}
      className="floating-code-panel-header flex items-center justify-between px-3 py-2 border-b border-border/80 bg-panel-hover/60 cursor-grab active:cursor-grabbing text-xs select-none gap-2 pointer-events-auto"
    >
      <div className="flex items-center gap-2 overflow-hidden min-w-0">
        {!isMobile && <GripHorizontal className="h-4 w-4 text-muted shrink-0 pointer-events-none" />}
        {isMobile ? (
          <div className="flex items-center gap-1 bg-black/20 dark:bg-black/40 p-0.5 rounded-lg border border-border/60 pointer-events-auto">
            <button
              type="button"
              onClick={() => setActiveTab('code')}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                activeTab === 'code'
                  ? 'bg-panel text-foreground shadow-sm font-semibold'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              <Code2 className="h-3 w-3 text-easy" />
              <span>Code</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('variables')}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                activeTab === 'variables'
                  ? 'bg-panel text-foreground shadow-sm font-semibold'
                  : 'text-muted hover:text-foreground'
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
    <div className="flex-1 w-full h-full overflow-hidden bg-background/50">
      <Editor
        height="100%"
        language={monacoLanguage}
        value={displayCode}
        theme={theme === 'dark' ? 'vs-dark' : 'light'}
        onMount={handleOnMount}
        options={{
          readOnly: true,
          domReadOnly: true,
          glyphMargin: true,
          lineNumbers: 'on',
          lineNumbersMinChars: 3,
          minimap: { enabled: false },
          fontSize: 13,
          lineHeight: 20,
          scrollBeyondLastLine: false,
          wordWrap: 'on',
          automaticLayout: true,
          folding: true,
          renderLineHighlight: 'none',
          fontFamily:
            'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
        }}
      />
    </div>
  );

  const panelContent =
    isMobile && activeTab === 'variables' ? (
      <div className="flex-1 w-full h-full overflow-y-auto bg-background/50">
        <LocalVariablesPanel />
      </div>
    ) : (
      editorCanvas
    );

  if (isMobile) {
    return (
      <div className="fixed inset-x-2 top-13 z-[45] flex flex-col h-60 max-h-[45vh] rounded-xl border border-border/80 bg-panel/95 backdrop-blur-md shadow-2xl overflow-hidden select-none animate-in fade-in slide-in-from-top-2 pointer-events-auto">
        {panelHeader}
        {panelContent}
      </div>
    );
  }

  return (
    <motion.div
      drag
      dragControls={panelDragControls}
      dragListener={false}
      dragMomentum={false}
      className="nodrag absolute z-[45] flex flex-col rounded-xl border border-border/80 bg-panel/95 backdrop-blur-md shadow-2xl overflow-hidden select-none pointer-events-auto"
      style={{
        top: defaultY,
        left: defaultX,
        width: size.width,
        height: size.height,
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
