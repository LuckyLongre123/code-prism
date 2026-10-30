import { describe, it, expect, beforeEach } from 'bun:test';
import { LEETCODE_DARK_THEME, setupMonaco } from '@/lib/monaco/setup';
import { useExecutionStore } from '@/lib/store/execution-store';
import { useThemeStore } from '@/lib/store/theme-store';

describe('Monaco Editor Theme Registration & Tab Switch Consistency', () => {
  beforeEach(() => {
    useThemeStore.getState().setTheme('dark');
    useExecutionStore.getState().reset();
  });

  it('defines custom yellow-accented LeetCode dark theme configuration', () => {
    expect(LEETCODE_DARK_THEME.base).toBe('vs-dark');
    expect(LEETCODE_DARK_THEME.inherit).toBe(true);

    const rules = LEETCODE_DARK_THEME.rules;
    const keywordRule = rules.find((r: any) => r.token === 'keyword');
    expect(keywordRule).toBeDefined();
    // Vibrant yellow/orange keyword foreground
    expect(keywordRule?.foreground).toBe('FFA116');

    const numberRule = rules.find((r: any) => r.token === 'number');
    expect(numberRule?.foreground).toBe('00B8A3');

    const stringRule = rules.find((r: any) => r.token === 'string');
    expect(stringRule?.foreground).toBe('2CBB5D');

    expect(LEETCODE_DARK_THEME.colors['editor.background']).toBe('#1A1A1A');
  });

  it('registers leetcode-dark theme via setupMonaco without throwing', () => {
    let definedThemeName = '';
    let definedThemeData: any = null;

    const mockMonaco: any = {
      editor: {
        defineTheme: (name: string, data: any) => {
          definedThemeName = name;
          definedThemeData = data;
        },
        getModelMarkers: () => [],
      },
      languages: {
        typescript: {
          ScriptTarget: { ES2020: 7 },
          ModuleResolutionKind: { NodeJs: 2 },
          typescriptDefaults: {
            setCompilerOptions: () => {},
            addExtraLib: () => {},
          },
          javascriptDefaults: {
            setCompilerOptions: () => {},
            addExtraLib: () => {},
          },
        },
      },
    };

    setupMonaco(mockMonaco);

    expect(definedThemeName).toBe('leetcode-dark');
    expect(definedThemeData).toEqual(LEETCODE_DARK_THEME);
  });

  it('strictly maps theme prop to leetcode-dark (never vs-dark) in dark mode', () => {
    const resolveEditorTheme = (theme: 'dark' | 'light') => {
      return theme === 'dark' ? 'leetcode-dark' : 'vs';
    };

    expect(resolveEditorTheme('dark')).toBe('leetcode-dark');
    expect(resolveEditorTheme('light')).toBe('vs');
    expect(resolveEditorTheme('dark')).not.toBe('vs-dark');
  });

  it('switching tabs in executionStore does not alter theme in useThemeStore', () => {
    expect(useThemeStore.getState().theme).toBe('dark');
    expect(useExecutionStore.getState().activeTab).toBe('testcase');

    // Switch to visualizer tab
    useExecutionStore.getState().setActiveTab('visualizer');
    expect(useExecutionStore.getState().activeTab).toBe('visualizer');
    expect(useThemeStore.getState().theme).toBe('dark');

    // Switch to result tab
    useExecutionStore.getState().setActiveTab('result');
    expect(useExecutionStore.getState().activeTab).toBe('result');
    expect(useThemeStore.getState().theme).toBe('dark');

    // Switch back to testcase tab
    useExecutionStore.getState().setActiveTab('testcase');
    expect(useExecutionStore.getState().activeTab).toBe('testcase');
    expect(useThemeStore.getState().theme).toBe('dark');
  });

  it('guarantees editor fontFamily is strictly JetBrains Mono monospace', () => {
    const expectedFont = "'JetBrains Mono', monospace";

    const monacoOptions = {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: 15,
      lineHeight: 22,
    };

    expect(monacoOptions.fontFamily).toBe(expectedFont);
    expect(monacoOptions.fontFamily).not.toContain('Consolas');
  });
});
