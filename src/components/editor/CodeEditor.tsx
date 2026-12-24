"use client";

import { Toast } from "@/components/ui/Toast";
import { getEditorFocusOptions } from "@/lib/monaco/focus-options";
import { setupMonaco } from "@/lib/monaco/setup";
import {
  loadProblemCode,
  resetProblemCode,
  saveProblemCode,
} from "@/lib/storage/safe-storage";
import { RateLimitError, useExecutionStore } from "@/lib/store/execution-store";
import { formatInlineEvaluationDisplay } from "@/lib/tracker/execution-tracker";
import { useSettingsStore } from "@/lib/store/settings-store";
import { useThemeStore } from "@/lib/store/theme-store";
import { ProblemDef } from "@/types";
import Editor, { BeforeMount, Monaco, OnMount } from "@monaco-editor/react";
import type * as monacoType from "monaco-editor";
import { useCallback, useEffect, useMemo, useRef, useState, memo } from "react";
import { EditorLanguage, EditorToolbar, SaveStatus } from "./EditorToolbar";
import { MobileNativeEditor } from "./MobileNativeEditor";

export interface CodeEditorProps {
  problem: ProblemDef;
  onReady?: () => void;
}

function CodeEditorComponent({ problem, onReady }: CodeEditorProps) {
  const getStarterForLang = useCallback(
    (lang: EditorLanguage): string => {
      if (lang === "javascript") {
        return problem.starterCodes?.javascript ?? problem.starterCode;
      }
      if (lang === "cpp") {
        return problem.starterCodes?.cpp ?? problem.starterCode;
      }
      return problem.starterCodes?.typescript ?? problem.starterCode;
    },
    [problem],
  );

  const getSavedOrStarterCode = useCallback(
    (lang: EditorLanguage): string => {
      const saved = loadProblemCode(problem.id);
      if (saved[lang] !== undefined && saved[lang] !== null) {
        return saved[lang]!;
      }
      return getStarterForLang(lang);
    },
    [problem.id, getStarterForLang],
  );

  const [language, setLanguage] = useState<EditorLanguage>("typescript");
  const [code, setCode] = useState<string>(() =>
    getSavedOrStarterCode("typescript"),
  );
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [toastVisible, setToastVisible] = useState<boolean>(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const editorBehavior = useSettingsStore((state) => state.editorBehavior);
  const appTheme = useThemeStore((state) => state.theme);
  const monacoTheme = appTheme === "light" ? "codeprism-light" : "tokyo-night";
  const monacoThemeRef = useRef(monacoTheme);
  monacoThemeRef.current = monacoTheme;
  const [isMobileScreen, setIsMobileScreen] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth < 768;
  });

  useEffect(() => {
    const handleResize = () => {
      setIsMobileScreen(window.innerWidth < 768);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isPhoneMode =
    editorBehavior === "phone" || (editorBehavior === "auto" && isMobileScreen);

  // Clear isHydratingRef and notify onReady when phone mode is active, since Monaco's handleOnMount does not run in that mode
  useEffect(() => {
    if (isPhoneMode) {
      isHydratingRef.current = false;
      onReady?.();
    }
  }, [isPhoneMode, onReady]);

  const languageRef = useRef<EditorLanguage>(language);
  languageRef.current = language;

  const codeRef = useRef<string>(code);
  codeRef.current = code;

  // Guard flags to prevent programmatic Monaco model updates from triggering debouncedSave to localStorage
  const isSwitchingRef = useRef<boolean>(false);
  const isHydratingRef = useRef<boolean>(true);
  const programmaticValueRef = useRef<string | null>(null);

  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerSaveToast = useCallback(() => {
    setToastVisible(true);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastVisible(false);
    }, 2000);
  }, []);

  const handleExplicitSave = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    setSaveStatus("saving");
    const currentVal = isPhoneMode
      ? codeRef.current
      : (editorRef.current?.getValue() ?? codeRef.current);
    codeRef.current = currentVal;
    setCode(currentVal);

    saveProblemCode(problem.id, languageRef.current, currentVal);
    setSaveStatus("saved");
    triggerSaveToast();
  }, [problem.id, isPhoneMode, triggerSaveToast]);

  const debouncedSave = useCallback(
    (lang: EditorLanguage, val: string) => {
      if (isSwitchingRef.current || isHydratingRef.current) {
        return;
      }
      setSaveStatus("saving");
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      saveTimeoutRef.current = setTimeout(() => {
        if (!isSwitchingRef.current && !isHydratingRef.current) {
          saveProblemCode(problem.id, lang, val);
          setSaveStatus("saved");
        }
      }, 500);
    },
    [problem.id],
  );

  // Clean up debounce and toast timers on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Intercept Ctrl+S / Cmd+S across the window when CodeEditor is active to prevent browser HTML save dialog
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) {
        e.preventDefault();
        handleExplicitSave();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleExplicitSave]);

  // Restore code whenever the active problem changes
  useEffect(() => {
    isSwitchingRef.current = true;
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    const restored = getSavedOrStarterCode(languageRef.current);
    programmaticValueRef.current = restored;
    setCode(restored);
    codeRef.current = restored;
    const model = editorRef.current?.getModel();
    if (model && !model.isDisposed()) {
      if (model.getValue() !== restored) {
        model.setValue(restored);
      }
      if (monacoRef.current) {
        monacoRef.current.editor.setModelLanguage(model, languageRef.current);
      }
    }
    const timer = setTimeout(() => {
      isSwitchingRef.current = false;
      programmaticValueRef.current = null;
    }, 150);
    return () => clearTimeout(timer);
  }, [problem.id, getSavedOrStarterCode]);

  const isFullscreen = useExecutionStore((state) => state.editorFullscreen);
  const toggleFullscreen = useExecutionStore(
    (state) => state.toggleEditorFullscreen,
  );
  const isFocusMode = useExecutionStore((state) => state.isFocusMode);
  const toggleFocusMode = useExecutionStore((state) => state.toggleFocusMode);
  const isExpanded = isFullscreen || isFocusMode;

  // Relayout editor and notify listeners when fullscreen or focus mode toggles
  useEffect(() => {
    const timer = setTimeout(() => {
      editorRef.current?.layout();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("resize"));
      }
    }, 50);
    return () => clearTimeout(timer);
  }, [isFullscreen, isFocusMode]);

  // Handle ESC key to exit desktop editor fullscreen / focus mode
  useEffect(() => {
    if (!isFullscreen && !isFocusMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        useExecutionStore.getState().setEditorFullscreen(false);
        useExecutionStore.getState().setIsFocusMode(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFullscreen, isFocusMode]);
  const runTrigger = useExecutionStore((state) => state.runTrigger);
  const isRunning = useExecutionStore((state) => state.isRunning);
  const executionResult = useExecutionStore((state) => state.executionResult);
  const runExecution = useExecutionStore((state) => state.runExecution);
  const setCurrentCode = useExecutionStore((state) => state.setCurrentCode);
  const setCurrentProblem = useExecutionStore(
    (state) => state.setCurrentProblem,
  );
  const setActiveEditor = useExecutionStore((state) => state.setActiveEditor);
  const setActiveLanguage = useExecutionStore(
    (state) => state.setActiveLanguage,
  );

  // Time-Travel Player Scrubber Sync & Interactive Breakpoints
  const isDebugMode = useExecutionStore((state) => state.isDebugMode);
  const frames = useExecutionStore((state) => state.frames);
  const currentStep = useExecutionStore((state) => state.currentStep);
  const breakpoints = useExecutionStore((state) => state.breakpoints);

  const currentFrame =
    frames && frames.length > 0 ? frames[currentStep] : undefined;
  const activeLine = currentFrame?.line;

  const isPhoneBehavior = editorBehavior === "phone";

  const monacoOptions: monacoType.editor.IStandaloneEditorConstructionOptions =
    useMemo(
      () => ({
        readOnly: isDebugMode,
        domReadOnly: isDebugMode,
        fontSize: 15,
        lineHeight: 22,
        glyphMargin: true,
        fontFamily: "'JetBrains Mono', monospace",
        tabSize: 2,
        minimap: { enabled: false },
        lineNumbers: "on",
        lineNumbersMinChars: 3,
        scrollBeyondLastLine: false,
        wordWrap: "on",
        automaticLayout: true,
        padding: { top: 12, bottom: 12 },
        scrollbar: {
          alwaysConsumeMouseWheel: false,
          vertical: "auto",
          horizontal: "auto",
          verticalScrollbarSize: 8,
          horizontalScrollbarSize: 8,
        },
        cursorBlinking: "smooth",
        cursorSmoothCaretAnimation: "on",
        "semanticHighlighting.enabled": false,
        // In desktop mode, remove artificial restrictions and ensure native mouse/selection behaviors
        contextmenu: !isPhoneBehavior,
        dragAndDrop: !isPhoneBehavior,
        selectionClipboard: !isPhoneBehavior,
        links: !isPhoneBehavior,
        selectOnLineNumbers: true,
        ...getEditorFocusOptions(isFocusMode, isPhoneBehavior),
        // Re-enable mouseWheelZoom in desktop mode for Ctrl + Mouse Wheel font zoom
        mouseWheelZoom: !isPhoneBehavior,
      }),
      [isDebugMode, isPhoneBehavior, isFocusMode],
    );

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.updateOptions(monacoOptions);
    }
  }, [monacoOptions]);

  // Explicitly sync Focus Mode options directly on the mounted Monaco editor instance
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.updateOptions(
        getEditorFocusOptions(isFocusMode, isPhoneBehavior),
      );
      if (isFocusMode) {
        editorRef.current.focus();
      }
    }
  }, [isFocusMode, isPhoneBehavior]);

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
  const errorDecorationsCollectionRef =
    useRef<monacoType.editor.IEditorDecorationsCollection | null>(null);
  const errorDecorationsRef = useRef<string[]>([]);
  const userHasEditedSinceErrorRef = useRef<boolean>(false);
  const inFlightRef = useRef<boolean>(false);

  // Dynamically toggle readOnly and clear active line deltaDecorations when exiting debug mode
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.updateOptions({
        readOnly: isDebugMode,
        domReadOnly: isDebugMode,
      });
    }
    if (!isDebugMode) {
      if (inlineEvalDebounceTimerRef.current) {
        clearTimeout(inlineEvalDebounceTimerRef.current);
        inlineEvalDebounceTimerRef.current = null;
      }
      if (decorationsCollectionRef.current) {
        decorationsCollectionRef.current.clear();
      }
      if (inlineEvalCollectionRef.current) {
        inlineEvalCollectionRef.current.clear();
      }
      if (editorRef.current && lineDecorationsRef.current.length > 0) {
        lineDecorationsRef.current = editorRef.current.deltaDecorations(
          lineDecorationsRef.current,
          [],
        );
      }
      if (editorRef.current && inlineEvalDecorationsRef.current.length > 0) {
        inlineEvalDecorationsRef.current = editorRef.current.deltaDecorations(
          inlineEvalDecorationsRef.current,
          [],
        );
      }
    }
  }, [isDebugMode]);

  // Clean up inline evaluation debounce timer on unmount
  useEffect(() => {
    return () => {
      if (inlineEvalDebounceTimerRef.current) {
        clearTimeout(inlineEvalDebounceTimerRef.current);
      }
    };
  }, []);

  // Monaco Line Highlighting: Dynamically highlight the currently executing line
  const updateLineHighlight = useCallback(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    const model = editor.getModel();
    if (!model || model.isDisposed()) return;

    if (!isDebugMode || !frames || frames.length === 0 || !activeLine) {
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

      editor.revealLineInCenterIfOutsideViewport(activeLine);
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
  }, [frames, activeLine, breakpoints, isDebugMode]);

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

  // Monaco Breakpoints: Render red circular glyph margin indicators for set breakpoints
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

  // Monaco Error Line Highlighting: Offending runtime error line highlight with red tint & gutter icon (ERR-02, D-07)
  const updateErrorHighlight = useCallback(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    const model = editor.getModel();
    if (!model || model.isDisposed()) return;

    // If user has edited/typed since the last error, suppress red line decoration completely
    if (userHasEditedSinceErrorRef.current) {
      if (errorDecorationsCollectionRef.current) {
        errorDecorationsCollectionRef.current.clear();
      }
      if (errorDecorationsRef.current.length > 0) {
        errorDecorationsRef.current = editor.deltaDecorations(
          errorDecorationsRef.current,
          [],
        );
      }
      return;
    }

    const errLine =
      executionResult?.error?.line ??
      (currentFrame?.error || currentFrame?.event === "error"
        ? currentFrame?.line
        : undefined);

    if (
      errLine &&
      errLine > 0 &&
      errLine <= model.getLineCount() &&
      !isRunning
    ) {
      const maxCol = model.getLineMaxColumn(errLine);
      const decorationOptions = {
        range: new monaco.Range(errLine, 1, errLine, maxCol),
        options: {
          isWholeLine: true,
          className: "leetcode-error-line-bg",
          inlineClassName: "algo-error-text",
          glyphMarginClassName: "algo-error-glyph",
          overviewRuler: {
            color: "#EF4444",
            position: monaco.editor.OverviewRulerLane.Right,
          },
        },
      };

      if (typeof editor.createDecorationsCollection === "function") {
        if (!errorDecorationsCollectionRef.current) {
          errorDecorationsCollectionRef.current =
            editor.createDecorationsCollection();
        }
        errorDecorationsCollectionRef.current.set([decorationOptions]);
      } else {
        errorDecorationsRef.current = editor.deltaDecorations(
          errorDecorationsRef.current,
          [decorationOptions],
        );
      }

      editor.revealLineInCenter(errLine);
    } else {
      if (errorDecorationsCollectionRef.current) {
        errorDecorationsCollectionRef.current.clear();
      }
      if (errorDecorationsRef.current.length > 0) {
        errorDecorationsRef.current = editor.deltaDecorations(
          errorDecorationsRef.current,
          [],
        );
      }
    }
  }, [
    executionResult?.error?.line,
    currentFrame?.error,
    currentFrame?.event,
    currentFrame?.line,
    isRunning,
  ]);

  useEffect(() => {
    updateErrorHighlight();
  }, [updateErrorHighlight]);

  // Suppress unhandled Monaco background cancellation / InstantiationService promises
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event?.reason;
      const msg =
        typeof reason === "string"
          ? reason
          : reason?.message || String(reason || "");
      const name = reason?.name || "";
      if (
        name === "Canceled" ||
        msg.includes("InstantiationService") ||
        msg.includes("Canceled") ||
        msg.includes("canceled") ||
        msg.includes("ERR Canceled") ||
        msg.includes("domNode")
      ) {
        event.preventDefault();
      }
    };

    const handleGlobalError = (event: ErrorEvent) => {
      const msg = event?.message || "";
      if (
        msg.includes("InstantiationService") ||
        msg.includes("Canceled") ||
        msg.includes("canceled") ||
        msg.includes("ERR Canceled")
      ) {
        event.preventDefault();
      }
    };

    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    window.addEventListener("error", handleGlobalError);
    return () => {
      window.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection,
      );
      window.removeEventListener("error", handleGlobalError);
    };
  }, []);

  const handleBeforeMount: BeforeMount = useCallback((monaco: Monaco) => {
    monacoRef.current = monaco;
    setupMonaco(monaco);

    const compilerOptions =
      monaco.languages.typescript.typescriptDefaults.getCompilerOptions();

    monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
      ...compilerOptions,
      noUnusedLocals: false,
      noUnusedParameters: false,
    });

    // THE BULLETPROOF FIX: Explicitly ignore warning codes 6133 and 6138
    monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
      diagnosticCodesToIgnore: [6133, 6138],
    });

    // JavaScript ke liye bhi apply kar do, in case user TS se JS switch kare
    monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
      diagnosticCodesToIgnore: [6133, 6138],
    });
  }, []);

  // Synchronize active problem, current code, and active language into execution store
  useEffect(() => {
    setCurrentProblem(problem);
    setCurrentCode(code);
    setActiveLanguage(language);
  }, [
    problem,
    code,
    language,
    setCurrentProblem,
    setCurrentCode,
    setActiveLanguage,
  ]);

  const handleRun = useCallback(() => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    userHasEditedSinceErrorRef.current = false;
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    const currentVal = editorRef.current?.getValue() ?? codeRef.current;
    useExecutionStore.getState().setCurrentCode(currentVal);
    saveProblemCode(problem.id, languageRef.current, currentVal);
    useExecutionStore.getState().setEditorFullscreen(false);
    useExecutionStore.getState().setIsFocusMode(false);
    useExecutionStore.getState().setVisualizerFullscreen(false);
    runExecution(problem, currentVal, undefined, undefined, "run")
      .catch((err: any) => {
        if (err instanceof RateLimitError || err?.name === "RateLimitError") {
          const remaining = err.secondsRemaining ?? 3;
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("codeprism:rate-limit", {
                detail: { secondsRemaining: remaining },
              }),
            );
          }
        }
      })
      .finally(() => {
        inFlightRef.current = false;
      });

    // Auto-scroll on small screens (<1024px) to the Test Results bottom panel
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.dispatchEvent(new CustomEvent("codeprism:run-mobile"));
      setTimeout(() => {
        const bottomPanel = document.getElementById("mobile-bottom-panel");
        if (bottomPanel) {
          bottomPanel.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 50);
    }
  }, [problem, runExecution]);

  // Listen to runTrigger changes from Navbar Run button
  const prevRunTrigger = useRef(runTrigger);
  useEffect(() => {
    if (runTrigger > prevRunTrigger.current) {
      handleRun();
    }
    prevRunTrigger.current = runTrigger;
  }, [runTrigger, handleRun]);

  // Strict Monaco Teardown: explicitly dispose active model before disposing editor instance
  useEffect(() => {
    return () => {
      setActiveEditor(null);
      if (decorationsCollectionRef.current) {
        try {
          decorationsCollectionRef.current.clear();
        } catch {
          // Safe no-op
        }
        decorationsCollectionRef.current = null;
      }
      if (breakpointCollectionRef.current) {
        try {
          breakpointCollectionRef.current.clear();
        } catch {
          // Safe no-op
        }
        breakpointCollectionRef.current = null;
      }
      if (errorDecorationsCollectionRef.current) {
        try {
          errorDecorationsCollectionRef.current.clear();
        } catch {
          // Safe no-op
        }
        errorDecorationsCollectionRef.current = null;
      }
      const editor = editorRef.current;
      if (editor) {
        try {
          const model = editor.getModel();
          if (model && !model.isDisposed()) {
            model.dispose();
          }
          editor.dispose();
        } catch {
          // Safe no-op
        } finally {
          lineDecorationsRef.current = [];
          breakpointDecorationsRef.current = [];
          errorDecorationsRef.current = [];
          editorRef.current = null;
          monacoRef.current = null;
        }
      }
    };
  }, [problem.id, setActiveEditor]);

  const handleZoomIn = useCallback(() => {
    editorRef.current?.getAction("editor.action.fontZoomIn")?.run();
  }, []);

  const handleZoomOut = useCallback(() => {
    editorRef.current?.getAction("editor.action.fontZoomOut")?.run();
  }, []);

  // Dynamically sync Monaco theme when the global app theme switches
  useEffect(() => {
    if (monacoRef.current) {
      monacoRef.current.editor.setTheme(monacoTheme);
    }
  }, [monacoTheme]);

  const handleOnMount: OnMount = useCallback(
    (editor, monaco) => {
      isHydratingRef.current = true;
      editorRef.current = editor;
      monacoRef.current = monaco;
      monaco.editor.setTheme(monacoThemeRef.current);
      setActiveEditor(editor);

      // Helper to universally clear error decoration when user interacts to edit (when not in debug mode)
      const unlockEditor = () => {
        // In active debug session, editor MUST remain strictly locked/readOnly and MUST NOT exit debug mode or alter execution status
        if (useExecutionStore.getState().isDebugMode) {
          return;
        }
        userHasEditedSinceErrorRef.current = true;
        editor.updateOptions({ readOnly: false, domReadOnly: false });
        useExecutionStore.getState().clearError();
        if (errorDecorationsCollectionRef.current) {
          errorDecorationsCollectionRef.current.clear();
        }
        if (editorRef.current && errorDecorationsRef.current.length > 0) {
          errorDecorationsRef.current = editorRef.current.deltaDecorations(
            errorDecorationsRef.current,
            [],
          );
        }
      };

      // Interactive Breakpoints: Listen to clicks in the glyph margin and line numbers gutter
      editor.onMouseDown((e: monacoType.editor.IEditorMouseEvent) => {
        const targetType = e.target.type;
        const isGlyphGutter =
          targetType === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN ||
          targetType === monaco.editor.MouseTargetType.GUTTER_LINE_NUMBERS ||
          targetType ===
            monaco.editor.MouseTargetType.GUTTER_LINE_DECORATIONS ||
          (targetType as any) === 2 ||
          (targetType as any) === 3 ||
          (targetType as any) === 4;

        if (isGlyphGutter) {
          // Strictly lock breakpoints during debug mode
          if (useExecutionStore.getState().isDebugMode) {
            return;
          }
          const line =
            e.target.position?.lineNumber ?? e.target.range?.startLineNumber;
          if (line) {
            useExecutionStore.getState().toggleBreakpoint(line);
          }
        } else {
          // Universal unlock: clicking anywhere in editor content/margin clears error decorations when NOT in debug mode
          if (!useExecutionStore.getState().isDebugMode) {
            unlockEditor();
          }
        }
      });

      // Mobile touch support for Monaco glyph margin breakpoint toggling
      const domNode = editor.getDomNode();
      const marginNode = domNode?.querySelector(
        ".margin",
      ) as HTMLElement | null;
      if (marginNode) {
        let touchStartPos: { x: number; y: number } | null = null;
        const handleTouchStart = (e: TouchEvent) => {
          if (e.touches.length === 1) {
            touchStartPos = {
              x: e.touches[0].clientX,
              y: e.touches[0].clientY,
            };
          }
        };
        const handleTouchEnd = (e: TouchEvent) => {
          if (!touchStartPos) return;
          const touch = e.changedTouches[0];
          if (!touch) return;
          const dx = Math.abs(touch.clientX - touchStartPos.x);
          const dy = Math.abs(touch.clientY - touchStartPos.y);
          touchStartPos = null;
          // Tap threshold: less than 14px movement
          if (dx < 14 && dy < 14) {
            if (useExecutionStore.getState().isDebugMode) return;
            const target = editor.getTargetAtClientPoint(
              touch.clientX,
              touch.clientY,
            );
            const line =
              target?.position?.lineNumber ?? target?.range?.startLineNumber;
            if (line) {
              useExecutionStore.getState().toggleBreakpoint(line);
            }
          }
        };
        marginNode.addEventListener("touchstart", handleTouchStart, {
          passive: true,
        });
        marginNode.addEventListener("touchend", handleTouchEnd, {
          passive: true,
        });
      }

      // Apply active execution line highlight and breakpoints immediately on mount
      if (typeof editor.createDecorationsCollection === "function") {
        decorationsCollectionRef.current = editor.createDecorationsCollection(
          [],
        );
        breakpointCollectionRef.current = editor.createDecorationsCollection(
          [],
        );
        inlineEvalCollectionRef.current = editor.createDecorationsCollection(
          [],
        );
      }
      updateLineHighlight();
      updateBreakpointDecorations();
      updateInlineEvaluationDecorations();
      setTimeout(() => {
        updateLineHighlight();
        updateBreakpointDecorations();
        updateInlineEvaluationDecorations();
      }, 50);

      // Restore saved code from localStorage for active problem + language
      const restored = getSavedOrStarterCode(languageRef.current);
      programmaticValueRef.current = restored;
      const currentModel = editor.getModel();
      if (currentModel && !currentModel.isDisposed()) {
        if (currentModel.getValue() !== restored) {
          currentModel.setValue(restored);
        }
        monaco.editor.setModelLanguage(currentModel, languageRef.current);
      }
      setCode(restored);
      codeRef.current = restored;

      // Register Ctrl+Enter / Cmd+Enter shortcut for Run Code
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
        const store = useExecutionStore.getState();
        if (!store.isRunning && !store.isExecuting) {
          try {
            const currentVal = editor.getValue();
            store.setCurrentCode(currentVal);
            saveProblemCode(problem.id, languageRef.current, currentVal);
            store.requestRun();
          } catch (err: any) {
            if (
              err instanceof RateLimitError ||
              err?.name === "RateLimitError"
            ) {
              // requestRun() already dispatches codeprism:rate-limit
            }
          }
        }
      });

      // Register Ctrl+Shift+Enter / Cmd+Shift+Enter shortcut for Debug Code (EDIT-03)
      editor.addCommand(
        monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter,
        () => {
          try {
            const store = useExecutionStore.getState();
            const currentVal = editor.getValue();
            store.setCurrentCode(currentVal);
            saveProblemCode(problem.id, languageRef.current, currentVal);
            store.triggerDebug();
          } catch (err: any) {
            if (
              err instanceof RateLimitError ||
              err?.name === "RateLimitError"
            ) {
              const remaining = err.secondsRemaining ?? 3;
              if (typeof window !== "undefined") {
                window.dispatchEvent(
                  new CustomEvent("codeprism:rate-limit", {
                    detail: { secondsRemaining: remaining },
                  }),
                );
              }
            }
          }
        },
      );

      // Register Ctrl+S / Cmd+S shortcut for Save Code
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
        handleExplicitSave();
      });

      // Auto-unlock read-only mode immediately when user attempts to edit or type to fix code (when not in debug mode)
      editor.onDidAttemptReadOnlyEdit(() => {
        if (!useExecutionStore.getState().isDebugMode) {
          unlockEditor();
        }
      });

      editor.onKeyDown((e) => {
        // Clear error on keydown only if NOT in debug mode and error is present
        if (
          !useExecutionStore.getState().isDebugMode &&
          Boolean(useExecutionStore.getState().executionResult?.error)
        ) {
          unlockEditor();
        }
        // Never allow Space or typing keystrokes inside Monaco to be intercepted by window shortcuts
        if (e.keyCode === monaco.KeyCode.Space || e.code === "Space") {
          e.stopPropagation();
        }
      });

      // Notify parent workspace that Monaco is mounted and ready
      onReady?.();

      // Unblock saving once initial mount & restoration are fully settled
      setTimeout(() => {
        isHydratingRef.current = false;
        programmaticValueRef.current = null;
      }, 150);
    },
    [
      onReady,
      setActiveEditor,
      updateLineHighlight,
      updateBreakpointDecorations,
      updateInlineEvaluationDecorations,
      getSavedOrStarterCode,
      handleExplicitSave,
      problem.id,
    ],
  );

  const handleLanguageChange = (newLang: EditorLanguage) => {
    if (newLang === languageRef.current) return;

    // 1. Immediately flag language switching to ignore all programmatic onChange events
    isSwitchingRef.current = true;

    // 2. Clear any pending debounced save
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }

    // 3. Immediately persist the outgoing language code
    const outgoingLang = languageRef.current;
    const currentVal = isPhoneMode
      ? codeRef.current
      : (editorRef.current?.getValue() ?? codeRef.current);
    saveProblemCode(problem.id, outgoingLang, currentVal);

    // 4. Load the target code for incoming language (either cached or default starter)
    const targetCode = getSavedOrStarterCode(newLang);
    programmaticValueRef.current = targetCode;

    // 5. Update state and refs
    languageRef.current = newLang;
    codeRef.current = targetCode;
    setLanguage(newLang);
    setActiveLanguage(newLang);
    setCode(targetCode);
    setSaveStatus("saved");

    // 6. Explicitly update Monaco model and language
    if (editorRef.current) {
      const model = editorRef.current.getModel();
      if (model && !model.isDisposed()) {
        model.setValue(targetCode);
        if (monacoRef.current) {
          monacoRef.current.editor.setModelLanguage(model, newLang);
        }
      }
    }

    // 7. Unblock saving after Monaco has settled the model value and language
    setTimeout(() => {
      isSwitchingRef.current = false;
      programmaticValueRef.current = null;
    }, 150);
  };

  const handleFormat = useCallback(async (): Promise<boolean> => {
    const action = editorRef.current?.getAction("editor.action.formatDocument");
    if (!action || !action.isSupported()) {
      return false;
    }
    try {
      await action.run();
      return true;
    } catch {
      return false;
    }
  }, []);

  const handleReset = () => {
    isSwitchingRef.current = true;
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    const activeLang = languageRef.current;
    // Clear the cached code from localStorage for the active language
    resetProblemCode(problem.id, activeLang);

    // Immediately restore the default starterCode in the editor
    const resetCode = getStarterForLang(activeLang);
    programmaticValueRef.current = resetCode;
    setCode(resetCode);
    codeRef.current = resetCode;
    setSaveStatus("saved");

    const currentModel = editorRef.current?.getModel();
    if (currentModel && !currentModel.isDisposed()) {
      currentModel.setValue(resetCode);
    }

    setTimeout(() => {
      isSwitchingRef.current = false;
      programmaticValueRef.current = null;
    }, 150);
  };

  const handleEditorChange = useCallback(
    (newVal: string | undefined) => {
      if (isSwitchingRef.current || isHydratingRef.current) {
        return;
      }
      // If in debug mode, strictly prevent edits or state overrides
      if (useExecutionStore.getState().isDebugMode) {
        return;
      }
      const nextVal = newVal ?? "";
      if (
        programmaticValueRef.current !== null &&
        nextVal === programmaticValueRef.current
      ) {
        programmaticValueRef.current = null;
        return;
      }

      userHasEditedSinceErrorRef.current = true;
      if (errorDecorationsCollectionRef.current) {
        errorDecorationsCollectionRef.current.clear();
      }
      if (editorRef.current && errorDecorationsRef.current.length > 0) {
        errorDecorationsRef.current = editorRef.current.deltaDecorations(
          errorDecorationsRef.current,
          [],
        );
      }
      useExecutionStore.getState().clearError();

      setSaveStatus("saving");
      setCode(nextVal);
      codeRef.current = nextVal;
      useExecutionStore.getState().setCurrentCode(nextVal);
      debouncedSave(languageRef.current, nextVal);
    },
    [debouncedSave],
  );

  return (
    <div
      className={`flex h-full flex-col transition-all ${
        isExpanded
          ? "fixed top-12 inset-x-0 bottom-0 z-[55] h-[calc(100dvh-3rem)] w-full bg-background shadow-2xl overflow-hidden flex flex-col"
          : "bg-panel"
      }`}
    >
      {/* Top Toolbar */}
      <EditorToolbar
        language={language}
        onLanguageChange={handleLanguageChange}
        onFormat={handleFormat}
        onReset={handleReset}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        isFocusMode={isFocusMode}
        onToggleFocusMode={toggleFocusMode}
        saveStatus={saveStatus}
      />

      {/* Editor Buffer: Native Mobile Editor on phone / Monaco on desktop */}
      <div
        key={`editor-container-${problem.id}`}
        className="relative flex-1 overflow-hidden bg-background"
      >
        <Toast message="Code saved locally" isVisible={toastVisible} />
        {isPhoneMode ? (
          <MobileNativeEditor
            value={code}
            language={language}
            readOnly={isDebugMode}
            activeLine={isDebugMode ? activeLine : undefined}
            errorLine={executionResult?.error?.line}
            onChange={handleEditorChange}
            breakpoints={breakpoints}
            onToggleBreakpoint={(line) =>
              useExecutionStore.getState().toggleBreakpoint(line)
            }
          />
        ) : (
          <Editor
            key={`editor-${problem.id}`}
            height="100%"
            path={`file:///workspace-editor-${problem.id}-${language}.${language === "cpp" ? "cpp" : language === "javascript" ? "js" : "ts"}`}
            language={language}
            value={code}
            theme={monacoTheme}
            beforeMount={handleBeforeMount}
            onMount={handleOnMount}
            onChange={handleEditorChange}
            keepCurrentModel={true}
            saveViewState={true}
            options={monacoOptions}
            loading={<EditorCodeFallback code={code} />}
          />
        )}
      </div>
    </div>
  );
}

/**
 * Seamless Editor Mount Fallback:
 * Immediately renders the problem's code text with clean line numbers matching Monaco's styling.
 * Eliminates all intermediate skeleton bars, flashing, and layout jitter while Monaco initializes.
 */
function EditorCodeFallback({ code }: { code: string }) {
  const lines = useMemo(() => code.split("\n").slice(0, 50), [code]);
  return (
    <div className="h-full w-full bg-background font-mono text-[13px] leading-relaxed p-3 overflow-hidden select-none pointer-events-none text-foreground/80">
      {lines.map((line, idx) => (
        <div key={idx} className="flex items-start">
          <span className="w-8 shrink-0 text-right pr-4 text-muted/30 select-none font-mono text-xs">
            {idx + 1}
          </span>
          <span className="whitespace-pre font-mono text-foreground/75 truncate">
            {line}
          </span>
        </div>
      ))}
    </div>
  );
}

export const CodeEditor = memo(CodeEditorComponent, (prevProps, nextProps) => {
  return prevProps.problem.id === nextProps.problem.id;
});

export default CodeEditor;
