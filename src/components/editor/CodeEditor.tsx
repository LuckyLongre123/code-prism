'use client';

import React, { useState, useRef, useCallback } from 'react';
import Editor, { Monaco, OnMount, BeforeMount } from '@monaco-editor/react';
import type * as monacoType from 'monaco-editor';
import { ProblemDef } from '@/types';
import { useThemeStore } from '@/lib/store/theme-store';
import { setupMonaco } from '@/lib/monaco/setup';
import { EditorToolbar, EditorLanguage } from './EditorToolbar';
import { Play, Sparkles } from 'lucide-react';

interface CodeEditorProps {
  problem: ProblemDef;
}

export function CodeEditor({ problem }: CodeEditorProps) {
  const [code, setCode] = useState<string>(problem.starterCode);
  const [language, setLanguage] = useState<EditorLanguage>('typescript');
  const [runMessage, setRunMessage] = useState<string | null>(null);

  const theme = useThemeStore((state) => state.theme);
  const editorRef = useRef<monacoType.editor.IStandaloneCodeEditor | null>(null);


  const handleBeforeMount: BeforeMount = (monaco: Monaco) => {
    setupMonaco(monaco);
  };

  const handleRun = useCallback(() => {
    setRunMessage('⚡ Phase 2 preview: Code editor ready! Execution engine will run code in Phase 3.');
    const timer = setTimeout(() => setRunMessage(null), 3000);
    return () => clearTimeout(timer);
  }, []);

  const handleOnMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;

    // Register Ctrl+Enter / Cmd+Enter shortcut for Run Code
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      handleRun();
    });
  };

  const handleFormat = () => {
    if (editorRef.current) {
      editorRef.current.getAction('editor.action.formatDocument')?.run();
    }
  };

  const handleReset = () => {
    setCode(problem.starterCode);
    if (editorRef.current) {
      editorRef.current.setValue(problem.starterCode);
    }
  };

  const isDark = theme === 'dark';

  return (
    <div className="flex h-full flex-col bg-panel">
      {/* Top Toolbar */}
      <EditorToolbar
        language={language}
        onLanguageChange={setLanguage}
        onFormat={handleFormat}
        onReset={handleReset}
      />

      {/* Monaco Editor Buffer */}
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
            fontSize: 13,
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

      {/* Bottom Action Bar */}
      <div className="flex h-11 items-center justify-between border-t border-border bg-panel px-4">
        <div className="flex items-center gap-2">
          {runMessage ? (
            <span className="flex items-center gap-1.5 text-xs text-easy animate-in fade-in">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{runMessage}</span>
            </span>
          ) : (
            <span className="text-xs text-muted">
              Auto-saved locally
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleRun}
          title="Run Code (Ctrl+Enter / ⌘+Enter)"
          className="inline-flex items-center gap-2 rounded-md bg-easy px-3.5 py-1.5 text-xs font-semibold text-black transition-all hover:bg-easy-alt active:scale-95 shadow-sm"
        >
          <Play className="h-3.5 w-3.5 fill-black" />
          <span>Run Code</span>
          <kbd className="hidden sm:inline-block rounded bg-black/15 px-1.5 py-0.5 text-[10px] font-mono font-medium">
            Ctrl+↵
          </kbd>
        </button>
      </div>
    </div>
  );
}
