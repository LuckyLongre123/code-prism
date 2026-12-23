"use client";

import React, {
  useRef,
  useMemo,
  useCallback,
  useEffect,
  useState,
} from "react";
import { useExecutionStore } from "@/lib/store/execution-store";

export interface MobileNativeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: "typescript" | "javascript" | "cpp";
  readOnly?: boolean;
  activeLine?: number;
  errorLine?: number;
  breakpoints?: number[];
  onToggleBreakpoint?: (line: number) => void;
}

// LeetCode Dark Theme Color Palette
export const COLORS = {
  bg: "#1A1A1A",
  text: "#EFF1F6",
  comment: "#8A8A8A",
  keyword: "#FFA116",
  number: "#00B8A3",
  string: "#2CBB5D",
  type: "#0A84FF",
  operator: "#D4D4D4",
  gutter: "#595959",
  border: "#303030",
  errorBg: "rgba(248, 97, 92, 0.15)",
  activeBg: "rgba(0, 184, 163, 0.15)",
};

export const JS_TS_KEYWORDS = new Set([
  "const",
  "let",
  "var",
  "function",
  "return",
  "if",
  "else",
  "while",
  "for",
  "do",
  "switch",
  "case",
  "break",
  "continue",
  "default",
  "class",
  "new",
  "this",
  "typeof",
  "instanceof",
  "try",
  "catch",
  "finally",
  "throw",
  "async",
  "await",
  "import",
  "export",
  "from",
  "as",
  "in",
  "of",
  "interface",
  "type",
  "enum",
  "implements",
  "extends",
  "public",
  "private",
  "protected",
  "readonly",
  "static",
  "null",
  "undefined",
  "true",
  "false",
  "void",
  "any",
  "unknown",
  "never",
]);

export const CPP_KEYWORDS = new Set([
  "auto",
  "bool",
  "int",
  "long",
  "double",
  "float",
  "char",
  "void",
  "vector",
  "string",
  "struct",
  "class",
  "public",
  "private",
  "protected",
  "return",
  "if",
  "else",
  "while",
  "for",
  "nullptr",
  "true",
  "false",
  "include",
  "using",
  "namespace",
  "std",
  "const",
  "new",
  "delete",
  "template",
  "typename",
]);

export const KNOWN_TYPES = new Set([
  "ListNode",
  "TreeNode",
  "Node",
  "Array",
  "Map",
  "Set",
  "Promise",
  "number",
  "string",
  "boolean",
  "vector",
  "pair",
  "unordered_map",
  "unordered_set",
  "stack",
  "queue",
  "priority_queue",
]);

export const COMMON_DSA_TOKENS = [
  "ListNode",
  "head",
  "next",
  "val",
  "current",
  "prev",
  "dummy",
  "slow",
  "fast",
  "return",
  "while",
  "null",
  "length",
  "true",
  "false",
  "left",
  "right",
  "TreeNode",
];

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Fast, pure synchronous syntax highlighter matching LeetCode Dark theme.
 * Uses a single-character punctuation match [^\s\w] to avoid consuming delimiters,
 * preserving every single character in the input.
 */
export function highlightCode(
  code: string,
  language: "typescript" | "javascript" | "cpp",
): string {
  const keywords = language === "cpp" ? CPP_KEYWORDS : JS_TS_KEYWORDS;

  // Tokenizer pattern: comments, strings, numbers with trailing words, identifiers, single punctuation, whitespace, catch-all
  const tokenRegex =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\w*\b|[a-zA-Z_$][a-zA-Z0-9_$]*|[^\s\w]|\s+|[\s\S])/g;

  let html = "";
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(code)) !== null) {
    const token = match[0];

    // Comments
    if (token.startsWith("//") || token.startsWith("/*")) {
      html += `<span style="color: ${COLORS.comment}; font-style: italic;">${escapeHtml(token)}</span>`;
    }
    // Strings
    else if (
      token.startsWith('"') ||
      token.startsWith("'") ||
      token.startsWith("`")
    ) {
      html += `<span style="color: ${COLORS.string};">${escapeHtml(token)}</span>`;
    }
    // Numbers (including numbers with trailing characters e.g. 100ms, 0x1F)
    else if (/^\d/.test(token)) {
      html += `<span style="color: ${COLORS.number};">${escapeHtml(token)}</span>`;
    }
    // Identifiers & Keywords
    else if (/^[a-zA-Z_$]/.test(token)) {
      if (keywords.has(token)) {
        html += `<span style="color: ${COLORS.keyword}; font-weight: 500;">${escapeHtml(token)}</span>`;
      } else if (KNOWN_TYPES.has(token)) {
        html += `<span style="color: ${COLORS.type};">${escapeHtml(token)}</span>`;
      } else {
        html += `<span style="color: ${COLORS.text};">${escapeHtml(token)}</span>`;
      }
    }
    // Operators and symbols (matched one character at a time)
    else if (!/^\s+$/.test(token)) {
      html += `<span style="color: ${COLORS.operator};">${escapeHtml(token)}</span>`;
    }
    // Plain whitespace
    else {
      html += escapeHtml(token);
    }
  }

  // Ensure trailing newline is visible and occupies height matching the textarea
  if (code.endsWith("\n")) {
    html += " ";
  }

  return html;
}

