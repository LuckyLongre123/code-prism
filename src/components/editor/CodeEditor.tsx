'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import Editor, { Monaco, OnMount, BeforeMount } from '@monaco-editor/react';
import type * as monacoType from 'monaco-editor';
import { ProblemDef } from '@/types';
import { useThemeStore } from '@/lib/store/theme-store';
import { useExecutionStore } from '@/lib/store/execution-store';
import { setupMonaco } from '@/lib/monaco/setup';
import { EditorToolbar, EditorLanguage } from './EditorToolbar';

interface CodeEditorProps {
  problem: ProblemDef;
}

export function CodeEditor({ problem }: CodeEditorProps) {
  const [code, setCode] = useState<string>(problem.starterCode);
  const [language, setLanguage] = useState<EditorLanguage>('typescript');

  const getStarterForLang = useCallback(
    (lang: EditorLanguage): string => {
      if (lang === 'javascript') {
        return problem.starterCodes?.javascript ?? problem.starterCode;
      }
      return problem.starterCodes?.typescript ?? problem.starterCode;
    },
    [problem]
  );

  // Local cache to preserve user written code per language across switches
  const codeCacheRef = useRef<Record<EditorLanguage, string>>({
    typescript: problem.starterCodes?.typescript ?? problem.starterCode,
    javascript: problem.starterCodes?.javascript ?? problem.starterCode,
  });

  // Re-synchronize code cache when switching problems
  useEffect(() => {
    codeCacheRef.current = {
      typescript: problem.starterCodes?.typescript ?? problem.starterCode,
      javascript: problem.starterCodes?.javascript ?? problem.starterCode,
    };
  }, [problem.id]);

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
    runExecution(problem, codeRef.current);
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

    // Synchronize current model with latest code from ref if it mounted with initial buffer
    const currentModel = editor.getModel();
    const latestCode = codeRef.current;
    if (currentModel && !currentModel.isDisposed() && currentModel.getValue() !== latestCode) {
      currentModel.setValue(latestCode);
    }

    // Register Ctrl+Enter / Cmd+Enter shortcut for Run Code
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      if (!useExecutionStore.getState().isRunning) {
        runExecution(problem, codeRef.current);
      }
    });
  };

  const codeRef = useRef<string>(code);
  codeRef.current = code;

  const handleLanguageChange = (newLang: EditorLanguage) => {
    if (newLang === language) return;

    // 1. Save current editor value into cache for the outgoing language
    const currentVal = editorRef.current?.getValue() ?? codeRef.current;
    codeCacheRef.current[language] = currentVal;

    // 2. Load cached code for incoming language, or fall back to default starterCode
    const cachedCode = codeCacheRef.current[newLang];
    const newCode =
      cachedCode !== undefined && cachedCode.trim().length > 0
        ? cachedCode
        : getStarterForLang(newLang);

    codeCacheRef.current[newLang] = newCode;
    setLanguage(newLang);
    setCode(newCode);
    codeRef.current = newCode;

    if (editorRef.current) {
      const model = editorRef.current.getModel();
      if (model && !model.isDisposed()) {
        model.setValue(newCode);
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
    const resetCode = getStarterForLang(language);
    codeCacheRef.current[language] = resetCode;
    setCode(resetCode);
    codeRef.current = resetCode;
    const currentModel = editorRef.current?.getModel();
    if (currentModel && !currentModel.isDisposed() && currentModel.getValue() !== resetCode) {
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
            codeCacheRef.current[language] = nextVal;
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
