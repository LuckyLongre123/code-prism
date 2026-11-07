import { describe, it, expect, beforeEach } from "bun:test";
import { useExecutionStore } from "@/lib/store/execution-store";
import { isEditableElement } from "../useKeyboardShortcuts";
import { Frame } from "@/types";

function createMockFrames(count: number): Frame[] {
  return Array.from({ length: count }, (_, i) => ({
    step: i,
    line: i + 1,
    event: "line",
    nodes: {},
    pointers: {},
    variables: {},
  }));
}

describe("Keyboard Shortcuts & Focus Isolation (T-04-03, EDIT-06)", () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  it("detects editable inputs and prevents hotkey hijacking (T-04-03)", () => {
    // Standard input
    const input = { tagName: "INPUT" };
    expect(isEditableElement(input)).toBe(true);

    // Textarea
    const textarea = { tagName: "TEXTAREA" };
    expect(isEditableElement(textarea)).toBe(true);

    // Select
    const select = { tagName: "SELECT" };
    expect(isEditableElement(select)).toBe(true);

    // ContentEditable element
    const editableDiv = { tagName: "DIV", isContentEditable: true };
    expect(isEditableElement(editableDiv)).toBe(true);

    // Monaco editor container child
    const editorLine = {
      tagName: "DIV",
      closest: (selector: string) =>
        selector === ".monaco-editor" ? {} : null,
    };
    expect(isEditableElement(editorLine)).toBe(true);

    // Monaco hidden inputarea textarea (where spacebar typing occurs)
    const monacoInputArea = {
      tagName: "TEXTAREA",
      className: "inputarea monaco-mouse-cursor-text",
    };
    expect(isEditableElement(monacoInputArea)).toBe(true);

    // Div with role="textbox" directly
    const roleTextbox = {
      tagName: "DIV",
      role: "textbox",
    };
    expect(isEditableElement(roleTextbox)).toBe(true);

    // Element with getAttribute('role') === 'textbox'
    const ariaTextbox = {
      tagName: "DIV",
      getAttribute: (attr: string) => (attr === "role" ? "textbox" : null),
    };
    expect(isEditableElement(ariaTextbox)).toBe(true);

    // Child inside .inputarea
    const inputAreaChild = {
      tagName: "SPAN",
      closest: (selector: string) => (selector === ".inputarea" ? {} : null),
    };
    expect(isEditableElement(inputAreaChild)).toBe(true);

    // Non-editable body / canvas element
    const canvasDiv = {
      tagName: "DIV",
      closest: () => null,
    };
    expect(isEditableElement(canvasDiv)).toBe(false);

    const button = { tagName: "BUTTON", closest: () => null };
    expect(isEditableElement(button)).toBe(false);
  });

  it("manages player step navigation via store actions when shortcuts fire", () => {
    useExecutionStore.setState({
      frames: createMockFrames(5),
      isPlayerOpen: true,
      currentStep: 0,
    });

    const store = useExecutionStore.getState();

    // ArrowRight -> stepForward
    store.stepForward();
    expect(useExecutionStore.getState().currentStep).toBe(1);

    // ArrowLeft -> stepBackward
    store.stepBackward();
    expect(useExecutionStore.getState().currentStep).toBe(0);

    // Space -> togglePlay
    expect(useExecutionStore.getState().isPlaying).toBe(false);
    store.togglePlay();
    expect(useExecutionStore.getState().isPlaying).toBe(true);
    store.togglePlay();
    expect(useExecutionStore.getState().isPlaying).toBe(false);

    // End -> jumpToEnd
    store.jumpToEnd();
    expect(useExecutionStore.getState().currentStep).toBe(4);

    // Home -> jumpToStart
    store.jumpToStart();
    expect(useExecutionStore.getState().currentStep).toBe(0);
  });
});
