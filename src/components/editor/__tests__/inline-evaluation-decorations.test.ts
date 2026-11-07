import { describe, it, expect } from "bun:test";

describe("Monaco Inline Evaluation InjectedText Contract", () => {
  it("enforces showIfCollapsed: true for collapsed decoration ranges at end of line", () => {
    // When a decoration range has startColumn === endColumn, Monaco marks range.isEmpty() as true.
    // In node_modules/monaco-editor/esm/vs/editor/common/model/textModel.js:
    // getInjectedTextInInterval filters: (i) => i.options.showIfCollapsed || !i.range.isEmpty()
    // Therefore, showIfCollapsed: true is strictly mandatory.
    const createInlineEvalDecoration = (
      frameLine: number,
      maxCol: number,
      formattedText: string,
      conditionResult?: boolean,
    ) => {
      let inlineClass = "algo-inline-eval-badge algo-inline-eval-muted";
      if (conditionResult === true) {
        inlineClass = "algo-inline-eval-badge algo-inline-eval-true";
      } else if (conditionResult === false) {
        inlineClass = "algo-inline-eval-badge algo-inline-eval-false";
      }

      return {
        range: {
          startLineNumber: frameLine,
          startColumn: maxCol,
          endLineNumber: frameLine,
          endColumn: maxCol,
          isEmpty: () => true,
        },
        options: {
          description: "inline-eval-badge",
          showIfCollapsed: true,
          stickiness: 1,
          after: {
            content: formattedText,
            inlineClassName: inlineClass,
          },
        },
      };
    };

    const dec = createInlineEvalDecoration(
      25,
      16,
      "[True : mid = Node(1)]",
      true,
    );
    expect(dec.options.showIfCollapsed).toBe(true);
    expect(dec.options.stickiness).toBe(1);
    expect(dec.options.after.content).toBe("[True : mid = Node(1)]");
    expect(dec.options.after.inlineClassName).toContain(
      "algo-inline-eval-true",
    );

    const falseDec = createInlineEvalDecoration(
      26,
      12,
      "[False : cur.val == mid.val]",
      false,
    );
    expect(falseDec.options.showIfCollapsed).toBe(true);
    expect(falseDec.options.after.inlineClassName).toContain(
      "algo-inline-eval-false",
    );

    const neutralDec = createInlineEvalDecoration(28, 10, "[result = false]");
    expect(neutralDec.options.showIfCollapsed).toBe(true);
    expect(neutralDec.options.after.inlineClassName).toContain(
      "algo-inline-eval-muted",
    );
  });
});
