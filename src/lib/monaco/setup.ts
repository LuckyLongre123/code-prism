import type { Monaco } from '@monaco-editor/react';
import { loader } from '@monaco-editor/react';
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
    { token: 'delimiter', foreground: 'B0B0B0' },
    { token: 'operator', foreground: 'FFA116' },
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

  // 1. Always ensure LeetCode dark theme is registered on the active Monaco instance
  try {
    monaco.editor.defineTheme('leetcode-dark', LEETCODE_DARK_THEME);
  } catch {
    // Ignore duplicate or disposed theme definition errors
  }

  if (monacoInitialized) return;
  monacoInitialized = true;

  // 2. Configure TypeScript & JavaScript compiler options
  const tsDefaults = monaco.languages?.typescript?.typescriptDefaults;
  const jsDefaults = monaco.languages?.typescript?.javascriptDefaults;

  const target = monaco.languages?.typescript?.ScriptTarget?.ES2020 ?? 7;
  const moduleResolution = monaco.languages?.typescript?.ModuleResolutionKind?.NodeJs ?? 2;

  tsDefaults?.setCompilerOptions?.({
    target,
    allowNonTsExtensions: true,
    moduleResolution,
    noEmit: true,
    esModuleInterop: true,
    isolatedModules: true,
    moduleDetection: 3,
  });

  jsDefaults?.setCompilerOptions?.({
    target,
    allowNonTsExtensions: true,
    isolatedModules: true,
    moduleDetection: 3,
  });

  // 3. Inject ListNode class declaration into global scope
  tsDefaults?.addExtraLib?.(LIST_NODE_DECLARATION, 'ts:filename/list-node.d.ts');
  jsDefaults?.addExtraLib?.(LIST_NODE_DECLARATION, 'ts:filename/list-node.d.ts');

  // 4. Register C++ language configuration, IntelliSense completions, and hover documentation
  setupCppSupport(monaco);

  // 5. Ensure Monaco cancellation and internal errors are suppressed
  installMonacoErrorSuppression();
}

/**
 * Suppress harmless Monaco internal cancellation errors (e.g. ERR Canceled: Canceled at of.cancel)
 * which trigger when autocomplete, parameter hints, or hover popovers are dismissed by clicking outside.
 */
function installMonacoErrorSuppression(): void {
  if (typeof window === 'undefined') return;

  const isCanceledOrInternal = (val: any): boolean => {
    if (!val) return false;
    if (typeof val === 'string') {
      return (
        val.includes('Canceled') ||
        val.includes('canceled') ||
        val.includes('ERR Canceled') ||
        val.includes('InstantiationService')
      );
    }
    if (
      val.name === 'Canceled' ||
      val.message?.includes?.('Canceled') ||
      val.message?.includes?.('canceled')
    ) {
      return true;
    }
    if (typeof val.stack === 'string' && (val.stack.includes('of.cancel') || val.stack.includes('Canceled'))) {
      return true;
    }
    return false;
  };

  const origError = console.error;
  if (!(origError as any).__monaco_filtered) {
    const filteredError = function (this: any, ...args: any[]) {
      const shouldSuppress =
        args.some(isCanceledOrInternal) ||
        args
          .map((a) => (typeof a === 'string' ? a : a?.message || a?.name || String(a || '')))
          .join(' ')
          .includes('Canceled');

      if (shouldSuppress) {
        return;
      }
      return origError.apply(this, args);
    };
    (filteredError as any).__monaco_filtered = true;
    console.error = filteredError;
  }

  const origWarn = console.warn;
  if (!(origWarn as any).__monaco_filtered) {
    const filteredWarn = function (this: any, ...args: any[]) {
      const shouldSuppress = args.some(isCanceledOrInternal);
      if (shouldSuppress) return;
      return origWarn.apply(this, args);
    };
    (filteredWarn as any).__monaco_filtered = true;
    console.warn = filteredWarn;
  }

  window.addEventListener('unhandledrejection', (event) => {
    if (isCanceledOrInternal(event?.reason)) {
      event.preventDefault();
      event.stopImmediatePropagation?.();
    }
  });

  window.addEventListener('error', (event) => {
    if (isCanceledOrInternal(event?.message) || isCanceledOrInternal(event?.error)) {
      event.preventDefault();
      event.stopImmediatePropagation?.();
    }
  });
}

// Auto-install immediately on client load
if (typeof window !== 'undefined') {
  installMonacoErrorSuppression();
  loader.init().then((monaco) => {
    setupMonaco(monaco);
  }).catch(() => {
    // Suppress SSR/headless environment errors
  });
}
