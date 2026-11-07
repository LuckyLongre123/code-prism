import { describe, it, expect, beforeEach } from "bun:test";
import { setupCppSupport, resetCppSupportForTesting } from "../cpp-support";

describe("Monaco C++ Support & Autocompletion", () => {
  beforeEach(() => {
    resetCppSupportForTesting();
  });
  it("registers C++ language configuration, completion provider, and hover provider", () => {
    let registeredLanguageConfig: any = null;
    let registeredCompletionSelector = "";
    let registeredCompletionProvider: any = null;
    let registeredHoverSelector = "";
    let registeredHoverProvider: any = null;

    const mockMonaco: any = {
      Range: class {
        constructor(
          public startLineNumber: number,
          public startColumn: number,
          public endLineNumber: number,
          public endColumn: number,
        ) {}
      },
      languages: {
        CompletionItemKind: {
          Method: 0,
          Function: 1,
          Constructor: 2,
          Field: 3,
          Variable: 4,
          Class: 5,
          Property: 9,
          Constant: 14,
          Keyword: 17,
          TypeParameter: 24,
          Snippet: 28,
        },
        CompletionItemInsertTextRule: {
          None: 0,
          KeepWhitespace: 1,
          InsertAsSnippet: 4,
        },
        setLanguageConfiguration: (lang: string, config: any) => {
          if (lang === "cpp") registeredLanguageConfig = config;
        },
        registerCompletionItemProvider: (lang: string, provider: any) => {
          registeredCompletionSelector = lang;
          registeredCompletionProvider = provider;
        },
        registerHoverProvider: (lang: string, provider: any) => {
          registeredHoverSelector = lang;
          registeredHoverProvider = provider;
        },
      },
    };

    setupCppSupport(mockMonaco);

    // Verify registrations
    expect(registeredLanguageConfig).not.toBeNull();
    expect(registeredLanguageConfig.comments.lineComment).toBe("//");
    expect(registeredCompletionSelector).toBe("cpp");
    expect(registeredCompletionProvider).not.toBeNull();
    expect(registeredCompletionProvider.triggerCharacters).toContain(".");
    expect(registeredCompletionProvider.triggerCharacters).toContain(">");
    expect(registeredCompletionProvider.triggerCharacters).toContain(":");
    expect(registeredHoverSelector).toBe("cpp");
    expect(registeredHoverProvider).not.toBeNull();
  });

  it("provides rich pointer member suggestions when accessing via arrow (->)", () => {
    let registeredCompletionProvider: any = null;

    const mockMonaco: any = {
      languages: {
        CompletionItemKind: {
          Property: 9,
          Method: 0,
          Snippet: 28,
        },
        CompletionItemInsertTextRule: {
          None: 0,
          InsertAsSnippet: 4,
        },
        setLanguageConfiguration: () => {},
        registerCompletionItemProvider: (_lang: string, provider: any) => {
          registeredCompletionProvider = provider;
        },
        registerHoverProvider: () => {},
      },
    };

    // Re-instantiate setup or invoke provider directly
    setupCppSupport(mockMonaco);

    const mockModel: any = {
      getLineContent: () => "    curr->",
      getWordUntilPosition: () => ({
        word: "",
        startColumn: 11,
        endColumn: 11,
      }),
    };

    const position: any = { lineNumber: 1, column: 11 };
    const result = registeredCompletionProvider.provideCompletionItems(
      mockModel,
      position,
    );

    expect(result).toBeDefined();
    expect(result.suggestions).toBeInstanceOf(Array);

    const labels = result.suggestions.map((s: any) => s.label);
    expect(labels).toContain("next");
    expect(labels).toContain("val");
    expect(labels).toContain("next->next");

    const nextItem = result.suggestions.find((s: any) => s.label === "next");
    expect(nextItem.detail).toBe("ListNode* next");
    expect(nextItem.insertText).toBe("next");

    const valItem = result.suggestions.find((s: any) => s.label === "val");
    expect(valItem.detail).toBe("int val");
    expect(valItem.insertText).toBe("val");
  });

  it("provides std:: scoped suggestions when accessing via scope operator (::)", () => {
    let registeredCompletionProvider: any = null;

    const mockMonaco: any = {
      languages: {
        CompletionItemKind: {
          Class: 5,
          Snippet: 28,
          Constant: 14,
        },
        CompletionItemInsertTextRule: {
          None: 0,
          InsertAsSnippet: 4,
        },
        setLanguageConfiguration: () => {},
        registerCompletionItemProvider: (_lang: string, provider: any) => {
          registeredCompletionProvider = provider;
        },
        registerHoverProvider: () => {},
      },
    };

    setupCppSupport(mockMonaco);

    const mockModel: any = {
      getLineContent: () => "    std::",
      getWordUntilPosition: () => ({
        word: "",
        startColumn: 10,
        endColumn: 10,
      }),
    };

    const position: any = { lineNumber: 1, column: 10 };
    const result = registeredCompletionProvider.provideCompletionItems(
      mockModel,
      position,
    );

    const labels = result.suggestions.map((s: any) => s.label);
    expect(labels).toContain("cout");
    expect(labels).toContain("cin");
    expect(labels).toContain("vector");
    expect(labels).toContain("unordered_set");
    expect(labels).toContain("unordered_map");
  });

  it("provides ListNode, snippets, and C++ keywords in general scope", () => {
    let registeredCompletionProvider: any = null;

    const mockMonaco: any = {
      languages: {
        CompletionItemKind: {
          Class: 5,
          Snippet: 28,
          Keyword: 17,
          Variable: 4,
          Property: 9,
          TypeParameter: 24,
        },
        CompletionItemInsertTextRule: {
          None: 0,
          InsertAsSnippet: 4,
        },
        setLanguageConfiguration: () => {},
        registerCompletionItemProvider: (_lang: string, provider: any) => {
          registeredCompletionProvider = provider;
        },
        registerHoverProvider: () => {},
      },
    };

    setupCppSupport(mockMonaco);

    const mockModel: any = {
      getLineContent: () => "    List",
      getWordUntilPosition: () => ({
        word: "List",
        startColumn: 5,
        endColumn: 9,
      }),
    };

    const position: any = { lineNumber: 1, column: 9 };
    const result = registeredCompletionProvider.provideCompletionItems(
      mockModel,
      position,
    );

    const labels = result.suggestions.map((s: any) => s.label);
    expect(labels).toContain("ListNode");
    expect(labels).toContain("ListNode*");
    expect(labels).toContain("nullptr");
    expect(labels).toContain("while_curr");
    expect(labels).toContain("while_fast");
    expect(labels).toContain("two_pointers");
    expect(labels).toContain("dummy_node");
    expect(labels).toContain("vector");
    expect(labels).toContain("unordered_set");
  });

  it("provides ListNode hover documentation in C++ mode", () => {
    let registeredHoverProvider: any = null;

    const mockMonaco: any = {
      Range: class {
        constructor(
          public startLineNumber: number,
          public startColumn: number,
          public endLineNumber: number,
          public endColumn: number,
        ) {}
      },
      languages: {
        CompletionItemKind: {},
        CompletionItemInsertTextRule: {},
        setLanguageConfiguration: () => {},
        registerCompletionItemProvider: () => {},
        registerHoverProvider: (_lang: string, provider: any) => {
          registeredHoverProvider = provider;
        },
      },
    };

    setupCppSupport(mockMonaco);

    const mockModel: any = {
      getWordAtPosition: () => ({
        word: "ListNode",
        startColumn: 1,
        endColumn: 9,
      }),
    };

    const hover = registeredHoverProvider.provideHover(mockModel, {
      lineNumber: 1,
      column: 5,
    });
    expect(hover).not.toBeNull();
    expect(hover.contents[0].value).toContain("struct ListNode");
    expect(hover.contents[1].value).toContain("struct ListNode {");
  });
});
