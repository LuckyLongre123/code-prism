import type * as monacoType from "monaco-editor";

/**
 * Computes Monaco Editor configuration overrides for Distraction-Free Focus Mode.
 * When Focus Mode is active, disables autocomplete popups, quick suggestions,
 * snippet suggestions, and parameter hints; restores default suggestions when inactive.
 */
export function getEditorFocusOptions(
  isFocusMode: boolean,
  isPhoneBehavior = false,
): monacoType.editor.IEditorOptions & monacoType.editor.IGlobalEditorOptions {
  if (isFocusMode) {
    return {
      quickSuggestions: false,
      suggestOnTriggerCharacters: false,
      parameterHints: { enabled: false },
      snippetSuggestions: "none",
      wordBasedSuggestions: "off",
      acceptSuggestionOnCommitCharacter: false,
      acceptSuggestionOnEnter: "off",
      tabCompletion: "off",
      inlineSuggest: { enabled: false },
      hover: { enabled: "off" },
      suggest: {
        snippetsPreventQuickSuggestions: true,
        showWords: false,
        showClasses: false,
        showFunctions: false,
        showVariables: false,
        showProperties: false,
        showKeywords: false,
        showSnippets: false,
      },
    };
  }

  return {
    quickSuggestions: {
      other: true,
      comments: false,
      strings: false,
    },
    suggestOnTriggerCharacters: true,
    parameterHints: { enabled: true },
    snippetSuggestions: "inline",
    wordBasedSuggestions: "currentDocument",
    acceptSuggestionOnCommitCharacter: true,
    acceptSuggestionOnEnter: "on",
    tabCompletion: "on",
    inlineSuggest: { enabled: true },
    hover: { enabled: isPhoneBehavior ? "off" : "on" },
    suggest: {
      snippetsPreventQuickSuggestions: false,
      showWords: true,
      showClasses: true,
      showFunctions: true,
      showVariables: true,
      showProperties: true,
      showKeywords: true,
      showSnippets: true,
    },
  };
}
