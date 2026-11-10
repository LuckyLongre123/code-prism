import { describe, it, expect, beforeEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { useExecutionStore } from "@/lib/store/execution-store";
import { getEditorFocusOptions } from "@/lib/monaco/focus-options";
import { EditorToolbar } from "../EditorToolbar";

describe("Focus Mode & Monaco Editor Integration", () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  it("defaults isFocusMode to false and toggles cleanly without colliding with editorFullscreen", () => {
    const store = useExecutionStore.getState();
    expect(store.isFocusMode).toBe(false);

    store.toggleFocusMode();
    expect(useExecutionStore.getState().isFocusMode).toBe(true);
    expect(useExecutionStore.getState().editorFullscreen).toBe(false);

    store.toggleFocusMode();
    expect(useExecutionStore.getState().isFocusMode).toBe(false);

    store.setIsFocusMode(true);
    expect(useExecutionStore.getState().isFocusMode).toBe(true);

    // Switching to regular fullscreen exits Focus Mode cleanly
    store.toggleEditorFullscreen();
    expect(useExecutionStore.getState().editorFullscreen).toBe(true);
    expect(useExecutionStore.getState().isFocusMode).toBe(false);
  });

  it("disables Monaco suggestions, quickSuggestions, parameterHints, and snippetSuggestions when isFocusMode is true", () => {
    const focusOpts = getEditorFocusOptions(true);

    expect(focusOpts.quickSuggestions).toBe(false);
    expect(focusOpts.suggestOnTriggerCharacters).toBe(false);
    expect(focusOpts.parameterHints).toEqual({ enabled: false });
    expect(focusOpts.snippetSuggestions).toBe("none");
    expect(focusOpts.wordBasedSuggestions).toBe("off");
    expect(focusOpts.acceptSuggestionOnCommitCharacter).toBe(false);
    expect(focusOpts.acceptSuggestionOnEnter).toBe("off");
    expect(focusOpts.tabCompletion).toBe("off");
    expect(focusOpts.inlineSuggest).toEqual({ enabled: false });
    expect(focusOpts.suggest?.showWords).toBe(false);
    expect(focusOpts.suggest?.showSnippets).toBe(false);
  });

  it("restores default Monaco suggestion options when isFocusMode is toggled off", () => {
    const defaultOpts = getEditorFocusOptions(false);

    expect(defaultOpts.quickSuggestions).toEqual({
      other: true,
      comments: false,
      strings: false,
    });
    expect(defaultOpts.suggestOnTriggerCharacters).toBe(true);
    expect(defaultOpts.parameterHints).toEqual({ enabled: true });
    expect(defaultOpts.snippetSuggestions).toBe("inline");
    expect(defaultOpts.wordBasedSuggestions).toBe("currentDocument");
    expect(defaultOpts.acceptSuggestionOnCommitCharacter).toBe(true);
    expect(defaultOpts.acceptSuggestionOnEnter).toBe("on");
    expect(defaultOpts.tabCompletion).toBe("on");
    expect(defaultOpts.suggest?.showWords).toBe(true);
    expect(defaultOpts.suggest?.showSnippets).toBe(true);
  });

  it("renders Focus toggle button with accurate aria-pressed state in EditorToolbar", () => {
    const inactiveHtml = renderToString(
      <EditorToolbar
        language="typescript"
        onLanguageChange={() => {}}
        onFormat={() => {}}
        onReset={() => {}}
        isFocusMode={false}
        onToggleFocusMode={() => {}}
      />,
    );

    expect(inactiveHtml).toContain('id="editor-focus-mode-btn"');
    expect(inactiveHtml).toContain("Focus");
    expect(inactiveHtml).toContain('aria-pressed="false"');
    expect(inactiveHtml).not.toContain("Desktop Mode");
    expect(inactiveHtml).not.toContain("Editor Mode");
    // Focus toggle sits cleanly to the left of formatting actions (Format)
    expect(inactiveHtml.indexOf('id="editor-focus-mode-btn"')).toBeLessThan(
      inactiveHtml.indexOf("Format Code"),
    );

    const activeHtml = renderToString(
      <EditorToolbar
        language="typescript"
        onLanguageChange={() => {}}
        onFormat={() => {}}
        onReset={() => {}}
        isFocusMode={true}
        onToggleFocusMode={() => {}}
      />,
    );

    expect(activeHtml).toContain('id="editor-focus-mode-btn"');
    expect(activeHtml).toContain('aria-pressed="true"');
  });
});