/**
 * Calculates auto-indentation string for Enter keypress based on previous line.
 */
export function getIndentForNextLine(currentLine: string): string {
  const indentMatch = currentLine.match(/^\s*/);
  let indent = indentMatch ? indentMatch[0] : "";
  const trimmed = currentLine.trimEnd();
  if (trimmed.endsWith("{") || trimmed.endsWith("(") || trimmed.endsWith("[")) {
    indent += "  ";
  }
  return indent;
}

/**
 * Extracts contextual DSA autocomplete suggestions for a given typed prefix.
 */
export function getDsaSuggestions(cursorWord: string, code: string): string[] {
  if (!cursorWord || cursorWord.length < 2) return [];
  const lower = cursorWord.toLowerCase();
  const docWords = Array.from(
    new Set(code.match(/[a-zA-Z_$][a-zA-Z0-9_$]{2,}/g) || []),
  );
  const pool = Array.from(new Set([...COMMON_DSA_TOKENS, ...docWords]));

  return pool
    .filter((w) => w.toLowerCase().startsWith(lower) && w !== cursorWord)
    .slice(0, 5);
}

let cachedCanvas: HTMLCanvasElement | null = null;
let cachedCtx: CanvasRenderingContext2D | null = null;

/**
 * Accurately measures the rendered pixel width of a line of code using a 2D canvas context.
 * Expands tabs to 2 spaces and accounts for variable character glyph widths.
 */
export function measureLineWidth(line: string): number {
  if (typeof document === "undefined") {
    return line.length * 9;
  }
  if (!cachedCanvas) {
    cachedCanvas = document.createElement("canvas");
    cachedCtx = cachedCanvas.getContext("2d");
  }
  if (cachedCtx) {
    cachedCtx.font =
      '14px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';
    const expandedLine = line.replace(/\t/g, "  ");
    return cachedCtx.measureText(expandedLine).width;
  }
  return line.length * 9;
}

/**
 * Generates display metadata and accessibility labels for gutter lines in MobileNativeEditor.
 */
export function getGutterLineProps(
  lineNum: number,
  breakpoints: number[],
  activeLine?: number,
  errorLine?: number,
) {
  const isBreakpoint = breakpoints.includes(lineNum);
  const isErr = errorLine === lineNum;
  const isAct = activeLine === lineNum;
  return {
    isBreakpoint,
    isErr,
    isAct,
    title: isBreakpoint
      ? `Remove breakpoint (Line ${lineNum})`
      : `Set breakpoint (Line ${lineNum})`,
    ariaLabel: `Line ${lineNum}${isBreakpoint ? " (Breakpoint)" : ""}`,
  };
}

