import type { Monaco } from '@monaco-editor/react';
import { setupCppSupport } from './cpp-support';

/**
 * Custom LeetCode Dark Theme for Monaco Editor
 */
export const LEETCODE_DARK_THEME: Parameters<Monaco['editor']['defineTheme']>[1] = {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '8A8A8A', fontStyle: 'italic' },
    { token: 'keyword', foreground: 'FFA116' },
    { token: 'number', foreground: '00B8A3' },
    { token: 'string', foreground: '2CBB5D' },
    { token: 'identifier', foreground: 'EFF1F6' },
    { token: 'type', foreground: '0A84FF' },
  ],
  colors: {
    'editor.background': '#1A1A1A',
    'editor.foreground': '#EFF1F6',
    'editorGutter.background': '#1A1A1A',
    'editorLineNumber.foreground': '#595959',
    'editorLineNumber.activeForeground': '#EFF1F6',
    'editor.lineHighlightBackground': '#262626',
    'editorCursor.foreground': '#EFF1F6',
    'editorIndentGuide.background1': '#303030',
    'editorIndentGuide.activeBackground1': '#4A4A4A',
  },
};

const LIST_NODE_DECLARATION = `
declare class ListNode {
  val: number;
  next: ListNode | null;
  constructor(val?: number, next?: ListNode | null);
}
`;

let monacoInitialized = false;
let activeMonaco: Monaco | null = null;

export function setMonaco(monaco: Monaco): void {
  activeMonaco = monaco;
}

export function getMonaco(): Monaco | null {
  if (activeMonaco) return activeMonaco;
  if (typeof window !== 'undefined' && (window as any).monaco) {
    return (window as any).monaco;
  }
  return null;
}

/**
 * Configure Monaco editor themes and inject TypeScript extraLib definitions for ListNode.
 */
export function setupMonaco(monaco: Monaco): void {
  setMonaco(monaco);
  if (monacoInitialized) return;
  monacoInitialized = true;

  // 1. Register LeetCode dark theme
  monaco.editor.defineTheme('leetcode-dark', LEETCODE_DARK_THEME);

  // 2. Configure TypeScript & JavaScript compiler options
  const tsDefaults = monaco.languages.typescript.typescriptDefaults;
  const jsDefaults = monaco.languages.typescript.javascriptDefaults;

  tsDefaults.setCompilerOptions({
    target: monaco.languages.typescript.ScriptTarget.ES2020,
    allowNonTsExtensions: true,
    moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
    noEmit: true,
    esModuleInterop: true,
  });

  jsDefaults.setCompilerOptions({
    target: monaco.languages.typescript.ScriptTarget.ES2020,
    allowNonTsExtensions: true,
  });

  // 3. Inject ListNode class declaration into global scope
  tsDefaults.addExtraLib(LIST_NODE_DECLARATION, 'ts:filename/list-node.d.ts');
  jsDefaults.addExtraLib(LIST_NODE_DECLARATION, 'ts:filename/list-node.d.ts');

  // 4. Register C++ language configuration, IntelliSense completions, and hover documentation
  setupCppSupport(monaco);
}
