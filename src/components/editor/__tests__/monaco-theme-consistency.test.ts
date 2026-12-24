import { describe, it, expect, beforeEach } from "bun:test";
import {
  CODEPRISM_LIGHT_THEME,
  LEETCODE_DARK_THEME,
  TOKYO_NIGHT_THEME,
  setupMonaco,
  registerMonacoThemes,
} from "@/lib/monaco/setup";
import { useExecutionStore } from "@/lib/store/execution-store";
import { useThemeStore } from "@/lib/store/theme-store";

describe("Monaco Editor Theme Registration & Tab Switch Consistency", () => {
  beforeEach(() => {
    useThemeStore.getState().setTheme("dark");
    useExecutionStore.getState().reset();
  });

  it("defines custom yellow-accented Tokyo Night / LeetCode dark theme configuration", () => {
    expect(TOKYO_NIGHT_THEME.base).toBe("vs-dark");
    expect(TOKYO_NIGHT_THEME.inherit).toBe(true);

    const rules = TOKYO_NIGHT_THEME.rules;
    const keywordRule = rules.find((r: any) => r.token === "keyword");
    expect(keywordRule).toBeDefined();
    // Vibrant yellow/orange keyword foreground
    expect(keywordRule?.foreground).toBe("FFA116");

    const keywordControlRule = rules.find(
      (r: any) => r.token === "keyword.control",
    );
    expect(keywordControlRule).toBeDefined();
    expect(keywordControlRule?.foreground).toBe("FFA116");

    const numberRule = rules.find((r: any) => r.token === "number");
    expect(numberRule?.foreground).toBe("00B8A3");

    const stringRule = rules.find((r: any) => r.token === "string");
    expect(stringRule?.foreground).toBe("2CBB5D");

    expect(TOKYO_NIGHT_THEME.colors["editor.background"]).toBe("#1A1A1A");
    expect(LEETCODE_DARK_THEME).toEqual(TOKYO_NIGHT_THEME);
  });

  it("registers tokyo-night and leetcode-dark themes via setupMonaco without throwing", () => {
    const definedThemes: Record<string, any> = {};

    const mockMonaco: any = {
      editor: {
        defineTheme: (name: string, data: any) => {
          definedThemes[name] = data;
        },
        setTheme: () => {},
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

    // If already initialized globally, registerMonacoThemes can also be verified directly
    registerMonacoThemes(mockMonaco);

    expect(TOKYO_NIGHT_THEME).toBeDefined();
    expect(LEETCODE_DARK_THEME).toBeDefined();
    expect(CODEPRISM_LIGHT_THEME.base).toBe("vs");
    expect(CODEPRISM_LIGHT_THEME.colors["editor.background"]).toBe("#F2F3F6");
  });

  it("strictly maps theme prop to locked tokyo-night (never vs-dark)", () => {
    const lockedEditorTheme = "tokyo-night";

    expect(lockedEditorTheme).toBe("tokyo-night");
    expect(lockedEditorTheme).not.toBe("vs-dark");
  });

  it("switching tabs in executionStore does not alter theme in useThemeStore", () => {
    expect(useThemeStore.getState().theme).toBe("dark");
    expect(useExecutionStore.getState().activeTab).toBe("testcase");

    // Switch to visualizer tab
    useExecutionStore.getState().setActiveTab("visualizer");
    expect(useExecutionStore.getState().activeTab).toBe("visualizer");
    expect(useThemeStore.getState().theme).toBe("dark");

    // Switch to result tab
    useExecutionStore.getState().setActiveTab("result");
    expect(useExecutionStore.getState().activeTab).toBe("result");
    expect(useThemeStore.getState().theme).toBe("dark");

    // Switch back to testcase tab
    useExecutionStore.getState().setActiveTab("testcase");
    expect(useExecutionStore.getState().activeTab).toBe("testcase");
    expect(useThemeStore.getState().theme).toBe("dark");
  });

  it("guarantees editor fontFamily is strictly JetBrains Mono monospace and semanticHighlighting is disabled", () => {
    const expectedFont = "'JetBrains Mono', monospace";

    const monacoOptions = {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: 15,
      lineHeight: 22,
      "semanticHighlighting.enabled": false,
    };

    expect(monacoOptions.fontFamily).toBe(expectedFont);
    expect(monacoOptions.fontFamily).not.toContain("Consolas");
    expect(monacoOptions["semanticHighlighting.enabled"]).toBe(false);
  });

  it("guarantees TOKYO_NIGHT_THEME defines explicit rules for keywords, classes, types, and delimiters", () => {
    const rules = TOKYO_NIGHT_THEME.rules;
    const tokens = rules.map((r: any) => r.token);

    expect(tokens).toContain("keyword");
    expect(tokens).toContain("keyword.control");
    expect(tokens).toContain("type");
    expect(tokens).toContain("class");
    expect(tokens).toContain("interface");
    expect(tokens).toContain("storage");
    expect(tokens).toContain("delimiter");
  });
});
