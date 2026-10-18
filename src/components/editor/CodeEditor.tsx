'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import Editor, { Monaco, OnMount, BeforeMount } from '@monaco-editor/react';
import type * as monacoType from 'monaco-editor';
import { ProblemDef } from '@/types';
import { useThemeStore } from '@/lib/store/theme-store';
import { useExecutionStore } from '@/lib/store/execution-store';
import { setupMonaco } from '@/lib/monaco/setup';
import { EditorToolbar, EditorLanguage } from './EditorToolbar';
import {
  loadProblemCode,
  saveProblemCode,
  resetProblemCode,
} from '@/lib/storage/safe-storage';

interface CodeEditorProps {
  problem: ProblemDef;
}

export function CodeEditor({ problem }: CodeEditorProps) {
  const getStarterForLang = useCallback(
    (lang: EditorLanguage): string => {
      if (lang === 'javascript') {
        return problem.starterCodes?.javascript ?? problem.starterCode;
      }
      return problem.starterCodes?.typescript ?? problem.starterCode;
    },
    [problem]
  );

  const getSavedOrStarterCode = useCallback(
    (lang: EditorLanguage): string => {
      const saved = loadProblemCode(problem.id);
      if (saved[lang] !== undefined && saved[lang] !== null) {
        return saved[lang]!;
      }
      return getStarterForLang(lang);
    },
    [problem.id, getStarterForLang]
  );

  const [language, setLanguage] = useState<EditorLanguage>('typescript');
  const [code, setCode] = useState<string>(() => getSavedOrStarterCode('typescript'));

  const languageRef = useRef<EditorLanguage>(language);
  languageRef.current = language;

  const codeRef = useRef<string>(code);
  codeRef.current = code;

  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const debouncedSave = useCallback(
    (lang: EditorLanguage, val: string) => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      saveTimeoutRef.current = setTimeout(() => {
        saveProblemCode(problem.id, lang, val);
      }, 500);
    },
    [problem.id]
  );

  // Clean up debounce timer on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Restore code whenever the active problem changes
  useEffect(() => {
    const restored = getSavedOrStarterCode(languageRef.current);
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
  }, [problem.id, getSavedOrStarterCode]);

  const theme = useThemeStore((state) => state.theme);
  const isFullscreen = useExecutionStore((state) => state.editorFullscreen);
  const toggleFullscreen = useExecutionStore((state) => state.toggleEditorFullscreen);
  const triggerRun = useExecutionStore((state) => state.triggerRun);
  const runTrigger = useExecutionStore((state) => state.runTrigger);
  const isRunning = useExecutionStore((state) => state.isRunning);
  const runExecution = useExecutionStore((state) => state.runExecution);
  const setCurrentCode = useExecutionStore((state) => state.setCurrentCode);
  const setCurrentProblem = useExecutionStore((state) => state.setCurrentProblem);
  const setActiveEditor = useExecutionStore((state) => state.setActiveEditor);

  const editorRef = useRef<monacoType.editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);

  // Suppress unhandled Monaco background cancellation / InstantiationService promises
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event?.reason;
      const msg = typeof reason === 'string' ? reason : reason?.message || String(reason || '');
      const name = reason?.name || '';
      if (
        name === 'Canceled' ||
        msg.includes('InstantiationService') ||
        msg.includes('Canceled') ||
        msg.includes('canceled') ||
        msg.includes('ERR Canceled') ||
        msg.includes('domNode')
      ) {
        event.preventDefault();
      }
    };

    const handleGlobalError = (event: ErrorEvent) => {
      const msg = event?.message || '';
      if (
        msg.includes('InstantiationService') ||
        msg.includes('Canceled') ||
        msg.includes('canceled') ||
        msg.includes('ERR Canceled')
      ) {
        event.preventDefault();
      }
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleGlobalError);
    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleGlobalError);
    };
  }, []);

  const handleBeforeMount: BeforeMount = (monaco: Monaco) => {
    monacoRef.current = monaco;
    setupMonaco(monaco);
  };

  // Synchronize active problem and current code into execution store
  useEffect(() => {
    setCurrentProblem(problem);
    setCurrentCode(code);
  }, [problem, code, setCurrentProblem, setCurrentCode]);

  const handleRun = useCallback(() => {
    if (isRunning) return;
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    saveProblemCode(problem.id, languageRef.current, codeRef.current);
    runExecution(problem, codeRef.current);

    // Auto-scroll on small screens (<1024px) to the Test Results bottom panel
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      window.dispatchEvent(new CustomEvent('algotrace:run-mobile'));
      setTimeout(() => {
        const bottomPanel = document.getElementById('mobile-bottom-panel');
        if (bottomPanel) {
          bottomPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 50);
    }
  }, [problem, isRunning, runExecution]);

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
          editorRef.current = null;
          monacoRef.current = null;
        }
      }
    };
  }, [problem.id, setActiveEditor]);

  const handleZoomIn = useCallback(() => {
    editorRef.current?.getAction('editor.action.fontZoomIn')?.run();
  }, []);

  const handleZoomOut = useCallback(() => {
    editorRef.current?.getAction('editor.action.fontZoomOut')?.run();
  }, []);

  const handleOnMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    setActiveEditor(editor);

    // Restore saved code from localStorage for active problem + language
    const restored = getSavedOrStarterCode(languageRef.current);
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
      if (!useExecutionStore.getState().isRunning) {
        if (saveTimeoutRef.current) {
          clearTimeout(saveTimeoutRef.current);
          saveTimeoutRef.current = null;
        }
        saveProblemCode(problem.id, languageRef.current, codeRef.current);
        runExecution(problem, codeRef.current);
      }
    });
  };

  const handleLanguageChange = (newLang: EditorLanguage) => {
    if (newLang === language) return;

    // 1. Flush any pending save and immediately save the outgoing language code
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    const currentVal = editorRef.current?.getValue() ?? codeRef.current;
    saveProblemCode(problem.id, language, currentVal);

    // 2. Load cached code for incoming language from localStorage or fall back to default starterCode
    const targetCode = getSavedOrStarterCode(newLang);

    setLanguage(newLang);
    languageRef.current = newLang;
    setCode(targetCode);
    codeRef.current = targetCode;

    if (editorRef.current) {
      const model = editorRef.current.getModel();
      if (model && !model.isDisposed()) {
        model.setValue(targetCode);
        if (monacoRef.current) {
          monacoRef.current.editor.setModelLanguage(model, newLang);
        }
      }
    }
  };

  const handleFormat = () => {
    if (editorRef.current) {
      editorRef.current.getAction('editor.action.formatDocument')?.run();
    }
  };

  const handleReset = () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    // Clear the cached code from localStorage for the active language
    resetProblemCode(problem.id, language);

    // Immediately restore the default starterCode in the editor
    const resetCode = getStarterForLang(language);
    setCode(resetCode);
    codeRef.current = resetCode;

    const currentModel = editorRef.current?.getModel();
    if (currentModel && !currentModel.isDisposed()) {
      currentModel.setValue(resetCode);
    }
  };

  const isDark = theme === 'dark';

  return (
    <div
      className={`flex h-full flex-col bg-panel transition-all ${
        isFullscreen ? 'fixed inset-0 z-50 p-2 shadow-2xl' : ''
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
      />

      {/* Monaco Editor Buffer with unique key */}
      <div key={`editor-container-${problem.id}`} className="relative flex-1 overflow-hidden bg-background">
        <Editor
          key={problem.id}
          height="100%"
          language={language}
          value={code}
          theme={isDark ? 'leetcode-dark' : 'vs'}
          beforeMount={handleBeforeMount}
          onMount={handleOnMount}
          onChange={(newVal) => {
            const nextVal = newVal ?? '';
            setCode(nextVal);
            codeRef.current = nextVal;
            debouncedSave(language, nextVal);
          }}
          keepCurrentModel={false}
          saveViewState={false}
          options={{
            fontSize: 15,
            lineHeight: 22,
            fontFamily:
              'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
            tabSize: 2,
            minimap: { enabled: false },
            lineNumbers: 'on',
            lineNumbersMinChars: 3,
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            automaticLayout: true,
            padding: { top: 12, bottom: 12 },
            cursorBlinking: 'smooth',
            cursorSmoothCaretAnimation: 'on',
            suggestOnTriggerCharacters: true,
            quickSuggestions: true,
            mouseWheelZoom: true,
          }}
          loading={
            <div className="flex h-full items-center justify-center bg-background text-xs text-muted">
              <span>Loading Monaco Editor...</span>
            </div>
          }
        />
      </div>
    </div>
  );
}