export function MobileNativeEditor({
  value,
  onChange,
  language,
  readOnly = false,
  activeLine,
  errorLine,
  breakpoints: propBreakpoints,
  onToggleBreakpoint,
}: MobileNativeEditorProps) {
  const storeBreakpoints = useExecutionStore((state) => state.breakpoints);
  const storeToggleBreakpoint = useExecutionStore(
    (state) => state.toggleBreakpoint,
  );

  const breakpoints = propBreakpoints ?? storeBreakpoints ?? [];
  const toggleBreakpoint = onToggleBreakpoint ?? storeToggleBreakpoint;

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [cursorWord, setCursorWord] = useState<string>("");
  const [renderedWidth, setRenderedWidth] = useState<number>(320);

  const lines = useMemo(() => value.split("\n"), [value]);
  const totalLines = lines.length;
  const contentHeight = Math.max(totalLines * 20 + 24, 300);

  // Measure line widths using exact font metrics from canvas
  const measuredWidth = useMemo(() => {
    let max = 0;
    for (const l of lines) {
      const w = measureLineWidth(l);
      if (w > max) max = w;
    }
    return Math.ceil(max + 48); // include 24px left + 24px right padding
  }, [lines]);

  // Update renderedWidth from preRef scrollWidth on mount and value changes
  useEffect(() => {
    if (preRef.current) {
      setRenderedWidth(preRef.current.scrollWidth);
    }
  }, [value]);

  // Ensure contentWidth uses true rendered width of the longest line, preserving minWidth of 320px
  const contentWidth = Math.max(measuredWidth, renderedWidth, 320);

  const highlightedHtml = useMemo(
    () => highlightCode(value, language),
    [value, language],
  );

  // Extract suggestions based on current word typed at cursor
  const suggestions = useMemo(
    () => getDsaSuggestions(cursorWord, value),
    [cursorWord, value],
  );

  const updateCursorWord = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    const pos = el.selectionStart;
    const before = el.value.slice(0, pos);
    const match = before.match(/([a-zA-Z_$][a-zA-Z0-9_$]*)$/);
    setCursorWord(match ? match[1] : "");
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
    updateCursorWord();
  };

  const handleSelect = () => {
    updateCursorWord();
  };

  // Synchronize any internal horizontal scroll of textarea to containerRef
  const handleTextareaScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (containerRef.current && e.currentTarget.scrollLeft > 0) {
      containerRef.current.scrollLeft += e.currentTarget.scrollLeft;
      e.currentTarget.scrollLeft = 0;
    }
  };

  const insertText = useCallback(
    (textToInsert: string, cursorOffset?: number) => {
      const el = textareaRef.current;
      if (!el) return;

      const start = el.selectionStart;
      const end = el.selectionEnd;
      const nextValue = value.slice(0, start) + textToInsert + value.slice(end);

      onChange(nextValue);

      setTimeout(() => {
        el.focus();
        const newPos =
          start +
          (cursorOffset !== undefined ? cursorOffset : textToInsert.length);
        el.setSelectionRange(newPos, newPos);
        updateCursorWord();
      }, 10);
    },
    [value, onChange, updateCursorWord],
  );

  const applySuggestion = useCallback(
    (suggestion: string) => {
      const el = textareaRef.current;
      if (!el || !cursorWord) return;

      const end = el.selectionStart;
      const start = end - cursorWord.length;
      const nextValue = value.slice(0, start) + suggestion + value.slice(end);

      onChange(nextValue);

      setTimeout(() => {
        el.focus();
        const newPos = start + suggestion.length;
        el.setSelectionRange(newPos, newPos);
        setCursorWord("");
      }, 10);
    },
    [value, cursorWord, onChange],
  );

  // Tab & Auto-Indent handling
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === "Enter") {
      e.preventDefault();
      try {
        useExecutionStore.getState().requestRun();
      } catch {
        // requestRun() dispatches codeprism:rate-limit on RateLimitError
      }
      return;
    }

    if (readOnly) return;
    const el = textareaRef.current;
    if (!el) return;

    if (e.key === "Tab") {
      e.preventDefault();
      insertText("  ");
    } else if (e.key === "Enter") {
      e.preventDefault();
      const pos = el.selectionStart;
      const lineStart = value.lastIndexOf("\n", pos - 1) + 1;
      const currentLine = value.slice(lineStart, pos);
      const indent = getIndentForNextLine(currentLine);
      insertText("\n" + indent);
    }
  };

  // Scroll active line or error line into view when triggered
  useEffect(() => {
    const targetLine = errorLine || activeLine;
    if (targetLine && containerRef.current) {
      const lineHeight = 20;
      const targetScroll = Math.max(0, (targetLine - 3) * lineHeight);
      containerRef.current.scrollTo({
        top: targetScroll,
        behavior: "smooth",
      });
    }
  }, [errorLine, activeLine]);

  return (
    <div className="relative flex flex-col h-full w-full bg-[#1A1A1A] text-[#EFF1F6] overflow-hidden select-none">
      {/* Quick Mobile Coding Toolbar (Symbols & Predictive DSA Suggestions) */}
      <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#202020] border-b border-[#303030] overflow-x-auto shrink-0 scrollbar-none z-30">
        {/* Dynamic Contextual Suggestions */}
        {suggestions.length > 0 && (
          <div className="flex items-center gap-1 pr-2 border-r border-[#383838]">
            {suggestions.map((sugg) => (
              <button
                key={sugg}
                type="button"
                onClick={() => applySuggestion(sugg)}
                className="rounded-md bg-[#0A84FF]/20 text-[#0A84FF] hover:bg-[#0A84FF]/30 active:scale-95 px-2 py-0.5 text-xs font-mono font-medium transition-all"
              >
                {sugg}
              </button>
            ))}
          </div>
        )}

        {/* Quick Symbol Keys */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => insertText("  ")}
            className="rounded bg-[#2A2A2A] hover:bg-[#333333] active:bg-[#3D3D3D] text-[#EFF1F6] px-2 py-1 text-xs font-mono font-semibold transition-all shadow-2xs"
          >
            Tab
          </button>
          <button
            type="button"
            onClick={() => insertText("{}", 1)}
            className="rounded bg-[#2A2A2A] hover:bg-[#333333] active:bg-[#3D3D3D] text-[#EFF1F6] px-2 py-1 text-xs font-mono font-semibold transition-all shadow-2xs"
          >
            &#123; &#125;
          </button>
          <button
            type="button"
            onClick={() => insertText("()", 1)}
            className="rounded bg-[#2A2A2A] hover:bg-[#333333] active:bg-[#3D3D3D] text-[#EFF1F6] px-2 py-1 text-xs font-mono font-semibold transition-all shadow-2xs"
          >
            ( )
          </button>
          <button
            type="button"
            onClick={() => insertText("[]", 1)}
            className="rounded bg-[#2A2A2A] hover:bg-[#333333] active:bg-[#3D3D3D] text-[#EFF1F6] px-2 py-1 text-xs font-mono font-semibold transition-all shadow-2xs"
          >
            [ ]
          </button>
          <button
            type="button"
            onClick={() => insertText(";")}
            className="rounded bg-[#2A2A2A] hover:bg-[#333333] active:bg-[#3D3D3D] text-[#EFF1F6] px-2 py-1 text-xs font-mono font-semibold transition-all shadow-2xs"
          >
            ;
          </button>
          <button
            type="button"
            onClick={() => insertText(" => ")}
            className="rounded bg-[#2A2A2A] hover:bg-[#333333] active:bg-[#3D3D3D] text-[#FFA116] px-2 py-1 text-xs font-mono font-semibold transition-all shadow-2xs"
          >
            =&gt;
          </button>
          <button
            type="button"
            onClick={() => insertText(" = ")}
            className="rounded bg-[#2A2A2A] hover:bg-[#333333] active:bg-[#3D3D3D] text-[#EFF1F6] px-2 py-1 text-xs font-mono font-semibold transition-all shadow-2xs"
          >
            =
          </button>
          <button
            type="button"
            onClick={() => insertText(".")}
            className="rounded bg-[#2A2A2A] hover:bg-[#333333] active:bg-[#3D3D3D] text-[#EFF1F6] px-2 py-1 text-xs font-mono font-semibold transition-all shadow-2xs"
          >
            .
          </button>
        </div>
      </div>

      {/* Main Native Touch-Scrolling Editor Area */}
      <div
        ref={containerRef}
        className="relative flex-1 min-h-0 w-full overflow-y-auto overflow-x-auto"
        style={{
          WebkitOverflowScrolling: "touch",
          touchAction: "auto",
        }}
      >
        <div className="relative flex min-h-full min-w-max">
          {/* Sticky Interactive Line Numbers & Breakpoint Gutter */}
          <div
            className="sticky left-0 z-20 flex flex-col items-end py-3 px-1 bg-[#1A1A1A] border-r border-[#303030] select-none shrink-0"
            style={{ width: "48px", minWidth: "48px" }}
          >
            {Array.from({ length: totalLines }).map((_, idx) => {
              const lineNum = idx + 1;
              const { isBreakpoint, isErr, isAct, title, ariaLabel } =
                getGutterLineProps(lineNum, breakpoints, activeLine, errorLine);
              return (
                <button
                  key={lineNum}
                  type="button"
                  onClick={() => {
                    if (
                      !readOnly &&
                      !useExecutionStore.getState().isDebugMode
                    ) {
                      toggleBreakpoint(lineNum);
                    }
                  }}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    if (
                      !readOnly &&
                      !useExecutionStore.getState().isDebugMode
                    ) {
                      toggleBreakpoint(lineNum);
                    }
                  }}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    if (
                      !readOnly &&
                      !useExecutionStore.getState().isDebugMode
                    ) {
                      toggleBreakpoint(lineNum);
                    }
                  }}
                  title={title}
                  aria-label={ariaLabel}
                  style={{
                    height: "20px",
                    lineHeight: "20px",
                    touchAction: "manipulation",
                  }}
                  className={`group relative flex w-full items-center justify-between px-1 font-mono text-[12px] cursor-pointer select-none transition-colors hover:bg-[#262626] active:bg-[#303030] ${
                    isErr
                      ? "text-red-400 font-bold bg-red-500/20"
                      : isAct
                        ? "text-[#00B8A3] font-bold bg-[#00B8A3]/20"
                        : "text-[#595959]"
                  }`}
                >
                  {/* Breakpoint Glyph Indicator */}
                  <span className="flex h-3 w-3 items-center justify-center shrink-0">
                    {isBreakpoint ? (
                      <span className="h-2 w-2 rounded-full bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.7)] animate-in fade-in zoom-in-75 duration-75" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-red-500/0 group-hover:bg-red-500/40 transition-colors" />
                    )}
                  </span>

                  {/* Line Number */}
                  <span className="flex-1 text-right pr-0.5">{lineNum}</span>
                </button>
              );
            })}
          </div>

          {/* Shared Code Area Wrapper sizing to contentWidth */}
          <div
            className="relative flex-1"
            style={{
              width: `${contentWidth}px`,
              minWidth: `${contentWidth}px`,
            }}
          >
            {/* Active / Error Line Highlights Overlay (Behind Code) */}
            <div className="pointer-events-none absolute inset-0 py-3 z-0">
              {Array.from({ length: totalLines }).map((_, idx) => {
                const lineNum = idx + 1;
                const isErr = errorLine === lineNum;
                const isAct = activeLine === lineNum;
                if (!isErr && !isAct) {
                  return <div key={lineNum} style={{ height: "20px" }} />;
                }
                return (
                  <div
                    key={lineNum}
                    style={{ height: "20px" }}
                    className={
                      isErr
                        ? "leetcode-error-line-bg w-full"
                        : "bg-[#00B8A3]/15 w-full"
                    }
                  />
                );
              })}
            </div>

            {/* Bottom Layer: Highlighted Syntax Code */}
            <pre
              ref={preRef}
              aria-hidden="true"
              className="pointer-events-none m-0 absolute inset-0 py-3 px-3 font-mono text-[14px] leading-[20px] whitespace-pre tab-2 z-1 select-none"
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: "14px",
                lineHeight: "20px",
                padding: "12px",
                margin: 0,
                border: "none",
                background: "transparent",
                boxSizing: "border-box",
                minHeight: `${contentHeight}px`,
                height: `${contentHeight}px`,
                width: "100%",
                minWidth: "100%",
              }}
              dangerouslySetInnerHTML={{ __html: highlightedHtml }}
            />

            {/* Top Layer: Transparent Native Textarea for Full Touch/Typing Control */}
            <textarea
              ref={textareaRef}
              value={value}
              readOnly={readOnly}
              wrap="off"
              onChange={handleChange}
              onSelect={handleSelect}
              onScroll={handleTextareaScroll}
              onKeyDown={handleKeyDown}
              autoCapitalize="none"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="relative block w-full py-3 px-3 font-mono text-[14px] leading-[20px] whitespace-pre tab-2 resize-none outline-none border-none z-2 select-text"
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: "14px",
                lineHeight: "20px",
                padding: "12px",
                margin: 0,
                border: "none",
                outline: "none",
                background: "transparent",
                color: "transparent",
                caretColor: "#EFF1F6",
                WebkitTextFillColor: "transparent",
                userSelect: "text",
                WebkitUserSelect: "text",
                overflow: "hidden",
                minHeight: `${contentHeight}px`,
                height: `${contentHeight}px`,
                width: "100%",
                minWidth: "100%",
                boxSizing: "border-box",
                touchAction: "auto",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
