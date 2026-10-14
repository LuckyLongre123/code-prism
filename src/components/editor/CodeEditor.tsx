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

  const theme = useThemeStore((state) => state.theme);
  const isFullscreen = useExecutionStore((state) => state.editorFullscreen);
  const toggleFullscreen = useExecutionStore((state) => state.toggleEditorFullscreen);
  const setRunMessage = useExecutionStore((state) => state.setRunMessage);
  const triggerRun = useExecutionStore((state) => state.triggerRun);
  const runTrigger = useExecutionStore((state) => state.runTrigger);

  const editorRef = useRef<monacoType.editor.IStandaloneCodeEditor | null>(null);

  const handleBeforeMount: BeforeMount = (monaco: Monaco) => {
    setupMonaco(monaco);
  };

  const handleRun = useCallback(() => {
    setRunMessage('⚡ Phase 2 preview: Code editor ready! Execution engine will run code in Phase 3.');
    const timer = setTimeout(() => setRunMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [setRunMessage]);

  // Listen to runTrigger changes from Navbar Run button
  const prevRunTrigger = useRef(runTrigger);
  useEffect(() => {
    if (runTrigger > prevRunTrigger.current) {
      handleRun();
    }
    prevRunTrigger.current = runTrigger;
  }, [runTrigger, handleRun]);

  const handleOnMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;

    // Register Ctrl+Enter / Cmd+Enter shortcut for Run Code
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      triggerRun();
    });
  };

  const getStarterForLang = (lang: EditorLanguage): string => {
    if (lang === 'javascript') {
      return problem.starterCodes?.javascript ?? problem.starterCode;
    }
    return problem.starterCodes?.typescript ?? problem.starterCode;
  };

  const handleLanguageChange = (newLang: EditorLanguage) => {
    setLanguage(newLang);
    const newCode = getStarterForLang(newLang);
    setCode(newCode);
    if (editorRef.current) {
      editorRef.current.setValue(newCode);
    }
  };

  const handleFormat = () => {
    if (editorRef.current) {
      editorRef.current.getAction('editor.action.formatDocument')?.run();
    }
  };

  const handleReset = () => {
    const resetCode = getStarterForLang(language);
    setCode(resetCode);
    if (editorRef.current) {
      editorRef.current.setValue(resetCode);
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
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
      />

      {/* Monaco Editor Buffer - Full Height */}
      <div className="relative flex-1 overflow-hidden bg-background">
        <Editor
          height="100%"
          language={language}
          value={code}
          theme={isDark ? 'leetcode-dark' : 'vs'}
          beforeMount={handleBeforeMount}
          onMount={handleOnMount}
          onChange={(newVal) => setCode(newVal ?? '')}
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
